import { db } from "@/lib/db";
import { normalizeGrade, type ProfileData } from "@/lib/profile-schema";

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

async function loadPublic(): Promise<DirectoryProfile[]> {
  const rows = await db.profile.findMany({
    where: publicWhere,
    orderBy: [{ isFeaturedResearcher: "desc" }, { updatedAt: "desc" }],
    select: {
      slug: true, name: true, school: true, hideSchool: true, grade: true, headline: true,
      skills: true, subjects: true, projects: true, research: true, isFeaturedResearcher: true,
    },
  });
  return rows.map(({ hideSchool, projects, research, ...r }) => ({
    ...r,
    grade: normalizeGrade(r.grade),
    school: hideSchool ? null : r.school,
    projects: (projects ?? []) as ProfileData["projects"],
    research: (research ?? []) as ProfileData["research"],
  }));
}

export type PublicProfile = DirectoryProfile & { links: ProfileData["links"]; updatedAt: Date };

/** Returns null unless the profile is public (consent + published). */
export async function getPublicProfile(slug: string): Promise<PublicProfile | null> {
  const r = await db.profile.findFirst({
    where: { slug, ...publicWhere },
    select: {
      slug: true, name: true, school: true, hideSchool: true, grade: true, headline: true,
      skills: true, subjects: true, projects: true, research: true, links: true,
      isFeaturedResearcher: true, updatedAt: true,
    },
  });
  if (!r) return null;
  const { hideSchool, projects, research, links, ...rest } = r;
  return {
    ...rest,
    grade: normalizeGrade(rest.grade),
    school: hideSchool ? null : r.school,
    projects: (projects ?? []) as ProfileData["projects"],
    research: (research ?? []) as ProfileData["research"],
    links: (links ?? []) as ProfileData["links"],
  };
}

/** Slugs + last-modified of all public profiles (sitemap, llms.txt). */
export async function listPublicForIndex() {
  return db.profile.findMany({
    where: publicWhere,
    orderBy: [{ isFeaturedResearcher: "desc" }, { updatedAt: "desc" }],
    select: {
      slug: true, name: true, headline: true, skills: true, subjects: true,
      isFeaturedResearcher: true, updatedAt: true, grade: true, school: true, hideSchool: true,
    },
  });
}

/**
 * Filtering is done in memory: the directory is small and project text lives in
 * JSON, which is awkward to search in SQL. Swap for SQL/full-text if it grows to thousands.
 */
export async function getDirectory(f: DirectoryFilters) {
  const all = await loadPublic();

  const q = f.q ? norm(f.q) : "";
  const project = f.project ? norm(f.project) : "";

  const profiles = all.filter((p) => {
    if (f.skill && !p.skills.some((s) => eq(s, f.skill!))) return false;
    if (f.subject && !p.subjects.some((s) => eq(s, f.subject!))) return false;
    if (f.grade && !(p.grade && eq(p.grade, f.grade))) return false;

    const projectText = p.projects.map((x) => `${x.title} ${x.description}`).join(" ").toLowerCase();
    if (project && !projectText.includes(project)) return false;

    if (q) {
      const researchText = p.research.map((x) => `${x.title} ${x.summary} ${x.mentor ?? ""}`).join(" ");
      const hay = [p.name, p.school, p.grade, p.headline, p.skills.join(" "), p.subjects.join(" "), projectText, researchText]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!q.split(/\s+/).every((word) => hay.includes(word))) return false;
    }
    return true;
  });

  const uniq = (xs: string[]) =>
    [...new Map(xs.filter(Boolean).map((x) => [norm(x), x])).values()].sort((a, b) => a.localeCompare(b));

  return {
    profiles,
    total: all.length,
    facets: {
      skills: uniq(all.flatMap((p) => p.skills)),
      subjects: uniq(all.flatMap((p) => p.subjects)),
      grades: uniq(all.map((p) => p.grade ?? "")),
    },
  };
}
