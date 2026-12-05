"use client";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { t, type UiLang } from "@/lib/i18n";

export const CITIZEN = [
  { href: "/report", key: "report" as const, short: "Report", icon: "M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11Z", say: "Speak it, snap it, send it.", eg: "“The lane floods every evening.”" },
  { href: "/talk", key: "talk" as const, short: "Talk", icon: "M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .6 3.6 1 1 0 0 1-.3 1Z", say: "Ask anything, out loud.", eg: "“How do I get a birth certificate?”" },
  { href: "/pulse", key: "pulse" as const, short: "Pulse", icon: "M3 13h4l2-6 4 12 2.5-6H21v-2h-6.9L13 14.1 9 2.9 5.6 11H3Z", say: "See your ward. Track your reports.", eg: "“Me too, that drain is mine as well.”" },
  { href: "/campaigns", key: "campaigns" as const, short: "Asks", icon: "M4 9v6h4l6 5V4L8 9Zm13-1v8a4.5 4.5 0 0 0 0-8Z", say: "Your city has a question for you.", eg: "“Move the market, keep the vendors.”" },
];
export const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

/** Moves between pages with the chosen tile morphing into its tab, where the browser can. */
export function useMorph() {
  const router = useRouter(), path = usePathname(), done = useRef<(() => void) | null>(null);
  useEffect(() => { done.current?.(); done.current = null; }, [path]);
  return useCallback((href: string, e: React.MouseEvent) => {
    const doc = document as Document & { startViewTransition?: (f: () => Promise<void>) => unknown };
    if (!doc.startViewTransition || e.metaKey || e.ctrlKey || e.shiftKey || href === path) return;
    e.preventDefault();
    doc.startViewTransition(() => new Promise<void>((res) => { done.current = res; router.push(href); setTimeout(res, 700); }));
  }, [router, path]);
}

export default function CitizenTabs({ lang }: { lang: UiLang }) {
  const path = usePathname(), morph = useMorph();
  return (<nav className="ctabs" aria-label="Resident sections">{CITIZEN.map((c) => <a key={c.href} href={c.href} onClick={(e) => morph(c.href, e)} className={path === c.href ? "on" : ""} aria-current={path === c.href ? "page" : undefined} style={{ viewTransitionName: `tab-${c.short}` }}><Icon d={c.icon} /><span>{t(c.key, lang)}</span></a>)}</nav>);
}
