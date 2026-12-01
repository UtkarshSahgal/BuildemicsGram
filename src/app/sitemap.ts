import type { MetadataRoute } from "next";
import { listPublicForIndex } from "@/lib/directory";
import { SITE_URL, profileUrl } from "@/lib/site";

// Must reflect the database at request time, not build time.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const profiles = await listPublicForIndex();
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    ...profiles.map((p) => ({
      url: profileUrl(p.slug),
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: p.isFeaturedResearcher ? 0.9 : 0.7,
    })),
  ];
}
