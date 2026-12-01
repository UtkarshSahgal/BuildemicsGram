/**
 * Computes (or refreshes) search embeddings for every profile. Unchanged profiles are skipped.
 * Run with: npm run db:embed
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import { refreshProfileEmbedding } from "../src/lib/embeddings";

async function main() {
  const profiles = await db.profile.findMany({ select: { id: true, name: true } });
  let ok = 0;
  for (const p of profiles) {
    const done = await refreshProfileEmbedding(p.id);
    console.log(`${done ? "ok  " : "FAIL"} ${p.name || p.id}`);
    if (done) ok++;
  }
  console.log(`Embedded ${ok}/${profiles.length} profiles.`);
}

main().finally(() => db.$disconnect());
