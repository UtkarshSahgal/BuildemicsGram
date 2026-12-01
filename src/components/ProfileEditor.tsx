"use client";

import { useState, useTransition } from "react";
import { generateProfileAction, saveProfileAction } from "@/app/dashboard/profile-actions";
import type { ProfileData } from "@/lib/profile-schema";

const field =
  "w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm outline-none focus:border-spark focus:ring-2 focus:ring-spark/20";
const btnGhost = "rounded-lg border border-ink/20 px-3 py-1.5 text-sm font-semibold hover:bg-lavender";

const toList = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export function ProfileEditor({
  initial,
  canGenerate,
  consent,
  published,
  slug,
}: {
  initial: ProfileData;
  canGenerate: boolean;
  consent: boolean;
  published: boolean;
  slug: string;
}) {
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
    contactEmail: p.contactEmail.trim(),
    skills: toList(skills),
    subjects: toList(subjects),
    research: p.research.filter((r) => r.title.trim()),
    projects: p.projects.filter((x) => x.title.trim()).map((x) => ({ ...x, url: x.url?.trim() || undefined })),
    links: p.links.filter((l) => l.label.trim() || l.url.trim()),
  });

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
        setMsg({ ok: true, text: "Generated. Review every field below, edit anything that's wrong, then publish." });
      } else setMsg({ ok: false, text: r.message });
    });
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={generate}
          disabled={pending || !canGenerate}
          className="rounded-lg bg-gradient-to-r from-lilac to-deep px-5 py-2.5 font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Working..." : "Generate profile with AI"}
        </button>
        {!canGenerate && <span className="text-sm text-ink/60">Save a resume or notes above first.</span>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="name">Name</label>
          <input id="name" className={field} value={p.name} maxLength={100} onChange={(e) => set("name", e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="grade">Grade</label>
          <input id="grade" className={field} value={p.grade ?? ""} maxLength={40} onChange={(e) => set("grade", e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="school">School</label>
          <input id="school" className={field} value={p.school ?? ""} maxLength={150} onChange={(e) => set("school", e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="headline">Headline</label>
          <input id="headline" className={field} value={p.headline} maxLength={160} onChange={(e) => set("headline", e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="skills">Skills (comma-separated)</label>
          <input id="skills" className={field} value={skills} onChange={(e) => setSkills(e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="subjects">Subjects (comma-separated)</label>
          <input id="subjects" className={field} value={subjects} onChange={(e) => setSubjects(e.target.value)} />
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

      <fieldset className="space-y-3 rounded-xl bg-lavender p-4">
        <legend className="px-1 text-sm font-semibold tracking-wide text-spark uppercase">Field privacy</legend>
        <p className="text-sm text-ink/70">
          Choose what stays off your public card. Hidden fields are removed everywhere: the card, your profile page,
          search results, and what search engines and AI tools can read.
        </p>
        <Check label="Hide my school" checked={p.hideSchool} onChange={(v) => set("hideSchool", v)} />
        <Check label="Hide my grade" checked={p.hideGrade} onChange={(v) => set("hideGrade", v)} />
        <Check label="Hide my links (GitHub, LinkedIn and so on)" checked={p.hideLinks} onChange={(v) => set("hideLinks", v)} />
        <Check
          label="Show a contact email on my profile"
          checked={p.showContactEmail}
          onChange={(v) => set("showContactEmail", v)}
        />
        {p.showContactEmail && (
          <div>
            <label className="mb-1 block text-sm font-semibold" htmlFor="contactEmail">Contact email</label>
            <input
              id="contactEmail"
              type="email"
              className={field}
              value={p.contactEmail}
              maxLength={120}
              placeholder="you@example.com"
              onChange={(e) => set("contactEmail", e.target.value)}
            />
            <p className="mt-1 text-xs text-ink/60">
              Off by default. Anyone, including spam bots, can read it on your public page. Your sign-in email is never shown.
            </p>
          </div>
        )}
      </fieldset>

      <div className="space-y-3 border-t border-ink/10 pt-4">
        {!consent && (
          <p className="rounded-lg bg-lavender px-3 py-2 text-sm">
            Publishing saves your profile, but it stays hidden until you turn on the consent switch above.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={pending} onClick={() => save(true)}
            className="rounded-lg bg-spark px-5 py-2.5 font-semibold text-white hover:bg-deep disabled:opacity-60">
            {isPublished ? "Save and keep published" : "Publish"}
          </button>
          <button type="button" disabled={pending} onClick={() => save(false)} className={btnGhost}>
            {isPublished ? "Unpublish (save as draft)" : "Save draft"}
          </button>
          {isPublished && consent && (
            <a href={`/students/${slug}`} className="text-sm font-semibold text-spark hover:text-deep">View public page</a>
          )}
        </div>
        {msg && (
          <p role="status" className={`text-sm ${msg.ok ? "text-spark" : "text-red-700"}`}>{msg.text}</p>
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
