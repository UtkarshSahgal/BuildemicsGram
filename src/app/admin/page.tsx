import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { setFeatured } from "./actions";

export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) notFound();
  const me = await db.user.findUnique({ where: { id: session.user.id }, select: { isAdmin: true } });
  if (!me?.isAdmin) notFound(); // hide the page's existence from non-admins

  const profiles = await db.profile.findMany({
    orderBy: [{ isFeaturedResearcher: "desc" }, { updatedAt: "desc" }],
    select: {
      id: true, name: true, slug: true, consentPublic: true, published: true, isFeaturedResearcher: true,
      user: { select: { email: true } },
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Admin: Buildemics Researchers</h1>
      <p className="text-sm text-ink/70">
        Mark students who completed a Buildemics research programme. Featured students get the badge and appear first.
      </p>
      <ul className="divide-y divide-ink/10 rounded-2xl bg-white shadow-sm">
        {profiles.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-semibold">{p.name || "(no name yet)"}</p>
              <p className="truncate text-xs text-ink/60">
                {p.user.email} · {p.consentPublic && p.published ? "Public" : "Not public"}
              </p>
            </div>
            <form action={setFeatured.bind(null, p.id, !p.isFeaturedResearcher)}>
              <button
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${
                  p.isFeaturedResearcher
                    ? "bg-spark text-white hover:bg-deep"
                    : "border border-spark text-spark hover:bg-lavender"
                }`}
              >
                {p.isFeaturedResearcher ? "Researcher ✓ (remove)" : "Mark as Researcher"}
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
