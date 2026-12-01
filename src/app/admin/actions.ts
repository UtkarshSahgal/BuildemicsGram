"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function setFeatured(profileId: string, featured: boolean) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Not signed in");

  // Re-check admin status in the database; never trust only the session token.
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { isAdmin: true } });
  if (!user?.isAdmin) throw new Error("Forbidden");

  await db.profile.update({ where: { id: profileId }, data: { isFeaturedResearcher: featured } });
  revalidatePath("/admin");
  revalidatePath("/");
}
