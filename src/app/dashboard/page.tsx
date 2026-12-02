import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getOrCreateProfile } from "@/lib/profile";
import { ConsentToggle } from "@/components/ConsentToggle";
import { InputsForm } from "@/components/InputsForm";
import { ProfileEditor } from "@/components/ProfileEditor";
import { DeleteAccount } from "@/components/DeleteAccount";
import { ClearEntries } from "@/components/ClearEntries";
import type { ProfileData } from "@/lib/profile-schema";

export const metadata = { title: "Your profile" };
// Server actions on this page call the LLM; Vercel's default 10s limit is too short.
export const maxDuration = 60;

export default async function Dashboard() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const profile = await getOrCreateProfile(session.user);
  const isPublic = profile.consentPublic && profile.published;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome, {session.user.name ?? session.user.email}</h1>
        <p className="mt-1 text-ink/70">
          Status:{" "}
          <span className={`font-semibold ${isPublic ? "text-spark" : "text-ink"}`}>
            {isPublic ? "Public in the directory" : "Private (not listed)"}
          </span>
        </p>
      </div>

      <section className="rounded-2xl bg-lavender p-6">
        <h2 className="mb-4 text-sm font-semibold tracking-wide text-spark uppercase">Privacy and consent</h2>
        <ConsentToggle initial={profile.consentPublic} />
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Your profile card</h2>
        <p className="mt-1 mb-4 text-sm text-ink/70">
          Make your card with AI or by hand. You always see a preview before publishing, and nothing is public until
          you publish and consent is on.
        </p>
        <ProfileEditor
          featured={profile.isFeaturedResearcher}
          accountEmail={session.user.email ?? ""}
          aiInputs={
            <div>
              <h3 className="font-semibold">Your resume and projects</h3>
              <p className="mt-1 mb-4 text-sm text-ink/70">
                Add what you have. Messy or partial is fine; AI will turn it into a card you can check and edit.
              </p>
              <InputsForm
                hasResume={Boolean(profile.resumeText)}
                resumeChars={profile.resumeText?.length ?? 0}
                fileName={profile.resumeFileName}
                notes={profile.projectNotes ?? ""}
              />
            </div>
          }
          initial={{
            name: profile.name,
            school: profile.school,
            grade: profile.grade,
            headline: profile.headline ?? "",
            skills: profile.skills,
            subjects: profile.subjects,
            research: (profile.research ?? []) as ProfileData["research"],
            projects: (profile.projects ?? []) as ProfileData["projects"],
            links: (profile.links ?? []) as ProfileData["links"],
            hideSchool: profile.hideSchool,
            hideGrade: profile.hideGrade,
            hideLinks: profile.hideLinks,
            showContactEmail: profile.showContactEmail,
            // Default to the sign-in email; it stays private unless showContactEmail is switched on.
            contactEmail: profile.contactEmail ?? session.user.email ?? "",
          }}
          canGenerate={Boolean(profile.resumeText || profile.projectNotes)}
          consent={profile.consentPublic}
          published={profile.published}
          slug={profile.slug}
        />
      </section>

      <section className="rounded-2xl border border-red-200 bg-white p-6">
        <h2 className="text-lg font-semibold">Remove my card</h2>
        <p className="mt-1 mb-4 text-sm text-ink/70">
          To hide your card but keep your data, turn off the consent switch above or unpublish. To start over, clear
          all entries. To erase everything, delete your account: your profile, resume text and notes are permanently
          removed.
        </p>
        <div className="flex flex-wrap gap-3">
          <ClearEntries />
          <DeleteAccount />
        </div>
      </section>
    </div>
  );
}
