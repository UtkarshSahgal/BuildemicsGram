"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";

/** Empties every entry on the profile and unpublishes it. Account and consent choice are kept. */
export async function clearEntries() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not signed in");

  await db.profile.update({
    where: { userId: session.user.id },
    data: {
      name: "", school: null, grade: null, headline: null,
      skills: [], subjects: [], research: [], projects: [], links: [],
      hideSchool: false, hideGrade: false, hideLinks: false,
      contactEmail: null, showContactEmail: false,
      resumeText: null, resumeFileName: null, projectNotes: null,
      published: false,
      embedding: [], embeddingHash: null,
    },
  });
  revalidatePath("/dashboard");
  revalidatePath("/");
}
