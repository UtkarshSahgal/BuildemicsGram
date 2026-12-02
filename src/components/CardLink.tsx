"use client";

import Link from "next/link";
import { useRef } from "react";

const ZOOM_MS = 500; // card zooms in to fill the screen
const FADE_MS = 220; // overlay fades away once the profile page is on screen
const MAX_WAIT_MS = 8000; // never leave the overlay up if navigation stalls

/**
 * A directory card link that, on click, zooms the card in to fill the screen while the
 * profile page loads underneath, then fades away. It runs alongside Next's own navigation (onNavigate
 * does not cancel it), so new-tab clicks, keyboard use and reduced-motion users get a normal link.
 */
export function CardLink({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);

  return (
    <Link ref={ref} href={href} className={className} onNavigate={() => ref.current && playZoom(ref.current, href)}>
      {children}
    </Link>
  );
}

function playZoom(card: HTMLElement, href: string) {
  if (typeof window === "undefined" || !card.animate) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const rect = card.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // A backdrop in the page colour hides the old page while the card grows, and the new page while it loads.
  const backdrop = document.createElement("div");
  backdrop.setAttribute("aria-hidden", "true");
  Object.assign(backdrop.style, {
    position: "fixed",
    inset: "0",
    zIndex: "60",
    pointerEvents: "none",
    background: getComputedStyle(document.body).backgroundColor,
    opacity: "0",
  });

  const clone = card.cloneNode(true) as HTMLElement;
  clone.removeAttribute("href");
  clone.setAttribute("aria-hidden", "true");
  clone.tabIndex = -1;
  Object.assign(clone.style, {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: "0",
    zIndex: "61",
    pointerEvents: "none",
    transformOrigin: "center center",
    willChange: "transform, opacity",
  });

  document.body.append(backdrop, clone);

  // Zoom straight in: the card glides to the screen's centre while growing past the edges, then fades.
  const dx = vw / 2 - (rect.left + rect.width / 2);
  const dy = vh / 2 - (rect.top + rect.height / 2);
  const cover = Math.max(vw / rect.width, vh / rect.height) * 1.1;

  const zoom = clone.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(${cover})`, opacity: 1, offset: 0.75 },
      { transform: `translate(${dx}px, ${dy}px) scale(${cover})`, opacity: 0 },
    ],
    { duration: ZOOM_MS, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" },
  );
  backdrop.animate(
    [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }],
    { duration: ZOOM_MS, easing: "ease-out", fill: "forwards" },
  );

  // Keep the backdrop up until the URL has changed to the profile (the new page has rendered), then fade out.
  const target = new URL(href, window.location.href).pathname;
  const started = performance.now();
  const cleanUp = () => {
    clone.remove();
    const fade = backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, fill: "forwards" });
    fade.onfinish = () => backdrop.remove();
  };
  zoom.finished.then(() => {
    const check = () => {
      if (window.location.pathname === target || performance.now() - started > MAX_WAIT_MS) {
        // One extra frame so the new page has painted before we reveal it.
        requestAnimationFrame(cleanUp);
      } else {
        requestAnimationFrame(check);
      }
    };
    check();
  });
}
