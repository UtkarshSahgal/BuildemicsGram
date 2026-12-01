import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";

function slugify(input: string) {
  return (
    input
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "student"
  );
}

/** Returns the user's profile, creating an empty private one on first visit. */
export async function getOrCreateProfile(user: { id: string; name?: string | null; email?: string | null }) {
  const existing = await db.profile.findUnique({ where: { userId: user.id } });
  if (existing) return existing;

  const base = slugify(user.name || user.email?.split("@")[0] || "student");
  const slug = `${base}-${randomBytes(3).toString("hex")}`; // suffix avoids collisions

  // upsert guards against two simultaneous first visits.
  return db.profile.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, slug, name: user.name ?? "" },
  });
}
