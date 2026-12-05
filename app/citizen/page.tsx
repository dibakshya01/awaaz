"use client";
import Link from "next/link";
import { CITIZEN, Icon, useMorph } from "@/components/CitizenNav";
import { useLang } from "@/components/Shell";
import { t } from "@/lib/i18n";

const HEAD = { en: ["What would you like to do?", "No login needed. Pick one."], hi: ["आप क्या करना चाहेंगे?", "लॉगिन की ज़रूरत नहीं। एक चुनिए।"], bn: ["আপনি কী করতে চান?", "লগইন লাগবে না। একটি বেছে নিন।"] };

/** The resident's front door: four large choices that become the tabs. */
export default function Citizen() {
  const { lang } = useLang(), morph = useMorph();
  return (<div className="hub">
    <h2>{HEAD[lang][0]}</h2><p className="muted">{HEAD[lang][1]}</p>
    <div className="tiles">{CITIZEN.map((c, i) => <a key={c.href} href={c.href} onClick={(e) => morph(c.href, e)} className="card htile" style={{ viewTransitionName: `tab-${c.short}`, ["--i" as string]: i }}>
      <span className="hicon"><Icon d={c.icon} /></span><b>{t(c.key, lang)}</b><p>{c.say}</p><em>{c.eg}</em></a>)}</div>
    <p className="muted small">Working for a municipality? <Link href="/login?as=officer">Go to the city side</Link>.</p>
  </div>);
}
