"use client";
import Logo from "@/components/Logo";
import PoweredBy from "@/components/PoweredBy";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { LANGS, t, type UiLang } from "@/lib/i18n";
import CitizenTabs, { CITIZEN } from "./CitizenNav";
import FloatingGuide from "./FloatingGuide";
import SmoothNav from "./SmoothNav";
import ThemeToggle from "./ThemeToggle";

export interface User { role: "citizen" | "officer"; name: string; org: string; demo?: boolean }
const Ctx = createContext<{ lang: UiLang; setLang: (l: UiLang) => void }>({ lang: "en", setLang: () => {} });
const Auth = createContext<{ user: User | null; ready: boolean; setUser: (u: User | null) => void; logout: () => Promise<void> }>({ user: null, ready: false, setUser: () => {}, logout: async () => {} });
export const useLang = () => useContext(Ctx);
export const useAuth = () => useContext(Auth);

/** The city's own sections. Residents never see these, and the city never sees theirs in the same navigation. */
export const CITY = [
  { tab: "queue", name: "Queue", short: "Queue", icon: "M4 4h7v9H4Zm9 0h7v5h-7ZM4 15h7v5H4Zm9-4h7v9h-7Z" },
  { tab: "overview", name: "Overview", short: "Overview", icon: "M4 20V10M10 20V4M16 20v-7M21 20H3" },
  { tab: "knowledge", name: "Knowledge base", short: "Records", icon: "M4 5c3-1.500 6-1.500 8 .500 2-2 5-2 8-.500v14c-3-1.500-6-1.500-8 .500-2-2-5-2-8-.500Z" },
  { tab: "campaigns", name: "Voice campaigns", short: "Campaigns", icon: "M4 9v6h4l6 5V4L8 9Zm13-1v8a4.5 4.5 0 0 0 0-8Z" },
  { tab: "voice", name: "Voice command", short: "Voice", icon: "M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11Z" },
  { tab: "metrics", name: "Metrics", short: "Metrics", icon: "M4 20V4h2v14h14v2Zm4-4v-6h3v6Zm5 0V7h3v9Z" },
];
const Tab = createContext<{ tab: string; setTab: (t: string) => void }>({ tab: "queue", setTab: () => {} });
export const useCityTab = () => useContext(Tab);
const HOME_ICON = "M12 3 3 10.5V21h6v-6h6v6h6V10.5Z";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [lang, set] = useState<UiLang>("en");
  const [user, setUser] = useState<User | null>(null), [ready, setReady] = useState(false);
  const path = usePathname(), router = useRouter();
  const marketing = path === "/" || path === "/login" || path === "/brochure" || path.startsWith("/areas");
  const city = path.startsWith("/control"), officer = user?.role === "officer";
  const side = city ? "city" : marketing ? "" : "citizens";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { const f = () => setScrolled((v) => (v ? window.scrollY > 30 : window.scrollY > 90)); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, [path]);
  const [tab, setCityTab] = useState("queue");
  useEffect(() => { const q = new URLSearchParams(location.search).get("tab"); if (city && CITY.some((c) => c.tab === q)) setCityTab(q!); }, [city]);
  const setTab = (x: string) => { setCityTab(x); window.history.replaceState(null, "", `/control?tab=${x}`); window.scrollTo({ top: 0 }); };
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
  return (
    <Ctx.Provider value={{ lang, setLang }}><Auth.Provider value={{ user, ready, setUser, logout }}>
      <a className="skip" href="#main">Skip to content</a>
      <header className={`top ${marketing ? "mk" : city ? "city" : "res"} ${scrolled ? "scrolled" : ""}`}>
        <div className={`sides ${side || "none"}`} role="group" aria-label="Choose a side">
          {([["citizens", "/citizen", "Citizens"], ["city", "/control", "City"]] as const).map(([key, href, name]) => <Link key={key} href={href} className={`sidebrand ${side === key ? "on" : ""}`} aria-current={side === key ? "true" : undefined}>
            <span className="wave mk"><Logo size={30} /></span><span className="bname">Awaaz<small>{name}</small></span></Link>)}
        </div>
        <nav>{marketing ? <><Link href="/">Home</Link><a href="/#coverage">Coverage</a><a href="/#pricing">Plans</a><Link href="/brochure">Brochure</Link></>
          : null}</nav>
        <div className="actions">
          <ThemeToggle />
          {!city && <select value={lang} onChange={(e) => setLang(e.target.value as UiLang)} aria-label="Language">{LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>}
          {user ? <>{!marketing && officer && city && <Link className="chip switch" href="/citizen">View as resident</Link>}
              {(marketing || !officer) && <Link className="chip who-chip" href={officer ? "/control" : "/pulse"} title={user.org || user.name}>{officer ? "Control Room" : "Me"}<span>· {user.name}</span></Link>}
              <button type="button" className="chip logout" onClick={logout} aria-label="Log out"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" /></svg><span>Log out</span></button></> : ready && <Link className="btn primary sm" href="/login">Log in</Link>}
        </div>
      </header>
      {!marketing && !city && path !== "/citizen" && <CitizenTabs lang={lang} />}
      {city && officer && <nav className="ctabs cityt" aria-label="City sections">{CITY.map((c) => <button key={c.tab} data-tab={c.name} className={tab === c.tab ? "on" : ""} aria-current={tab === c.tab ? "page" : undefined} onClick={() => setTab(c.tab)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={c.icon} /></svg><span>{c.name}</span></button>)}</nav>}
      <main id="main" className={marketing ? "mk" : ""}><Tab.Provider value={{ tab, setTab }}>{children}</Tab.Provider></main>
      <footer><nav aria-label="About"><Link href="/">About Awaaz</Link><Link href="/#how">How it works</Link><Link href="/#coverage">Coverage</Link><Link href="/#pricing">Plans</Link><Link href="/brochure">Brochure</Link></nav><p className="fbrand"><Logo size={26} /><b>Awaaz</b><PoweredBy /></p><p>Team Zero Trust on the rocks · Pilot prototype with sample wards · Built on Google Cloud</p></footer>
      {!marketing && !city && <nav className="tabbar" aria-label="Resident sections">{[{ href: "/citizen", short: "Home", icon: HOME_ICON }, ...CITIZEN].map((c) => <Link key={c.href} href={c.href} className={path === c.href ? "on" : ""}><svg viewBox="0 0 24 24"><path d={c.icon} /></svg><span>{c.short}</span></Link>)}</nav>}
      {city && officer && <nav className="tabbar" aria-label="City sections">{CITY.map((c) => <button key={c.tab} data-tab={c.name} className={tab === c.tab ? "on" : ""} onClick={() => setTab(c.tab)}><svg viewBox="0 0 24 24"><path d={c.icon} /></svg><span>{c.short}</span></button>)}</nav>}
      <SmoothNav />
      <FloatingGuide where={`${path}${city ? `?tab=${tab}` : ""}`} />
    </Auth.Provider></Ctx.Provider>
  );
}
