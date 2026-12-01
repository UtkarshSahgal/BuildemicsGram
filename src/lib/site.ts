/** Absolute site origin, no trailing slash. Set SITE_URL in production (server-side only). */
export const SITE_URL = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
  /\/+$/,
  "",
);

export const profileUrl = (slug: string) => `${SITE_URL}/students/${slug}`;
