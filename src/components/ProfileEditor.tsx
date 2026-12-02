"use client";

import { useState, useTransition } from "react";
import { generateProfileAction, saveProfileAction } from "@/app/dashboard/profile-actions";
import { profileSchema, type ProfileData } from "@/lib/profile-schema";
import { CardPreview } from "@/components/CardPreview";

const field =
  "w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm outline-none focus:border-spark focus:ring-2 focus:ring-spark/20";
const btnGhost = "rounded-lg border border-ink/20 px-3 py-1.5 text-sm font-semibold hover:bg-lavender";
const btnPrimary = "rounded-lg bg-spark px-5 py-2.5 font-semibold text-white hover:bg-deep disabled:opacity-60";

const toList = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

type Mode = "ai" | "manual" | null;
// "inputs" = AI upload step, "fields" = the form, "preview" = review the card before publishing.
type View = "inputs" | "fields" | "preview";

export function ProfileEditor({
  initial,
  canGenerate,
  consent,
  published,
  featured,
  slug,
  aiInputs,
  accountEmail,
}: {
  /** The email the student signed in with (e.g. their Gmail). Shown publicly only if they switch it on. */
  accountEmail: string;
  initial: ProfileData;
  canGenerate: boolean;
  consent: boolean;
  published: boolean;
  featured: boolean;
  slug: string;
  /** The resume/notes upload form, rendered on the server and shown in AI mode. */
  aiInputs: React.ReactNode;
}) {
  const hasCard = initial.name.trim() !== "";
  const [mode, setMode] = useState<Mode>(null);
  // Returning students see their existing card; new students start by choosing a mode.
  const [view, setView] = useState<View | null>(hasCard ? "preview" : null);

  const [p, setP] = useState<ProfileData>(initial);
  const [skills, setSkills] = useState(initial.skills.join(", "));
  const [subjects, setSubjects] = useState(initial.subjects.join(", "));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPublished, setIsPublished] = useState(published);
  const [pending, start] = useTransition();

  const current = (): ProfileData => ({
    ...p,
    school: p.school?.trim() || null,
    grade: p.grade?.trim() || null,
    contactEmail: p.contactEmail.trim() || (p.showContactEmail ? accountEmail : ""),
    skills: toList(skills),
    subjects: toList(subjects),
    research: p.research.filter((r) => r.title.trim()),
    projects: p.projects.filter((x) => x.title.trim()).map((x) => ({ ...x, url: x.url?.trim() || undefined })),
    links: p.links.filter((l) => l.label.trim() || l.url.trim()),
  });

  function choose(next: "ai" | "manual") {
    setMsg(null);
    setMode(next);
    setView(next === "ai" ? "inputs" : "fields");
  }

  function generate() {
    setMsg(null);
    start(async () => {
      const r = await generateProfileAction();
      if (r.ok) {
        // Privacy choices are the student's, so regenerating must never reset them.
        setP((prev) => ({
          ...r.profile,
          hideSchool: prev.hideSchool,
          hideGrade: prev.hideGrade,
          hideLinks: prev.hideLinks,
          showContactEmail: prev.showContactEmail,
          contactEmail: prev.contactEmail,
        }));
        setSkills(r.profile.skills.join(", "));
        setSubjects(r.profile.subjects.join(", "));
        setView("preview");
        setMsg({ ok: true, text: "Your card is ready. Check it below, edit anything that's wrong, then publish." });
      } else setMsg({ ok: false, text: r.message });
    });
  }

  /** "Make card": validate the form and show the preview. Nothing is saved yet. */
  function makeCard() {
    const data = current();
    const check = profileSchema.safeParse(data);
    if (!check.success) {
      const first = check.error.issues[0];
      setMsg({ ok: false, text: `${fieldName(first.path[0])}: ${first.message}` });
      return;
    }
    setP(data);
    setMsg(null);
    setView("preview");
  }

  function save(publish: boolean) {
    setMsg(null);
    start(async () => {
      const r = await saveProfileAction(current(), publish);
      setMsg({ ok: r.ok, text: r.message });
      if (r.ok) setIsPublished(publish);
    });
  }

  const set = <K extends keyof ProfileData>(k: K, v: ProfileData[K]) => setP((s) => ({ ...s, [k]: v }));
  const label = "mb-1 block text-sm font-semibold";

  const status = msg && (
    <p role="status" className={`text-sm ${msg.ok ? "text-spark" : "text-red-700"}`}>{msg.text}</p>
  );

  return (
    <div className="space-y-6">
      {/* Step 1: choose how to build the card. */}
      <div>
        <p className="mb-3 text-sm font-semibold">{hasCard ? "Rebuild your card" : "How do you want to make your card?"}</p>
        <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Choose how to make your card">
          <ModeButton
            active={mode === "ai"}
            onClick={() => choose("ai")}
            title="Use AI to generate my card"
            text="Upload a resume or paste notes. AI drafts the card and shows it to you before you publish."
          />
          <ModeButton
            active={mode === "manual"}
            onClick={() => choose("manual")}
            title="Fill in my card manually"
            text="Type the details yourself, press Make card to preview it, then publish."
          />
        </div>
      </div>

      {/* AI mode: upload, then generate. */}
      {view === "inputs" && (
        <div className="space-y-5 rounded-xl border border-ink/10 p-4">
          {aiInputs}
          <div className="flex flex-wrap items-center gap-3 border-t border-ink/10 pt-4">
            <button
              type="button"
              onClick={generate}
              disabled={pending || !canGenerate}
              className="rounded-lg bg-gradient-to-r from-lilac to-deep px-5 py-2.5 font-semibold text-white disabled:opacity-50"
            >
              {pending ? "Generating your card..." : "Generate card with AI"}
            </button>
            {!canGenerate && <span className="text-sm text-ink/60">Save a resume or notes first.</span>}
          </div>
          {status}
        </div>
      )}

      {/* Manual mode (or editing an AI draft): the form, then Make card. */}
      {view === "fields" && (
        <div className="space-y-6 rounded-xl border border-ink/10 p-4">
          <p className="text-sm text-ink/70">
            <span className="font-semibold text-ink">Name</span> is required. Everything else is optional, but a
            headline and a few skills make your card much more useful.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="name">Name *</label>
              <input id="name" required className={field} value={p.name} maxLength={100} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor="grade">Grade</label>
              <input id="grade" className={field} value={p.grade ?? ""} maxLength={40} placeholder="e.g. Grade 11" onChange={(e) => set("grade", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className={label} htmlFor="school">School</label>
              <input id="school" className={field} value={p.school ?? ""} maxLength={150} onChange={(e) => set("school", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className={label} htmlFor="headline">Headline</label>
              <input id="headline" className={field} value={p.headline} maxLength={160} placeholder="One sentence about what you work on" onChange={(e) => set("headline", e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor="skills">Skills (comma-separated)</label>
              <input id="skills" className={field} value={skills} placeholder="Python, Arduino, Research" onChange={(e) => setSkills(e.target.value)} />
            </div>
            <div>
              <label className={label} htmlFor="subjects">Subjects (comma-separated)</label>
              <input id="subjects" className={field} value={subjects} placeholder="Physics, Biology" onChange={(e) => setSubjects(e.target.value)} />
            </div>
          </div>

          <Group title="Research" onAdd={() => p.research.length < 5 && set("research", [...p.research, { title: "", summary: "" }])}>
            {p.research.map((r, i) => (
              <Card key={i} onRemove={() => set("research", p.research.filter((_, j) => j !== i))}>
                <input aria-label="Research title" placeholder="Title" className={field} value={r.title} maxLength={160}
                  onChange={(e) => set("research", p.research.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                <input aria-label="Mentor" placeholder="Mentor (optional)" className={field} value={r.mentor ?? ""} maxLength={120}
                  onChange={(e) => set("research", p.research.map((x, j) => (j === i ? { ...x, mentor: e.target.value || undefined } : x)))} />
                <textarea aria-label="Research summary" placeholder="Summary" rows={3} className={field} value={r.summary} maxLength={600}
                  onChange={(e) => set("research", p.research.map((x, j) => (j === i ? { ...x, summary: e.target.value } : x)))} />
              </Card>
            ))}
          </Group>

          <Group title="Projects" onAdd={() => p.projects.length < 8 && set("projects", [...p.projects, { title: "", description: "" }])}>
            {p.projects.map((r, i) => (
              <Card key={i} onRemove={() => set("projects", p.projects.filter((_, j) => j !== i))}>
                <input aria-label="Project title" placeholder="Title" className={field} value={r.title} maxLength={160}
                  onChange={(e) => set("projects", p.projects.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                <input aria-label="Project URL" placeholder="https://... (optional)" className={field} value={r.url ?? ""} maxLength={500}
                  onChange={(e) => set("projects", p.projects.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
                <textarea aria-label="Project description" placeholder="Description" rows={3} className={field} value={r.description} maxLength={600}
                  onChange={(e) => set("projects", p.projects.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
              </Card>
            ))}
          </Group>

          <Group title="Links" onAdd={() => p.links.length < 8 && set("links", [...p.links, { label: "", url: "" }])}>
            {p.links.map((r, i) => (
              <Card key={i} onRemove={() => set("links", p.links.filter((_, j) => j !== i))}>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input aria-label="Link label" placeholder="Label (e.g. GitHub)" className={field} value={r.label} maxLength={60}
                    onChange={(e) => set("links", p.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <input aria-label="Link URL" placeholder="https://..." className={field} value={r.url} maxLength={500}
                    onChange={(e) => set("links", p.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
                </div>
              </Card>
            ))}
          </Group>

          <div className="space-y-3">
            <h3 className="font-semibold">Email</h3>
            <EmailSection accountEmail={accountEmail} p={p} set={set} />
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-ink/10 pt-4">
            <button type="button" onClick={makeCard} className={btnPrimary}>Make card</button>
            {hasCard || mode === "ai" ? (
              <button type="button" onClick={() => { setMsg(null); setView("preview"); }} className={btnGhost}>
                Back to preview without changes
              </button>
            ) : null}
          </div>
          {status}
        </div>
      )}

      {/* Preview: see the card, set privacy, then publish. */}
      {view === "preview" && (
        <div className="space-y-6 rounded-xl border border-ink/10 p-4">
          <CardPreview p={current()} featured={featured} />

          <div>
            <button type="button" onClick={() => { setMsg(null); setView("fields"); }} className={btnGhost}>
              Edit details
            </button>
          </div>

          <fieldset className="space-y-3 rounded-xl bg-lavender p-4">
            <legend className="px-1 text-sm font-semibold tracking-wide text-spark uppercase">Field privacy</legend>
            <p className="text-sm text-ink/70">
              Choose what stays off your public card. Hidden fields are removed everywhere: the card, your profile page,
              search results, and what search engines and AI tools can read. The preview above updates as you change these.
            </p>
            <Check label="Hide my school" checked={p.hideSchool} onChange={(v) => set("hideSchool", v)} />
            <Check label="Hide my grade" checked={p.hideGrade} onChange={(v) => set("hideGrade", v)} />
            <Check label="Hide my links (GitHub, LinkedIn and so on)" checked={p.hideLinks} onChange={(v) => set("hideLinks", v)} />
            <EmailSection accountEmail={accountEmail} p={p} set={set} />
          </fieldset>

          <div className="space-y-3 border-t border-ink/10 pt-4">
            {!consent && (
              <p className="rounded-lg bg-lavender px-3 py-2 text-sm">
                Publishing saves your card, but it stays hidden until you turn on the consent switch above.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" disabled={pending} onClick={() => save(true)} className={btnPrimary}>
                {pending ? "Saving..." : isPublished ? "Save and keep published" : "Publish"}
              </button>
              <button type="button" disabled={pending} onClick={() => save(false)} className={btnGhost}>
                {isPublished ? "Unpublish (save as draft)" : "Save draft"}
              </button>
              {isPublished && consent && (
                <a href={`/students/${slug}`} className="text-sm font-semibold text-spark hover:text-deep">View public page</a>
              )}
            </div>
            {status}
          </div>
        </div>
      )}
    </div>
  );
}

const FIELD_NAMES: Record<string, string> = {
  name: "Name", school: "School", grade: "Grade", headline: "Headline", skills: "Skills", subjects: "Subjects",
  research: "Research", projects: "Projects", links: "Links", contactEmail: "Contact email",
};
const fieldName = (k: PropertyKey | undefined) => (typeof k === "string" && FIELD_NAMES[k]) || "Card";

function ModeButton({ active, onClick, title, text }: { active: boolean; onClick: () => void; title: string; text: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-xl p-4 text-left transition ${
        active ? "bg-lavender ring-2 ring-spark" : "bg-white ring-1 ring-ink/15 hover:ring-spark/50"
      }`}
    >
      <span className="block font-semibold">{title}</span>
      <span className="mt-1 block text-sm text-ink/70">{text}</span>
    </button>
  );
}

/** Shows the student's email with a small switch asking whether to display it on the public profile. */
function EmailSection({
  accountEmail,
  p,
  set,
}: {
  accountEmail: string;
  p: ProfileData;
  set: <K extends keyof ProfileData>(k: K, v: ProfileData[K]) => void;
}) {
  const usingOther = p.contactEmail !== "" && p.contactEmail.toLowerCase() !== accountEmail.toLowerCase();
  const [custom, setCustom] = useState(usingOther || !accountEmail);
  const shown = p.showContactEmail;

  return (
    <div className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-ink/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-ink/60 uppercase">Your email</p>
          <p className="text-sm font-semibold break-all">{(custom ? p.contactEmail : accountEmail) || "No email added"}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={shown}
          onClick={() => set("showContactEmail", !shown)}
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold transition ${
            shown ? "bg-spark text-white hover:bg-deep" : "border border-spark text-spark hover:bg-lavender"
          }`}
        >
          <span aria-hidden className={`h-2 w-2 rounded-full ${shown ? "bg-white" : "bg-spark/40"}`} />
          {shown ? "Shown on my profile" : "Show this email on my profile?"}
        </button>
      </div>

      {custom && (
        <input
          id="contactEmail"
          type="email"
          aria-label="Email to show"
          className={field}
          value={p.contactEmail}
          maxLength={120}
          placeholder="you@example.com"
          onChange={(e) => set("contactEmail", e.target.value)}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink/60">
        <span>
          {shown
            ? "Visible on your public profile page. Anyone, including spam bots, can read it."
            : "Hidden. Your email is not shown anywhere public."}
        </span>
        {accountEmail && (
          <button
            type="button"
            className="font-semibold text-spark hover:underline"
            onClick={() => {
              if (custom) set("contactEmail", accountEmail);
              else set("contactEmail", "");
              setCustom(!custom);
            }}
          >
            {custom ? "Use my sign-in email instead" : "Use a different email"}
          </button>
        )}
      </div>
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-spark" />
      {label}
    </label>
  );
}

function Group({ title, onAdd, children }: { title: string; onAdd: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{title}</h3>
        <button type="button" onClick={onAdd} className={btnGhost}>+ Add</button>
      </div>
      {children}
    </div>
  );
}

function Card({ children, onRemove }: { children: React.ReactNode; onRemove: () => void }) {
  return (
    <div className="space-y-2 rounded-xl bg-lavender p-3">
      {children}
      <button type="button" onClick={onRemove} className="text-xs font-semibold text-red-700 hover:underline">Remove</button>
    </div>
  );
}
