"use client";

import { useTransition } from "react";
import { deleteAccount } from "@/app/dashboard/delete-action";

export function DeleteAccount() {
  const [pending, start] = useTransition();

  function onClick() {
    const ok = window.confirm(
      "Delete your account and all your data?\n\nYour profile card, resume text and notes will be permanently removed. This cannot be undone.",
    );
    if (ok) start(() => deleteAccount());
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="rounded-full border border-red-700 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
    >
      {pending ? "Deleting..." : "Delete my account and all data"}
    </button>
  );
}
