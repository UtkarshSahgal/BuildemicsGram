"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function setConsent(consent: boolean) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not signed in");

  // Scoped by the session's userId, so users can only change their own profile.
  await db.profile.update({
    where: { userId: session.user.id },
    data: { consentPublic: consent, consentAt: consent ? new Date() : null },
  });

  revalidatePath("/dashboard");
  revalidatePath("/");
}
