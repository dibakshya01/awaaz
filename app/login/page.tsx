"use client";
import Link from "next/link";
import Logo from "@/components/Logo";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/Shell";
import { CitizenIcon, CityIcon } from "@/components/Icons";
import { api } from "@/lib/client";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Role = "citizen" | "officer";
const HOME: Record<Role, string> = { citizen: "/citizen", officer: "/control" };

function Login() {
  const router = useRouter(), params = useSearchParams();
  const { setUser } = useAuth();
  const asked = params.get("as");
  // The side being signed in to lives in the address, so the browser's Back button returns to the chooser.
  const role: Role | null = asked === "officer" || asked === "citizen" ? asked : null;
  const setRole = (r: Role | null) => router.push(r ? `/login?as=${r}` : "/login");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [f, setF] = useState({ name: "", org: "", email: "", password: "", activation: "" });
  const [info, setInfo] = useState<{ demoOfficer: boolean; googleClientId: string | null; user: any; pass?: boolean; gated?: boolean }>({ demoOfficer: false, googleClientId: null, user: null });
  const [code, setCode] = useState("");
  const unlock = async (e: React.FormEvent) => { e.preventDefault(); setErr(""); try { await api("/api/pass", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) }); setInfo(await api<any>("/api/auth")); setCode(""); } catch (x) { setErr((x as Error).message); } };
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const gbtn = useRef<HTMLDivElement>(null);
  useEffect(() => { api<any>("/api/auth").then(setInfo).catch(() => {}); if (new URLSearchParams(location.search).get("code") === "invalid") setErr("That access link did not work. Enter the reviewer access code on the sign-in screen."); }, []);

  const go = useCallback(async (body: object, r: Role) => {
    setBusy(true); setErr("");
    try { const res = await api<any>("/api/auth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role: r, ...body }) }); setUser(res.user); router.push(HOME[r]); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  }, [router, setUser]);

  useEffect(() => {
    if (!info.googleClientId || !role) return;
    const draw = () => {
      const g = (window as any).google?.accounts?.id; if (!g || !gbtn.current) return;
      g.initialize({ client_id: info.googleClientId, callback: (r: any) => go({ action: "google", credential: r.credential }, role) });
      gbtn.current.innerHTML = ""; g.renderButton(gbtn.current, { theme: "outline", size: "large", shape: "pill", width: Math.min(360, gbtn.current.clientWidth || 320) });
    };
    if ((window as any).google?.accounts) return draw();
    const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = draw; document.head.appendChild(s);
  }, [info.googleClientId, role, go]);

  const input = (k: keyof typeof f, label: string, extra: React.InputHTMLAttributes<HTMLInputElement>) => <label className="field">{label}<input required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...extra} /></label>;

  if (!role) return (<div className="auth">
    <div className="authmark"><Logo size={68} live /></div><h1 className="auth-title">Welcome to Awaaz</h1><p className="muted center-text">Who is signing in?</p>
    <div className="chooser">
      <button className="whocard big" onClick={() => setRole("citizen")}><CitizenIcon /><b>I’m a citizen</b><small>Report, follow your tickets, support neighbours</small></button>
      <button className="whocard big" onClick={() => setRole("officer")}><CityIcon /><b>I’m a municipal organisation</b><small>Control Room, campaigns, voice command</small></button>
    </div>
    <p className="center-text"><Link href="/report">Skip: report a problem without logging in →</Link></p>
  </div>);

  return (<div className="auth">
    <button type="button" className="backlink" onClick={() => { setRole(null); setErr(""); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>Back</button>
    <h1 className="auth-title">Log in to Awaaz</h1>
    <div className="seg2" role="group" aria-label="Who is signing in">{(["citizen", "officer"] as const).map((r) => <button key={r} type="button" className={role === r ? "on" : ""} aria-pressed={role === r} onClick={() => { if (role !== r) { router.replace(`/login?as=${r}`); setErr(""); } }}>{r === "citizen" ? <CitizenIcon /> : <CityIcon />}{r === "citizen" ? "Citizen" : "Municipal organisation"}</button>)}</div>
    <div className="card form">
      <div className="tabs"><button className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setErr(""); }}>Log in</button><button className={mode === "register" ? "on" : ""} onClick={() => { setMode("register"); setErr(""); }}>Create account</button></div>
      <form onSubmit={(e) => { e.preventDefault(); go({ action: mode, ...f }, role); }}>
        {mode === "register" && input("name", "Your name", { maxLength: 60, autoComplete: "name" })}
        {mode === "register" && role === "officer" && input("org", "Municipal organisation", { maxLength: 90, autoComplete: "organization" })}
        {input("email", "Email", { type: "email", maxLength: 120, autoComplete: "email" })}
        {input("password", "Password", { type: "password", minLength: mode === "register" ? 8 : 1, maxLength: 128, autoComplete: mode === "register" ? "new-password" : "current-password" })}
        {mode === "register" && role === "officer" && input("activation", "Activation code (from your demo)", { type: "password", maxLength: 80, autoComplete: "off" })}
        <button className="btn primary wide" disabled={busy}>{busy ? "…" : mode === "login" ? "Log in" : "Create account"}</button>
      </form>
      {info.googleClientId && <><p className="or"><span>Or</span></p><div ref={gbtn} className="gbtn" /></>}
      {err && <p className="err" role="alert">{err}</p>}
      <p className="or"><span>Just looking?</span></p>
      {role === "citizen" ? <button className="btn wide" disabled={busy} onClick={() => go({ action: "demo" }, "citizen")}>Continue as demo citizen</button>
        : info.demoOfficer ? <button className="btn wide" disabled={busy} onClick={() => go({ action: "demo" }, "officer")}>Enter as demo officer (for judges)</button> : <p className="muted small">The demo Control Room opens with the reviewer access link or code. Municipalities can ask for a demo from the home page.</p>}
      {info.gated && (info.pass ? <p className="muted small center-text">✓ Reviewer access is on.</p> : <form className="row" onSubmit={unlock}><input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Reviewer access code" aria-label="Reviewer access code" autoComplete="off" maxLength={40} /><button className="btn" disabled={!code.trim()}>Unlock</button></form>)}
    </div>
  </div>);
}
export default function Page() { return <Suspense><Login /></Suspense>; }
