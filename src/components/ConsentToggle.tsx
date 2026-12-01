"use client";

import { useOptimistic, useTransition } from "react";
import { setConsent } from "@/app/dashboard/actions";

export function ConsentToggle({ initial }: { initial: boolean }) {
  const [pending, startTransition] = useTransition();
  const [checked, setOptimistic] = useOptimistic(initial);

  function toggle() {
    const next = !checked;
    startTransition(async () => {
      setOptimistic(next);
      await setConsent(next);
    });
  }

  return (
    <label className="flex cursor-pointer items-start gap-4">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Show my profile in the Buildemics public directory"
        disabled={pending}
        onClick={toggle}
        className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-spark focus-visible:ring-offset-2 ${
          checked ? "bg-spark" : "bg-ink/25"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
      <span>
        <span className="block font-semibold">Show my profile in the Buildemics public directory</span>
        <span className="mt-1 block text-sm text-ink/70">
          {checked
            ? "Consent given. Your profile appears publicly once you publish it. Turn this off at any time to hide it immediately."
            : "Off. Nothing about you is public. Turn this on only if you want your profile listed publicly."}
        </span>
      </span>
    </label>
  );
}
