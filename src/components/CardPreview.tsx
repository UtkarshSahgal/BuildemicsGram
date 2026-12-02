import { normalizeGrade, type ProfileData } from "@/lib/profile-schema";
import { ResearcherBadge } from "@/components/ProfileCard";

/**
 * Shows the card exactly as it will appear in the public directory, with the
 * student's privacy choices applied, plus a summary of what the full page shows.
 */
export function CardPreview({ p, featured }: { p: ProfileData; featured: boolean }) {
  const school = p.hideSchool ? null : p.school;
  const grade = p.hideGrade ? null : normalizeGrade(p.grade);
  const meta = [grade, school].filter(Boolean).join(" · ");
  const links = p.hideLinks ? [] : p.links;

  const extras = [
    p.research.length && `${p.research.length} research ${p.research.length === 1 ? "entry" : "entries"}`,
    p.projects.length && `${p.projects.length} ${p.projects.length === 1 ? "project" : "projects"}`,
    p.subjects.length && `${p.subjects.length} ${p.subjects.length === 1 ? "subject" : "subjects"}`,
    links.length && `${links.length} ${links.length === 1 ? "link" : "links"}`,
    p.showContactEmail && p.contactEmail && "contact email",
  ].filter(Boolean);

  const hidden = [p.hideSchool && "school", p.hideGrade && "grade", p.hideLinks && "links"].filter(Boolean);

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,22rem)_1fr] md:items-start">
      <div
        aria-label="Card preview"
        className={`flex flex-col rounded-2xl p-5 shadow-sm ${featured ? "bg-lavender ring-1 ring-lilac" : "bg-white ring-1 ring-ink/10"}`}
      >
        {featured && (
          <div className="mb-3">
            <ResearcherBadge />
          </div>
        )}
        <h3 className="text-lg font-semibold tracking-tight">{p.name || "Your name"}</h3>
        {meta && <p className="mt-0.5 text-sm text-ink/60">{meta}</p>}
        {p.headline && <p className="mt-3 text-sm text-ink/80">{p.headline}</p>}
        {p.skills.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {p.skills.slice(0, 5).map((s) => (
              <li key={s} className="rounded-full border border-ink/15 bg-white px-2.5 py-0.5 text-xs">{s}</li>
            ))}
            {p.skills.length > 5 && <li className="px-1 py-0.5 text-xs text-ink/60">+{p.skills.length - 5}</li>}
          </ul>
        )}
        <span className="mt-4 text-sm font-semibold text-spark">View profile →</span>
      </div>

      <div className="space-y-2 text-sm text-ink/70">
        <p className="font-semibold text-ink">This is how your card will look in the directory.</p>
        {extras.length > 0 && <p>Your full profile page will also show: {extras.join(", ")}.</p>}
        {hidden.length > 0 && <p>Hidden from the public: {hidden.join(", ")}.</p>}
        {!p.headline && <p className="text-red-700">Tip: add a headline so people know what you work on.</p>}
      </div>
    </div>
  );
}
