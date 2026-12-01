import { db } from "@/lib/db";
import { normalizeGrade, type ProfileData } from "@/lib/profile-schema";
import { embedQuery, MAX_GAP_FROM_BEST, MIN_SCORE, similarity } from "@/lib/embeddings";

/** The ONE definition of "public": consent given AND published. Reuse everywhere. */
export const publicWhere = { consentPublic: true, published: true } as const;

export type DirectoryFilters = {
  q?: string;
  skill?: string;
  subject?: string;
  grade?: string;
  project?: string;
};

export type DirectoryProfile = {
  slug: string;
  name: string;
  school: string | null; // already null when the student chose to hide it
  grade: string | null;
  headline: string | null;
  skills: string[];
  subjects: string[];
  projects: ProfileData["projects"];
  research: ProfileData["research"];
  isFeaturedResearcher: boolean;
};

const norm = (s: string) => s.toLowerCase().trim();
const eq = (a: string, b: string) => norm(a) === norm(b);

/** Internal only: the embedding is used for ranking and never sent to the browser. */
type Loaded = DirectoryProfile & { embedding: number[] };

async function loadPublic(): Promise<Loaded[]> {
  const rows = await db.profile.findMany({
    where: publicWhere,
    orderBy: [{ isFeaturedResearcher: "desc" }, { updatedAt: "desc" }],
    select: {
      slug: true, name: true, school: true, hideSchool: true, grade: true, hideGrade: true, headline: true,
      skills: true, subjects: true, projects: true, research: true, isFeaturedResearcher: true,
      embedding: true,
    },
  });
  // Privacy is applied here, once: a hidden field never leaves this function (so it also can't be searched or filtered on).
  return rows.map(({ hideSchool, hideGrade, projects, research, ...r }) => ({
    ...r,
    grade: hideGrade ? null : normalizeGrade(r.grade),
    school: hideSchool ? null : r.school,
    projects: (projects ?? []) as ProfileData["projects"],
    research: (research ?? []) as ProfileData["research"],
  }));
}

export type PublicProfile = DirectoryProfile & {
  links: ProfileData["links"];
  contactEmail: string | null; // only set when the student opted in to show it
  updatedAt: Date;
};

/** Returns null unless the profile is public (consent + published). Privacy settings are applied here. */
export async function getPublicProfile(slug: string): Promise<PublicProfile | null> {
  const r = await db.profile.findFirst({
    where: { slug, ...publicWhere },
    select: {
      slug: true, name: true, school: true, hideSchool: true, grade: true, hideGrade: true, headline: true,
      skills: true, subjects: true, projects: true, research: true, links: true, hideLinks: true,
      contactEmail: true, showContactEmail: true, isFeaturedResearcher: true, updatedAt: true,
    },
  });
  if (!r) return null;
  const { hideSchool, hideGrade, hideLinks, showContactEmail, projects, research, links, ...rest } = r;
  return {
    ...rest,
    grade: hideGrade ? null : normalizeGrade(rest.grade),
    school: hideSchool ? null : r.school,
    projects: (projects ?? []) as ProfileData["projects"],
    research: (research ?? []) as ProfileData["research"],
    links: hideLinks ? [] : ((links ?? []) as ProfileData["links"]),
    contactEmail: showContactEmail ? r.contactEmail : null,
  };
}

/** Slugs + last-modified of all public profiles (sitemap, llms.txt). Hidden fields are already removed. */
export async function listPublicForIndex() {
  const rows = await db.profile.findMany({
    where: publicWhere,
    orderBy: [{ isFeaturedResearcher: "desc" }, { updatedAt: "desc" }],
    select: {
      slug: true, name: true, headline: true, skills: true, subjects: true,
      isFeaturedResearcher: true, updatedAt: true, grade: true, hideGrade: true, school: true, hideSchool: true,
    },
  });
  return rows.map(({ hideSchool, hideGrade, ...r }) => ({
    ...r,
    grade: hideGrade ? null : normalizeGrade(r.grade),
    school: hideSchool ? null : r.school,
  }));
}

/**
 * Filtering is done in memory: the directory is small and project text lives in
 * JSON, which is awkward to search in SQL. Swap for SQL/full-text if it grows to thousands.
 */
export async function getDirectory(f: DirectoryFilters) {
  const all = await loadPublic();

  const q = f.q ? norm(f.q) : "";
  const project = f.project ? norm(f.project) : "";

  // 1. Exact filters (skill / subject / grade / project) always apply.
  const filtered = all.filter((p) => {
    if (f.skill && !p.skills.some((s) => eq(s, f.skill!))) return false;
    if (f.subject && !p.subjects.some((s) => eq(s, f.subject!))) return false;
    if (f.grade && !(p.grade && eq(p.grade, f.grade))) return false;
    if (project) {
      const projectText = p.projects.map((x) => `${x.title} ${x.description}`).join(" ").toLowerCase();
      if (!projectText.includes(project)) return false;
    }
    return true;
  });

  let ranked_: Loaded[] = filtered;
  let semantic: "off" | "used" | "unavailable" = "off";
  const meaningOnly: string[] = []; // slugs found by meaning but not by keywords

  if (q) {
    // 2. Keyword match: every typed word appears somewhere in the profile text.
    const keywordHit = (p: Loaded) => {
      const projectText = p.projects.map((x) => `${x.title} ${x.description}`).join(" ");
      const researchText = p.research.map((x) => `${x.title} ${x.summary} ${x.mentor ?? ""}`).join(" ");
      const hay = [p.name, p.school, p.grade, p.headline, p.skills.join(" "), p.subjects.join(" "), projectText, researchText]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return q.split(/\s+/).every((word) => hay.includes(word));
    };

    // 3. Semantic match: closeness of meaning. Falls back to keywords-only if the embedding call fails.
    const qv = q.length >= 3 ? await embedQuery(q) : null;
    if (q.length >= 3) semantic = qv ? "used" : "unavailable";

    const scores = new Map<string, number>();
    if (qv) for (const p of filtered) if (p.embedding.length) scores.set(p.slug, similarity(qv, p.embedding));
    const best = Math.max(0, ...scores.values());

    const ranked = filtered
      .map((p) => {
        const kw = keywordHit(p);
        const s = scores.get(p.slug) ?? 0;
        const sem = s >= MIN_SCORE && s >= best - MAX_GAP_FROM_BEST;
        const relevance = s + (kw ? 0.15 : 0) + (p.isFeaturedResearcher ? 0.02 : 0);
        return { p, kw, sem, relevance };
      })
      .filter((x) => x.kw || x.sem)
      .sort((a, b) => b.relevance - a.relevance);

    for (const x of ranked) if (!x.kw && x.sem) meaningOnly.push(x.p.slug);
    ranked_ = ranked.map((x) => x.p);
  }

  // Strip the embedding so it never reaches the browser.
  const profiles: DirectoryProfile[] = ranked_.map(({ embedding: _embedding, ...rest }) => rest);

  const uniq = (xs: string[]) =>
    [...new Map(xs.filter(Boolean).map((x) => [norm(x), x])).values()].sort((a, b) => a.localeCompare(b));

  return {
    profiles,
    semantic,
    meaningOnly,
    total: all.length,
    facets: {
      skills: uniq(all.flatMap((p) => p.skills)),
      subjects: uniq(all.flatMap((p) => p.subjects)),
      grades: uniq(all.map((p) => p.grade ?? "")),
    },
  };
}
