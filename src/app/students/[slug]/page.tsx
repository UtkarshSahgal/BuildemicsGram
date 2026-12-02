import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProfile } from "@/lib/directory";
import { SITE_URL, profileUrl } from "@/lib/site";
import { ResearcherBadge } from "@/components/ProfileCard";
import { ShareButton } from "@/components/ShareButton";

type Props = { params: Promise<{ slug: string }> };

function description(p: NonNullable<Awaited<ReturnType<typeof getPublicProfile>>>) {
  const parts = [p.headline, p.skills.length ? `Skills: ${p.skills.slice(0, 6).join(", ")}.` : ""];
  return parts.filter(Boolean).join(" ").slice(0, 200) || `${p.name} is a Buildemics student.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) return { title: "Profile not found", robots: { index: false } };
  const url = profileUrl(p.slug);
  return {
    title: `${p.name}${p.isFeaturedResearcher ? " · Buildemics Researcher" : ""}`,
    description: description(p),
    alternates: { canonical: url },
    openGraph: { type: "profile", url, title: `${p.name} | Buildemics`, description: description(p), siteName: "Buildemics" },
    twitter: { card: "summary_large_image", title: `${p.name} | Buildemics`, description: description(p) },
  };
}

export default async function StudentPage({ params }: Props) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) notFound();

  const url = profileUrl(p.slug);
  const meta = [p.grade, p.school].filter(Boolean).join(" · ");

  // schema.org structured data: what search engines and AI assistants parse.
  const person = {
    "@type": "Person",
    "@id": `${url}#person`,
    name: p.name,
    url,
    jobTitle: "Student",
    ...(p.headline ? { description: p.headline } : {}),
    ...(p.school ? { alumniOf: { "@type": "EducationalOrganization", name: p.school } } : {}),
    ...(p.contactEmail ? { email: p.contactEmail } : {}), // only present if the student opted in
    knowsAbout: [...p.skills, ...p.subjects],
    sameAs: p.links.map((l) => l.url),
    memberOf: { "@type": "Organization", name: "Buildemics", url: SITE_URL },
    ...(p.isFeaturedResearcher
      ? { award: "Buildemics Researcher (completed a Buildemics research programme)" }
      : {}),
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": url,
    url,
    dateModified: p.updatedAt.toISOString(),
    mainEntity: person,
  };

  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <script
        type="application/ld+json"
        // "<" is escaped so profile text can never close the script tag early.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <Link href="/" className="text-sm font-semibold text-spark hover:text-deep">← All students</Link>

      <header className={`rounded-2xl p-6 md:p-8 ${p.isFeaturedResearcher ? "bg-lavender ring-1 ring-lilac" : "bg-white shadow-sm"}`}>
        {p.isFeaturedResearcher && <div className="mb-3"><ResearcherBadge /></div>}
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{p.name}</h1>
        {meta && <p className="mt-1 text-ink/60">{meta}</p>}
        {p.headline && <p className="mt-4 text-lg text-ink/80">{p.headline}</p>}
        <div className="mt-5">
          <ShareButton url={url} title={`${p.name} | Buildemics`} />
        </div>
      </header>

      {(p.skills.length > 0 || p.subjects.length > 0) && (
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          {p.skills.length > 0 && <Tags title="Skills" items={p.skills} />}
          {p.subjects.length > 0 && <div className={p.skills.length ? "mt-5" : ""}><Tags title="Subjects" items={p.subjects} /></div>}
        </section>
      )}

      {p.research.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight">Research</h2>
          {p.research.map((r, i) => (
            <div key={i} className="rounded-2xl bg-white p-5 shadow-sm">
              <h3 className="font-semibold">{r.title}</h3>
              {r.mentor && <p className="text-sm text-ink/60">Mentor: {r.mentor}</p>}
              {r.summary && <p className="mt-2 text-sm text-ink/80">{r.summary}</p>}
            </div>
          ))}
        </section>
      )}

      {p.projects.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight">Projects</h2>
          {p.projects.map((r, i) => (
            <div key={i} className="rounded-2xl bg-white p-5 shadow-sm">
              <h3 className="font-semibold">{r.title}</h3>
              {r.description && <p className="mt-2 text-sm text-ink/80">{r.description}</p>}
              {r.url && (
                <a href={r.url} target="_blank" rel="noopener noreferrer nofollow ugc" className="mt-2 inline-block text-sm font-semibold break-all text-spark hover:text-deep">
                  {r.url}
                </a>
              )}
            </div>
          ))}
        </section>
      )}

      {p.contactEmail && (
        <section className="space-y-2">
          <h2 className="text-xl font-semibold tracking-tight">Contact</h2>
          <a href={`mailto:${p.contactEmail}`} className="font-semibold break-all text-spark hover:text-deep">
            {p.contactEmail}
          </a>
        </section>
      )}

      {p.links.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold tracking-tight">Links</h2>
          <ul className="flex flex-wrap gap-2">
            {p.links.map((l, i) => (
              <li key={i}>
                <a href={l.url} target="_blank" rel="noopener noreferrer nofollow ugc" className="inline-block rounded-full border border-spark px-3 py-1.5 text-sm font-semibold text-spark hover:bg-lavender">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

function Tags({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold tracking-wide text-spark uppercase">{title}</h2>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((s) => (
          <li key={s} className="rounded-full border border-ink/15 bg-chalk px-3 py-1 text-sm">{s}</li>
        ))}
      </ul>
    </div>
  );
}
