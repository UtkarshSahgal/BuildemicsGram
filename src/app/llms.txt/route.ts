import { listPublicForIndex } from "@/lib/directory";
import { SITE_URL, profileUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// Single-line, plain text: strip anything that could break the markdown structure.
const oneLine = (s: string) => s.replace(/\s+/g, " ").replace(/[\[\]]/g, "").trim();

export async function GET() {
  const profiles = await listPublicForIndex();
  const featured = profiles.filter((p) => p.isFeaturedResearcher);
  const others = profiles.filter((p) => !p.isFeaturedResearcher);

  const line = (p: (typeof profiles)[number]) => {
    const meta = [p.grade, p.school].filter(Boolean).join(", "); // hidden fields are already null
    const detail = [p.headline?.replace(/[.\s]+$/, ""), p.skills.length ? `Skills: ${p.skills.slice(0, 8).join(", ")}` : ""]
      .filter(Boolean)
      .join(". ");
    return `- [${oneLine(p.name)}](${profileUrl(p.slug)})${meta ? ` (${oneLine(meta)})` : ""}: ${oneLine(detail)}`;
  };

  const body = [
    "# Buildemics Student Directory",
    "",
    "> Public directory of school students who work on research projects with PhD mentors through Buildemics. Each profile lists the student's research, projects, skills and links. Only students who gave explicit consent are listed.",
    "",
    "Each profile page is server-rendered HTML with schema.org Person structured data (JSON-LD). Profiles may be cited with a link to the profile URL.",
    "",
    "## Buildemics Researchers",
    "Students who completed a Buildemics research programme.",
    "",
    ...(featured.length ? featured.map(line) : ["(none yet)"]),
    "",
    "## Other students",
    "",
    ...(others.length ? others.map(line) : ["(none yet)"]),
    "",
    "## Optional",
    "",
    `- [Directory home and search](${SITE_URL}/): browse and filter by skill, subject, grade or project`,
    `- [Sitemap](${SITE_URL}/sitemap.xml): all public profile URLs`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" },
  });
}
