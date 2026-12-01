import { createHash } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { db } from "@/lib/db";
import type { ProfileData } from "@/lib/profile-schema";

const MODEL = "gemini-embedding-001";
const DIMENSIONS = 768; // smaller than the 3072 default: plenty for this task and 4x less to store
const TIMEOUT_MS = 8_000;

/**
 * Similarity cut-offs, calibrated on the sample profiles: related ~0.62-0.74, unrelated ~0.51-0.57.
 * A result must clear the absolute floor AND be within a band of the best match for that query.
 */
export const MIN_SCORE = 0.6;
export const MAX_GAP_FROM_BEST = 0.08;

function client() {
  const apiKey = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "");
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
}

const normalise = (v: number[]) => {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
};

/** Cosine similarity of two already-normalised vectors. */
export function similarity(a: number[], b: number[]) {
  if (a.length !== b.length || a.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** Returns null on any failure so callers can fall back to keyword search. */
async function embed(texts: string[], taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY"): Promise<number[][] | null> {
  const ai = client();
  if (!ai) return null;
  try {
    const res = await Promise.race([
      ai.models.embedContent({ model: MODEL, contents: texts, config: { taskType, outputDimensionality: DIMENSIONS } }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS)),
    ]);
    const vectors = res.embeddings?.map((e) => normalise(e.values ?? []));
    return vectors && vectors.length === texts.length && vectors.every((v) => v.length > 0) ? vectors : null;
  } catch (e) {
    console.error("[embeddings] failed:", String(e instanceof Error ? e.message : e).slice(0, 300));
    return null;
  }
}

/** What we embed: the meaningful public content. Deliberately excludes name, school and links. */
export function profileEmbeddingText(p: {
  headline: string | null;
  skills: string[];
  subjects: string[];
  research: unknown;
  projects: unknown;
}) {
  const research = (p.research ?? []) as ProfileData["research"];
  const projects = (p.projects ?? []) as ProfileData["projects"];
  return [
    p.headline,
    p.skills.length ? `Skills: ${p.skills.join(", ")}` : "",
    p.subjects.length ? `Subjects: ${p.subjects.join(", ")}` : "",
    ...research.map((r) => `Research: ${r.title}. ${r.summary}`),
    ...projects.map((x) => `Project: ${x.title}. ${x.description}`),
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 6000);
}

const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);

/** Re-embeds a profile only if its text changed. Safe to call often; never throws. */
export async function refreshProfileEmbedding(profileId: string): Promise<boolean> {
  try {
    const p = await db.profile.findUnique({ where: { id: profileId } });
    if (!p) return false;
    const text = profileEmbeddingText(p);

    if (!text) {
      if (p.embedding.length) await db.profile.update({ where: { id: p.id }, data: { embedding: [], embeddingHash: null } });
      return true;
    }
    const h = hash(`${MODEL}:${DIMENSIONS}:${text}`);
    if (p.embeddingHash === h && p.embedding.length) return true; // unchanged

    const vectors = await embed([text], "RETRIEVAL_DOCUMENT");
    if (!vectors) return false;
    await db.profile.update({ where: { id: p.id }, data: { embedding: vectors[0], embeddingHash: h } });
    return true;
  } catch (e) {
    console.error("[embeddings] refresh failed:", String(e).slice(0, 200));
    return false;
  }
}

// --- Query embedding: cached, and throttled so the public search box can't burn the shared API quota. ---
const cache = new Map<string, number[]>();
const CACHE_MAX = 200;
const MAX_UNCACHED_PER_MINUTE = 20;
let windowStart = 0;
let windowCount = 0;

export async function embedQuery(query: string): Promise<number[] | null> {
  const key = query.toLowerCase().trim().replace(/\s+/g, " ");
  const hit = cache.get(key);
  if (hit) return hit;

  const now = Date.now();
  if (now - windowStart > 60_000) {
    windowStart = now;
    windowCount = 0;
  }
  if (windowCount >= MAX_UNCACHED_PER_MINUTE) return null;
  windowCount++;

  const vectors = await embed([key], "RETRIEVAL_QUERY");
  if (!vectors) return null;
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string); // evict oldest
  cache.set(key, vectors[0]);
  return vectors[0];
}
