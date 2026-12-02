import Link from "next/link";
import { getDirectory } from "@/lib/directory";
import { ProfileCard } from "@/components/ProfileCard";

export const metadata = {
  title: "Student Directory",
  description:
    "Browse Buildemics students: research projects, builds and skills. Search by skill, subject, grade or project.",
};

type Params = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 100) || undefined;

const input =
  "w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm outline-none focus:border-spark focus:ring-2 focus:ring-spark/20";

export default async function Home({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const filters = {
    q: one(sp.q),
    skill: one(sp.skill),
    subject: one(sp.subject),
    grade: one(sp.grade),
    project: one(sp.project),
  };
  const { profiles, total, facets, semantic, meaningOnly } = await getDirectory(filters);
  const related = new Set(meaningOnly);
  const active = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-8">
      {one(sp.deleted) === "1" && (
        <p role="status" className="rounded-xl bg-lavender px-4 py-3 text-sm font-semibold text-spark">
          Your account and all your data have been deleted.
        </p>
      )}
      <section className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          Buildemics <span className="text-spark">Student Directory</span>
        </h1>
        <p className="mt-2 max-w-2xl text-ink/70">
          Research, projects and skills from school students building real things with PhD mentors.
        </p>

        <form method="get" className="mt-6 space-y-3" role="search">
          <div className="flex gap-2">
            <input
              name="q"
              type="search"
              defaultValue={filters.q}
              placeholder='Try "climate research"'
              aria-label="Search the directory"
              className={input}
            />
            <button className="shrink-0 rounded-full bg-spark px-5 py-2 text-sm font-semibold text-white hover:bg-deep">
              Search
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Select name="skill" label="Skill" value={filters.skill} options={facets.skills} />
            <Select name="subject" label="Subject" value={filters.subject} options={facets.subjects} />
            <Select name="grade" label="Grade" value={filters.grade} options={facets.grades} />
            <div>
              <label htmlFor="project" className="mb-1 block text-xs font-semibold text-ink/70">Project</label>
              <input id="project" name="project" defaultValue={filters.project} placeholder="e.g. weather app" className={input} />
            </div>
          </div>
          {active && (
            <Link href="/" className="inline-block text-sm font-semibold text-spark hover:text-deep">
              Clear all filters
            </Link>
          )}
        </form>
      </section>

      <section aria-live="polite">
        <p className="mb-4 text-sm text-ink/60">
          {active ? `${profiles.length} of ${total} students` : `${total} ${total === 1 ? "student" : "students"}`}
          {semantic === "used" && " · Smart search: also matches by meaning"}
          {semantic === "unavailable" && " · Smart search is unavailable right now; showing keyword matches"}
        </p>
        {profiles.length === 0 ? (
          <div className="rounded-2xl bg-lavender p-8 text-center">
            <p className="font-semibold">{total === 0 ? "No profiles yet." : "No students match those filters."}</p>
            {active && <p className="mt-1 text-sm text-ink/70">Try fewer filters or a different search.</p>}
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {profiles.map((p) => (
              <li key={p.slug}>
                <ProfileCard p={p} related={related.has(p.slug)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Select({ name, label, value, options }: { name: string; label: string; value?: string; options: string[] }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-xs font-semibold text-ink/70">{label}</label>
      <select id={name} name={name} defaultValue={value ?? ""} className={input}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}
