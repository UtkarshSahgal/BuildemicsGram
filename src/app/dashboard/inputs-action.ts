"use server";

import { revalidatePath } from "next/cache";
import { extractText, getDocumentProxy } from "unpdf";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export type InputsState = { ok: boolean; message: string };

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_TEXT = 30_000; // keeps LLM cost/latency bounded
const MIN_TEXT = 50; // below this a PDF is almost certainly scanned/empty

function clean(text: string) {
  return text.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

export async function saveInputs(_prev: InputsState, formData: FormData): Promise<InputsState> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Please sign in again." };

  const notesRaw = String(formData.get("projectNotes") ?? "");
  const projectNotes = clean(notesRaw).slice(0, 10_000);
  const file = formData.get("resume");

  const data: { projectNotes: string | null; resumeText?: string; resumeFileName?: string } = {
    projectNotes: projectNotes || null,
  };
  let resumeSaved = false;

  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_BYTES) return { ok: false, message: "That PDF is over 4 MB. Please upload a smaller file." };

    const bytes = new Uint8Array(await file.arrayBuffer());
    // Check the real file signature, not just the name/MIME type the browser claims.
    const isPdf = String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-";
    if (!isPdf) return { ok: false, message: "Only PDF files are supported." };

    let text = "";
    try {
      const pdf = await getDocumentProxy(bytes);
      const res = await extractText(pdf, { mergePages: true });
      text = clean(res.text);
    } catch {
      return { ok: false, message: "We couldn't read that PDF. It may be corrupted or password-protected. Try another file, or paste your details into the notes box." };
    }

    if (text.length < MIN_TEXT) {
      return {
        ok: false,
        message: "That PDF has almost no readable text (it may be a scan or image). Please upload a text-based PDF, or paste your details into the notes box.",
      };
    }
    data.resumeText = text.slice(0, MAX_TEXT);
    data.resumeFileName = file.name.replace(/[^\w.\- ()]/g, "_").slice(0, 120) || "resume.pdf";
    resumeSaved = true;
  }

  await db.profile.update({ where: { userId: session.user.id }, data });
  revalidatePath("/dashboard");

  return {
    ok: true,
    message: resumeSaved ? `Saved: ${data.resumeFileName} and your notes.` : "Notes saved.",
  };
}

export async function removeResume(): Promise<InputsState> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, message: "Please sign in again." };
  await db.profile.update({
    where: { userId: session.user.id },
    data: { resumeText: null, resumeFileName: null },
  });
  revalidatePath("/dashboard");
  return { ok: true, message: "Resume removed." };
}
