import { CardLink } from "@/components/CardLink";
import type { DirectoryProfile } from "@/lib/directory";

export function ResearcherBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-spark px-2.5 py-0.5 text-xs font-semibold text-white">
      <svg aria-hidden viewBox="0 0 20 20" className="h-3 w-3 fill-current">
        <path d="M10 1l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 14.5 4.6 17.5l1.2-6L1.3 7.3l6.1-.7z" />
      </svg>
      Buildemics Researcher
    </span>
  );
}

export function ProfileCard({ p, related = false }: { p: DirectoryProfile; related?: boolean }) {
  const meta = [p.grade, p.school].filter(Boolean).join(" · ");
  return (
    <CardLink
      href={`/students/${p.slug}`}
      className={`group flex h-full flex-col rounded-2xl p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-spark focus-visible:outline-none ${
        p.isFeaturedResearcher ? "bg-lavender ring-1 ring-lilac" : "bg-white"
      }`}
    >
      {(p.isFeaturedResearcher || related) && (
        <div className="mb-3 flex flex-wrap gap-2">
          {p.isFeaturedResearcher && <ResearcherBadge />}
          {related && (
            <span className="rounded-full border border-spark px-2.5 py-0.5 text-xs font-semibold text-spark">
              Related match
            </span>
          )}
        </div>
      )}
      <h2 className="text-lg font-bold group-hover:text-spark">{p.name}</h2>
      {meta && <p className="mt-0.5 text-sm text-ink/60">{meta}</p>}
      {p.headline && <p className="mt-3 text-sm text-ink/80">{p.headline}</p>}

      {p.skills.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {p.skills.slice(0, 5).map((s) => (
            <li key={s} className="rounded-full border border-ink/15 bg-white px-2.5 py-0.5 text-xs">
              {s}
            </li>
          ))}
          {p.skills.length > 5 && <li className="px-1 py-0.5 text-xs text-ink/60">+{p.skills.length - 5}</li>}
        </ul>
      )}

      <span className="mt-auto pt-4 text-sm font-semibold text-spark">View profile →</span>
    </CardLink>
  );
}
