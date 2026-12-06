import { useId } from "react";

/**
 * The Awaaz mark: a voice drawn as seven bars whose outline is a four-point spark, the voice and the model that
 * hears it in one shape. Colours follow the Gemini family (yellow left, red top, green bottom, blue heart).
 * The spark beside "Powered by Google Gemini" is drawn here in that family; it is not Google's artwork file.
 */
const SPARK = "M12 1.2c.5 0 .9.3 1 .8 1.2 4.9 4.1 7.800 9 9 .5.1.8.5.8 1s-.3.9-.8 1c-4.900 1.200-7.800 4.100-9 9-.1.5-.5.8-1 .8s-.9-.3-1-.8c-1.200-4.900-4.100-7.800-9-9-.5-.1-.8-.5-.8-1s.3-.9.8-1c4.900-1.200 7.800-4.100 9-9 .1-.5.5-.8 1-.8Z";
const BARS = [8, 15, 26, 42, 26, 15, 8];

function Field({ id, box: [x, y, w, h] }: { id: string; box: [number, number, number, number] }) {
  const grad = (k: string, cx: number, cy: number, r: number, c: string) => <radialGradient id={`${id}${k}`} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={r}><stop offset="0" stopColor={c} /><stop offset=".42" stopColor={c} stopOpacity=".9" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>;
  return (<>
    <defs>{grad("y", x, y + h / 2, w * 0.56, "#FFC81A")}{grad("r", x + w / 2, y, h * 0.56, "#F23B30")}{grad("g", x + w / 2, y + h, h * 0.52, "#1DBE55")}</defs>
    <rect x={x} y={y} width={w} height={h} fill="#2B7BFF" />
    {["y", "r", "g"].map((k) => <rect key={k} x={x} y={y} width={w} height={h} fill={`url(#${id}${k})`} />)}
  </>);
}

export function Spark({ className = "" }: { className?: string }) {
  const id = useId();
  return (<svg className={`gspark ${className}`} viewBox="0 0 24 24" aria-hidden="true">
    <clipPath id={`${id}c`}><path d={SPARK} /></clipPath>
    <g clipPath={`url(#${id}c)`}><Field id={id} box={[0, 0, 24, 24]} /></g>
  </svg>);
}

export default function Logo({ size = 32, live }: { size?: number; live?: boolean }) {
  const id = useId();
  return (<svg className={`amark${live ? " live" : ""}`} width={size} height={size * 1.0625} viewBox="0 0 64 68" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#eef0fb" /><stop offset="1" stopColor="#d6dcfa" /></linearGradient>
      <radialGradient id={`${id}h`} cx=".28" cy=".2" r=".6"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".2" /></linearGradient>
      <linearGradient id={`${id}e`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9c3f2" /><stop offset="1" stopColor="#8794dd" /></linearGradient>
      <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#aab5ee" /></linearGradient>
      <clipPath id={`${id}b`}>{BARS.map((h, i) => <rect key={i} className="ab" x={9.6 + i * 6.8} y={32 - h / 2} width="4" height={h} rx="2" />)}</clipPath>
    </defs>
    <rect x="1.500" y="5.500" width="61" height="61" rx="17" fill={`url(#${id}e)`} />
    <rect x="1.500" y="1.500" width="61" height="61" rx="17" fill={`url(#${id}t)`} stroke={`url(#${id}k)`} strokeWidth="1.2" />
    <rect x="1.500" y="1.500" width="61" height="61" rx="17" fill={`url(#${id}h)`} />
    <g transform="translate(1 2.2)" clipPath={`url(#${id}b)`}><rect x="6" y="9" width="52" height="46" fill="#1b2a8a" opacity=".3" /></g>
    <g clipPath={`url(#${id}b)`}><Field id={id} box={[6, 9, 52, 46]} /><rect x="6" y="9" width="52" height="46" fill={`url(#${id}s)`} /></g>
  </svg>);
}

/** Name, mark and the model behind it, as one piece. */
export function Lockup({ size = 92 }: { size?: number }) {
  return (<div className="lockup">
    <Logo size={size} live />
    <div><b>Awaaz</b><span className="pgem"><Spark /><span>Powered by <b>Google Gemini</b></span></span></div>
  </div>);
}
