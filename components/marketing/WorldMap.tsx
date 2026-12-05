import dots from "@/lib/worlddots.json";

export const project = ([lon, lat]: [number, number]) => [((lon + 180) / 360) * 1000, ((78 - lat) / 134) * 430] as const;
const HOME = project([88.36, 22.57]);

export default function WorldMap({ target, status }: { target: [number, number] | null; status: "idle" | "scanning" | "on" | "off" }) {
  const t = target ? project(target) : null;
  return (
    <svg className={`worldmap ${status}`} viewBox="0 0 1000 430" role="img" aria-label="World map showing the Awaaz pilot in Kolkata">
      <g className="land">{(dots as [number, number][]).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.3" style={{ animationDelay: `${((x * 3 + y) % 60) / 10}s` }} />)}</g>
      {status === "scanning" && <rect className="scan" x="0" y="0" width="70" height="430" />}
      {t && status !== "scanning" && (Math.abs(t[0] - HOME[0]) > 3 || Math.abs(t[1] - HOME[1]) > 3) && <path className="arc" d={`M${HOME[0]},${HOME[1]} Q${(HOME[0] + t[0]) / 2},${Math.min(HOME[1], t[1]) - 90} ${t[0]},${t[1]}`} />}
      <g className="pin home" transform={`translate(${HOME[0]} ${HOME[1]})`}><circle className="wave1" r="6" /><circle className="wave1 w2" r="6" /><circle className="core" r="5" /></g>
      {t && status !== "scanning" && <g className={`pin target ${status}`} transform={`translate(${t[0]} ${t[1]})`}><circle className="wave1" r="7" /><circle className="core" r="6" /></g>}
    </svg>
  );
}
