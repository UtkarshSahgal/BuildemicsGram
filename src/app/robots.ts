import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Public pages are open to every crawler, including AI search bots.
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/login", "/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
