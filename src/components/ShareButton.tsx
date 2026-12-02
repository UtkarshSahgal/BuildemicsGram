"use client";

import { useState } from "react";

export function ShareButton({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // User cancelled the share sheet, or clipboard is blocked: nothing to do.
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="rounded-full border border-spark px-4 py-2 text-sm font-semibold text-spark hover:bg-white"
    >
      {copied ? "Link copied ✓" : "Share profile"}
    </button>
  );
}
