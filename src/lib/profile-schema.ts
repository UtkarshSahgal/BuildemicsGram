import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);

function isHttpUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}
const url = z.string().trim().max(500).refine(isHttpUrl, "Must be a valid http(s) URL");

export const researchItem = z.object({
  title: text(160),
  summary: text(600),
  mentor: text(120).optional(),
});
export const projectItem = z.object({
  title: text(160),
  description: text(600),
  url: url.optional(),
});
export const linkItem = z.object({ label: text(60), url });

/** Strict schema: what we store and show. Used for validating form saves. */
export const profileSchema = z.object({
  name: text(100).min(1, "Name is required"),
  school: text(150).nullable(),
  grade: text(40).nullable(),
  headline: text(160),
  skills: z.array(text(40).min(1)).max(20),
  subjects: z.array(text(40).min(1)).max(10),
  research: z.array(researchItem).max(5),
  projects: z.array(projectItem).max(8),
  links: z.array(linkItem).max(8),
  // Per-field privacy. Hidden fields are never shown publicly, in structured data, or in llms.txt.
  hideSchool: z.boolean(),
  hideGrade: z.boolean(),
  hideLinks: z.boolean(),
  showContactEmail: z.boolean(),
  contactEmail: z
    .string()
    .trim()
    .max(120)
    .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email address"),
}).refine((p) => !p.showContactEmail || p.contactEmail !== "", {
  message: "Add a contact email, or turn off \"show contact email\"",
  path: ["contactEmail"],
});
export type ProfileData = z.infer<typeof profileSchema>;

/**
 * Lenient schema given to the LLM. Plain strings only (no URL format rules),
 * because models sometimes emit near-valid values; we clean those up ourselves.
 */
export const llmProfileSchema = z.object({
  name: z.string().describe("Student's full name, or empty string if not found"),
  school: z.string().nullable().describe("School name, or null if not stated"),
  grade: z.string().nullable().describe("Grade/class/year as written, e.g. 'Grade 11', or null"),
  headline: z.string().describe("One factual sentence (max 25 words) summarising the student"),
  skills: z.array(z.string()).describe("Concrete skills/tools, max 15"),
  subjects: z.array(z.string()).describe("Academic subjects or research fields, max 8"),
  research: z.array(
    z.object({
      title: z.string(),
      summary: z.string(),
      mentor: z.string().nullable(),
    }),
  ),
  projects: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      url: z.string().nullable(),
    }),
  ),
  links: z.array(z.object({ label: z.string(), url: z.string() })),
});

const clip = (s: string | null | undefined, n: number) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const ROMAN: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12 };

/** "Class XI", "11th", "grade 11" -> "Grade 11". Leaves anything unrecognised as written. */
export function normalizeGrade(g: string | null | undefined): string | null {
  const v = (g ?? "").trim();
  if (!v) return null;
  const m = v.match(/^(?:grade|class|std\.?|standard|year)?\s*(\d{1,2}|[ivx]{1,4})(?:st|nd|rd|th)?\b/i);
  if (m) {
    const n = /^\d/.test(m[1]) ? Number(m[1]) : ROMAN[m[1].toLowerCase()];
    if (n >= 1 && n <= 12) return `Grade ${n}`;
  }
  return v;
}

/** Removes case-insensitive duplicates, keeping the first spelling. */
const uniq = (xs: string[]) => xs.filter((x, i) => xs.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i);

/** Turns raw LLM output into a profile that satisfies the strict schema. */
export function normalizeProfile(raw: z.infer<typeof llmProfileSchema>): ProfileData {
  const safeUrl = (u: string | null | undefined) => {
    const v = (u ?? "").trim();
    return v && isHttpUrl(v) ? v.slice(0, 500) : undefined;
  };

  return {
    name: clip(raw.name, 100),
    school: clip(raw.school, 150) || null,
    grade: normalizeGrade(clip(raw.grade, 40)),
    headline: clip(raw.headline, 160),
    skills: uniq(raw.skills.map((s) => clip(s, 40)).filter(Boolean)).slice(0, 20),
    subjects: uniq(raw.subjects.map((s) => clip(s, 40)).filter(Boolean)).slice(0, 10),
    research: raw.research
      .filter((r) => clip(r.title, 1))
      .slice(0, 5)
      .map((r) => ({
        title: clip(r.title, 160),
        summary: clip(r.summary, 600),
        ...(clip(r.mentor, 120) ? { mentor: clip(r.mentor, 120) } : {}),
      })),
    projects: raw.projects
      .filter((p) => clip(p.title, 1))
      .slice(0, 8)
      .map((p) => {
        const u = safeUrl(p.url);
        return { title: clip(p.title, 160), description: clip(p.description, 600), ...(u ? { url: u } : {}) };
      }),
    links: raw.links
      .map((l) => ({ label: clip(l.label, 60), url: safeUrl(l.url) }))
      .filter((l): l is { label: string; url: string } => Boolean(l.label && l.url))
      .slice(0, 8),
    // Privacy settings belong to the student, never to the AI: defaults here, preserved by the editor.
    hideSchool: false,
    hideGrade: false,
    hideLinks: false,
    showContactEmail: false,
    contactEmail: "",
  };
}
