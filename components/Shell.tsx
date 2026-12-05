"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { LANGS, t, type UiLang } from "@/lib/i18n";

const Ctx = createContext<{ lang: UiLang; setLang: (l: UiLang) => void }>({ lang: "en", setLang: () => {} });
export const useLang = () => useContext(Ctx);

export default function Shell({ children }: { children: React.ReactNode }) {
  const [lang, set] = useState<UiLang>("en");
  const path = usePathname();
  useEffect(() => { const s = localStorage.getItem("awaaz_lang") as UiLang | null; if (s) set(s); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = (l: UiLang) => { localStorage.setItem("awaaz_lang", l); set(l); };
  const nav = [["/report", t("report", lang)], ["/talk", t("talk", lang)], ["/pulse", t("pulse", lang)], ["/campaigns", t("campaigns", lang)], ["/control", "Control Room"]];
  return (
    <Ctx.Provider value={{ lang, setLang }}>
      <div className="aurora" aria-hidden><i /><i /><i /></div>
      <header className="top">
        <Link href="/" className="brand"><span className="wave"><i /><i /><i /><i /><i /></span>Awaaz</Link>
        <nav>{nav.map(([h, n]) => <Link key={h} href={h} className={path === h ? "on" : ""}>{n}</Link>)}</nav>
        <select value={lang} onChange={(e) => setLang(e.target.value as UiLang)} aria-label="Language">{LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
      </header>
      <main>{children}</main>
      <footer>Team Zero Trust on the rocks · Pilot prototype with sample wards · Built on Google Gemini and Google Cloud</footer>
    </Ctx.Provider>
  );
}
