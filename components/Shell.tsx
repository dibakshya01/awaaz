"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { LANGS, t, type UiLang } from "@/lib/i18n";
import ThemeToggle from "./ThemeToggle";

export interface User { role: "citizen" | "officer"; name: string; org: string; demo?: boolean }
const Ctx = createContext<{ lang: UiLang; setLang: (l: UiLang) => void }>({ lang: "en", setLang: () => {} });
const Auth = createContext<{ user: User | null; ready: boolean; setUser: (u: User | null) => void; logout: () => Promise<void> }>({ user: null, ready: false, setUser: () => {}, logout: async () => {} });
export const useLang = () => useContext(Ctx);
export const useAuth = () => useContext(Auth);

const ICON: Record<string, string> = {
  "/": "M12 3 3 10.5V21h6v-6h6v6h6V10.5Z",
  "/report": "M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11Z",
  "/talk": "M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .6 3.6 1 1 0 0 1-.3 1Z",
  "/pulse": "M3 13h4l2-6 4 12 2.5-6H21v-2h-6.9L13 14.1 9 2.9 5.6 11H3Z",
  "/campaigns": "M4 9v6h4l6 5V4L8 9Zm13-1v8a4.5 4.5 0 0 0 0-8Z",
  "/control": "M4 4h7v9H4Zm9 0h7v5h-7ZM4 15h7v5H4Zm9-4h7v9h-7Z",
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const [lang, set] = useState<UiLang>("en");
  const [user, setUser] = useState<User | null>(null), [ready, setReady] = useState(false);
  const path = usePathname(), router = useRouter();
  const marketing = path === "/" || path === "/login" || path === "/brochure" || path.startsWith("/areas");
  useEffect(() => { const s = localStorage.getItem("awaaz_lang") as UiLang | null; if (s) set(s); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { fetch("/api/auth").then((r) => r.json()).then((r) => setUser(r.user)).catch(() => {}).finally(() => setReady(true)); }, []);
  useEffect(() => { if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
  const setLang = (l: UiLang) => { localStorage.setItem("awaaz_lang", l); set(l); };
  const logout = async () => {
    await fetch("/api/auth", { method: "DELETE" }).catch(() => {});
    // A shared device must not keep showing the signed-out person's reports.
    if (user?.role === "citizen" && !user.demo) localStorage.removeItem("awaaz_cid");
    setUser(null); router.push("/");
  };
  const app: [string, string, string][] = [["/report", t("report", lang), "Report"], ["/talk", t("talk", lang), "Talk"], ["/pulse", t("pulse", lang), "Pulse"], ["/campaigns", t("campaigns", lang), "Asks"], ["/control", "Control Room", "Control"]];
  const tabs = app.filter(([h]) => h !== "/control" || user?.role === "officer");
  return (
    <Ctx.Provider value={{ lang, setLang }}><Auth.Provider value={{ user, ready, setUser, logout }}>
      <a className="skip" href="#main">Skip to content</a>
      <header className={`top ${marketing ? "mk" : ""}`}>
        <Link href="/" className="brand"><span className="wave"><i /><i /><i /><i /><i /></span>Awaaz</Link>
        <nav>{marketing ? <><Link href="/report">{t("report", lang)}</Link><a href="/#coverage">Coverage</a><a href="/#pricing">Plans</a><Link href="/brochure">Brochure</Link></> : tabs.map(([h, n]) => <Link key={h} href={h} className={path === h ? "on" : ""}>{n}</Link>)}</nav>
        <div className="actions">
          <ThemeToggle />
          <select value={lang} onChange={(e) => setLang(e.target.value as UiLang)} aria-label="Language">{LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
          {user ? <><Link className="chip who-chip" href={user.role === "officer" ? "/control" : "/pulse"} title={user.org || user.name}>{user.role === "officer" ? "Control" : "Me"}<span>· {user.name}</span></Link><button className="chip" onClick={logout}>Log out</button></> : ready && <Link className="btn primary sm" href="/login">Log in</Link>}
        </div>
      </header>
      <main id="main" className={marketing ? "mk" : ""}>{children}</main>
      <footer>Team Zero Trust on the rocks · Pilot prototype with sample wards · Built on Google Gemini and Google Cloud</footer>
      {!marketing && <nav className="tabbar" aria-label="App">{[["/", "Home", "Home"] as [string, string, string], ...tabs].map(([h, , short]) => <Link key={h} href={h} className={path === h ? "on" : ""}><svg viewBox="0 0 24 24"><path d={ICON[h]} /></svg><span>{short}</span></Link>)}</nav>}
    </Auth.Provider></Ctx.Provider>
  );
}
