"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type VT = Document & { startViewTransition?: (f: () => Promise<void>) => unknown };
const SKIP = /\.(pdf|jpe?g|png|webp|svg|wav|mp3|mp4|ico|txt)$/i;

/**
 * Moves between pages with one smooth crossfade instead of a hard cut, shows a thin progress line while the next
 * page is on its way, and warms up the main pages once the browser is idle. Falls back to the normal jump
 * where the browser has no view transitions or the person asked for less motion.
 */
export default function SmoothNav() {
  const router = useRouter(), path = usePathname(), done = useRef<(() => void) | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { done.current?.(); done.current = null; setBusy(false); }, [path]);
  useEffect(() => {
    const doc = document as VT;
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || SKIP.test(u.pathname) || /^\/(api|judge|ws)\b/.test(u.pathname)) return;
      if (u.pathname === location.pathname && u.search === location.search) return; // the same page, or a jump inside it
      const href = u.pathname + u.search + u.hash;
      setBusy(true);
      if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return; // Next.js takes it from here
      e.preventDefault(); e.stopPropagation();
      doc.startViewTransition(() => new Promise<void>((res) => { done.current = res; router.push(href); setTimeout(res, 900); }));
    };
    document.addEventListener("click", click, true);
    const idle = (window as unknown as { requestIdleCallback?: (f: () => void) => number }).requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1500));
    idle(() => ["/citizen", "/report", "/talk", "/pulse", "/campaigns", "/control", "/login"].forEach((r) => router.prefetch(r)));
    return () => document.removeEventListener("click", click, true);
  }, [router]);
  return <div className={`navline${busy ? " on" : ""}`} aria-hidden="true" />;
}
