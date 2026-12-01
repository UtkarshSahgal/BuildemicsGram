"use server";

import { auth, signOut } from "@/auth";
import { db } from "@/lib/db";

/** Permanently deletes the signed-in user and, via cascade, their profile and stored resume text. */
export async function deleteAccount() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not signed in");

  // deleteMany: no error if the row is already gone (e.g. double click).
  await db.user.deleteMany({ where: { id: session.user.id } });

  // Ends the session and redirects (this call throws a redirect, so keep it last).
  await signOut({ redirectTo: "/?deleted=1" });
}
