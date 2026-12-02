"use client";

import { useTransition } from "react";
import { clearEntries } from "@/app/dashboard/clear-action";

export function ClearEntries() {
  const [pending, start] = useTransition();

  function onClick() {
    if (!window.confirm("Clear all entries?\n\nThis empties your profile fields, resume and notes, and unpublishes your card. Your account stays.")) return;
    start(async () => {
      await clearEntries();
      window.location.reload(); // simplest way to reset every form field to the empty saved state
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="rounded-full border border-ink/20 px-4 py-2 text-sm font-semibold hover:bg-lavender disabled:opacity-60"
    >
      {pending ? "Clearing..." : "Clear all entries"}
    </button>
  );
}
