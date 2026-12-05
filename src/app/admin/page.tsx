import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { setFeatured } from "./actions";

export const metadata = { title: "Admin", robots: { index: false } };

/** Netgram's users are in India, so show admin timestamps in IST. */
const fmt = (d: Date | null) =>
  d
    ? d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " IST"
    : "—";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) notFound();
  const me = await db.user.findUnique({ where: { id: session.user.id }, select: { isAdmin: true } });
  if (!me?.isAdmin) notFound(); // hide the page's existence from non-admins

  const profiles = await db.profile.findMany({
    orderBy: [{ isFeaturedResearcher: "desc" }, { updatedAt: "desc" }],
    select: {
      id: true, name: true, slug: true, consentPublic: true, published: true, isFeaturedResearcher: true,
      createdAt: true, updatedAt: true, consentAt: true,
      user: { select: { email: true } },
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Admin: student cards</h1>
      <p className="text-sm text-ink/70">
        {profiles.length} entries. Mark students who completed a Netgram research programme: they get the badge and
        appear first.
      </p>
      <ul className="space-y-3">
        {profiles.map((p) => {
          const isPublic = p.consentPublic && p.published;
          return (
            <li key={p.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {isPublic ? (
                      <Link href={`/students/${p.slug}`} className="hover:text-spark">{p.name || "(no name yet)"}</Link>
                    ) : (
                      p.name || "(no name yet)"
                    )}
                  </p>
                  <p className="truncate text-xs text-ink/60">{p.user.email}</p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isPublic ? "bg-lavender text-spark" : "bg-chalk text-ink/60"
                    }`}
                  >
                    {isPublic ? "Public" : p.published ? "Published, no consent" : p.consentPublic ? "Consent, not published" : "Private"}
                  </span>
                </div>
                <form action={setFeatured.bind(null, p.id, !p.isFeaturedResearcher)}>
                  <button
                    className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
                      p.isFeaturedResearcher
                        ? "bg-spark text-white hover:bg-deep"
                        : "border border-spark text-spark hover:bg-lavender"
                    }`}
                  >
                    {p.isFeaturedResearcher ? "Researcher ✓ (remove)" : "Mark as Researcher"}
                  </button>
                </form>
              </div>

              <dl className="mt-3 grid gap-x-6 gap-y-1 border-t border-ink/10 pt-3 text-xs sm:grid-cols-2">
                <Row label="Entry ID" value={<code className="break-all">{p.id}</code>} />
                <Row label="Slug" value={<code className="break-all">{p.slug}</code>} />
                <Row label="Created" value={fmt(p.createdAt)} />
                <Row label="Last updated" value={fmt(p.updatedAt)} />
                <Row label="Consent given" value={fmt(p.consentAt)} />
              </dl>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <dt className="w-24 shrink-0 text-ink/60">{label}</dt>
      <dd className="min-w-0">{value}</dd>
    </div>
  );
}
