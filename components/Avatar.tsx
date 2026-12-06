/** Faces, so the voices feel like someone. The persona portraits are AI-generated images and the ticket faces are drawn: none of these is a real person. */
import { PERSONAS, type PersonaKey } from "@/lib/personas";

const SKIN = ["#f3c9a4", "#e0a77a", "#c4885c", "#9a6240"], HAIR = ["#1f1a1a", "#3b2a22", "#5a4636", "#8b8f99"], SHIRT = ["#2450e6", "#0f7a52", "#a96f0c", "#8a3ffc", "#c4561f", "#23808f"];
const seed = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

function Face({ n, shirt, bg, prop, talking }: { n: number; shirt: string; bg: string; prop?: string; talking?: boolean }) {
  const skin = SKIN[n % 4], hair = HAIR[(n >> 3) % 4], style = (n >> 5) % 4, glasses = prop === "book" || ((n >> 8) % 5 === 0 && !prop);
  return (<svg viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="32" fill={bg} />
    {style === 1 && <path d="M16 30c0-14 8-20 16-20s16 6 16 20v16H16Z" fill={hair} />}
    <path d="M12 64c2-13 10-18 20-18s18 5 20 18Z" fill={shirt} />
    <rect x="27.5" y="38" width="9" height="11" rx="4" fill={skin} />
    <ellipse cx="32" cy="29" rx="12.5" ry="14" fill={skin} />
    {style === 0 && <path d="M19.5 28c-1-12 6-16 12.5-16s13.5 4 12.5 16c-3-1-5-4-6-8-4 5-11 7-19 8Z" fill={hair} />}
    {style === 1 && <path d="M19.5 28c0-11 6-15 12.5-15s12.5 4 12.5 15c-6-2-9-5-11-9-3 5-8 8-14 9Z" fill={hair} />}
    {style === 2 && <><circle cx="32" cy="12" r="6" fill={hair} /><path d="M19.5 27c-1-10 6-13 12.5-13s13.5 3 12.5 13c-3-5-7-7-12.5-7s-9.5 2-12.5 7Z" fill={hair} /></>}
    {style === 3 && <><path d="M19.5 25c0-9 6-12 12.5-12s12.5 3 12.5 12c-4-4-8-5-12.5-5s-8.5 1-12.5 5Z" fill={hair} /><path d="M22 34c2 8 6 10 10 10s8-2 10-10c-3 3-6 3-10 3s-7 0-10-3Z" fill={hair} opacity=".85" /></>}
    <circle cx="27" cy="29" r="1.7" fill="#1b1b22" /><circle cx="37" cy="29" r="1.7" fill="#1b1b22" />
    {glasses && <g fill="none" stroke="#1b1b22" strokeWidth="1.2"><circle cx="27" cy="29" r="4.2" /><circle cx="37" cy="29" r="4.2" /><path d="M31.2 29h1.6" /></g>}
    {talking ? <ellipse className="mouth" cx="32" cy="36.5" rx="3.4" ry="2.6" fill="#7c2d2d" /> : <path d="M28 35.5q4 3.4 8 0" fill="none" stroke="#7c2d2d" strokeWidth="1.6" strokeLinecap="round" />}
    {prop === "headset" && <g fill="none" stroke="#14161c" strokeWidth="2.4" strokeLinecap="round"><path d="M18.5 30c0-24 27-24 27 0" /><path d="M18.5 28v7M45.5 28v7" strokeWidth="4.5" /><path d="M45.5 36c0 5-5 6-9 6" strokeWidth="1.8" /></g>}
    {prop && prop !== "headset" && <g transform="translate(41 41)"><circle cx="9" cy="9" r="11" fill="#fff" />
      <g fill="none" stroke={shirt} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        {prop === "bubble" && <path d="M3.5 5h11v7H9l-3.5 3v-3h-2Z" />}{prop === "pin" && <><path d="M9 15s-5-5-5-8.5a5 5 0 0 1 10 0C14 10 9 15 9 15Z" /><circle cx="9" cy="6.5" r="1.5" /></>}
        {prop === "horn" && <path d="M3.5 7v4h2.5l7 3.5V3.5L6 7Z" />}{prop === "book" && <path d="M3.5 4.5c2-1 4-1 5.5.5 1.5-1.500 3.500-1.500 5.500-.5v9c-2-1-4-1-5.500.5-1.500-1.500-3.500-1.500-5.500-.5ZM9 5v9" />}
        {prop === "chart" && <path d="M4 4v10h10M7 11V9M10 11V6M13 11V8" />}{prop === "star" && <path d="m9 3.500 1.700 3.600 3.800.5-2.800 2.600.7 3.800L9 12.100 5.600 14l.7-3.800L3.500 7.600l3.800-.5Z" />}
      </g></g>}
  </svg>);
}

export function Persona({ who, size = 56, talking }: { who: PersonaKey; size?: number; talking?: boolean }) {
  const p = PERSONAS[who];
  // eslint-disable-next-line @next/next/no-img-element
  return <span className={`avatar photo ${talking ? "talking" : ""}`} style={{ width: size, height: size, ["--pa" as string]: p.accent }} role="img" aria-label={`${p.name} (AI-generated portrait)`}><img src={`/personas/${who}.jpg`} alt="" width={size} height={size} loading="lazy" /></span>;
}
/** A person behind a ticket: a stand-in face derived from the ticket id, never from the person. */
export function Citizen({ id, size = 34 }: { id: string; size?: number }) {
  const n = seed(id);
  return <span className="avatar" style={{ width: size, height: size }} aria-hidden="true"><Face n={n} shirt={SHIRT[n % SHIRT.length]} bg={`${SHIRT[(n >> 4) % SHIRT.length]}22`} /></span>;
}

/** The face of the floating guide: a drawn character with a headset, not a real person. */
export function GuideFace({ talking }: { talking?: boolean }) {
  return <Face n={seed("awaaz-guide")} shirt="#2450e6" bg="#e8edff" prop="headset" talking={talking} />;
}
