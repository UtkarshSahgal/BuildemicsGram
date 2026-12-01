"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { refreshProfileEmbedding } from "@/lib/embeddings";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { generateProfile, LlmError } from "@/lib/llm";
import { normalizeGrade, profileSchema, type ProfileData } from "@/lib/profile-schema";

const COOLDOWN_MS = 30_000;

export type GenerateResult =
  | { ok: true; profile: ProfileData }
  | { ok: false; message: string };

function humanDelay(seconds: number) {
  if (seconds < 90) return `${seconds} seconds`;
  return `about ${Math.ceil(seconds / 60)} minutes`;
}

export async function generateProfileAction(): Promise<GenerateResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Please sign in again." };

  const profile = await db.profile.findUnique({ where: { userId: session.user.id } });
  if (!profile) return { ok: false, message: "Profile not found." };
  if (!profile.resumeText && !profile.projectNotes) {
    return { ok: false, message: "Upload a resume or add some project notes first, then save." };
  }

  // Simple per-user cooldown so one person can't burn the shared free quota.
  if (profile.aiGeneratedAt) {
    const wait = COOLDOWN_MS - (Date.now() - profile.aiGeneratedAt.getTime());
    if (wait > 0) return { ok: false, message: `Please wait ${Math.ceil(wait / 1000)} seconds before generating again.` };
  }
  await db.profile.update({ where: { id: profile.id }, data: { aiGeneratedAt: new Date() } });

  try {
    const generated = await generateProfile(profile.resumeText, profile.projectNotes);
    return { ok: true, profile: { ...generated, name: generated.name || session.user.name || "" } };
  } catch (e) {
    if (e instanceof LlmError) {
      if (e.kind === "quota") {
        const when = e.retryAfterSeconds ? ` Try again in ${humanDelay(e.retryAfterSeconds)}.` : " Please try again later.";
        return { ok: false, message: `The AI is at its usage limit.${when} Your uploads are saved, and you can also fill the form by hand.` };
      }
      if (e.kind === "bad_output") return { ok: false, message: "The AI returned something unreadable. Please try again." };
      if (e.kind === "not_configured") return { ok: false, message: "AI generation isn't configured. You can fill in the form by hand." };
    }
    return { ok: false, message: "The AI service is unavailable right now. Please try again, or fill the form by hand." };
  }
}

export type SaveResult = { ok: true; message: string } | { ok: false; message: string };

export async function saveProfileAction(input: unknown, publish: boolean): Promise<SaveResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Please sign in again." };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, message: `${first.path.join(".") || "Profile"}: ${first.message}` };
  }

  const saved = await db.profile.update({
    where: { userId: session.user.id },
    data: {
      ...parsed.data,
      grade: normalizeGrade(parsed.data.grade),
      contactEmail: parsed.data.contactEmail || null,
      published: publish,
    },
    select: { id: true },
  });
  // Refresh the search embedding after the response is sent; failures are logged and never block saving.
  after(() => refreshProfileEmbedding(saved.id));
  revalidatePath("/dashboard");
  revalidatePath("/");
  return { ok: true, message: publish ? "Published." : "Draft saved." };
}
