"use client";

import { useActionState, useTransition } from "react";
import { removeResume, saveInputs, type InputsState } from "@/app/dashboard/inputs-action";

const initial: InputsState = { ok: false, message: "" };

export function InputsForm({
  hasResume,
  resumeChars,
  fileName,
  notes,
}: {
  hasResume: boolean;
  resumeChars: number;
  fileName: string | null;
  notes: string;
}) {
  const [state, action, pending] = useActionState(saveInputs, initial);
  const [removing, startRemove] = useTransition();

  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="resume" className="block text-sm font-semibold">
          Resume (PDF, max 4 MB)
        </label>
        <input
          id="resume"
          name="resume"
          type="file"
          accept="application/pdf,.pdf"
          className="mt-2 block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-lavender file:px-4 file:py-2 file:font-semibold file:text-spark hover:file:bg-spark/10"
        />
        {hasResume ? (
          <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg bg-lavender px-3 py-2 text-sm">
            <span className="font-semibold text-spark">✓ Resume saved</span>
            <span className="text-ink/70">
              {fileName ? `${fileName} · ` : ""}
              {resumeChars.toLocaleString()} characters read
            </span>
            <button
              type="button"
              disabled={removing}
              onClick={() => startRemove(async () => void (await removeResume()))}
              className="ml-auto text-xs font-semibold text-red-700 hover:underline disabled:opacity-50"
            >
              {removing ? "Removing..." : "Remove"}
            </button>
          </div>
        ) : (
          <p className="mt-1 text-xs text-ink/60">No resume saved yet.</p>
        )}
        <p className="mt-1 text-xs text-ink/60">
          The file picker clears after saving. Your resume is stored as text only; the PDF itself is not kept.
          Choose a new file to replace it.
        </p>
      </div>

      <div>
        <label htmlFor="projectNotes" className="block text-sm font-semibold">
          Projects, links and notes
        </label>
        <textarea
          id="projectNotes"
          name="projectNotes"
          rows={6}
          maxLength={10000}
          defaultValue={notes}
          placeholder="e.g. Built a weather app (github.com/me/weather). Research on solar cells with Dr. Rao at IISc..."
          className="mt-2 w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm outline-none focus:border-spark focus:ring-2 focus:ring-spark/20"
        />
      </div>

      <div className="flex items-center gap-4">
        <button
          disabled={pending}
          className="rounded-full bg-spark px-5 py-2.5 font-semibold text-white hover:bg-deep disabled:opacity-60"
        >
          {pending ? "Saving..." : "Save"}
        </button>
        {state.message && (
          <p role="status" className={`text-sm ${state.ok ? "text-spark" : "text-red-700"}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
