/** One line-icon set for the whole app: 24px grid, 1.8 stroke, round joins. Used in place of emoji so icons look the same on every phone. */
const P = {
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></>,
  phone: <path d="M6 4h3.5L11 8 9 9.5a11 11 0 0 0 5.5 5.5L16 13l4 1.5V18a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2Z" />,
  pulse: <path d="M3 12h4l2.5-6 4 12 2.5-6h5" />,
  megaphone: <path d="M4 10v4h3l8 4.5v-13L7 10H4ZM18 9.5a3.5 3.5 0 0 1 0 5" />,
  building: <path d="M3 21h18M5 21V10m4.7 11V10m4.6 11V10M19 21V10M3 10l9-6 9 6Z" />,
  spark: <path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8-1.8 5.2-1.8-5.2L5 10.500l5.2-1.800L12 3.500ZM18.5 15.500l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.800Z" />,
  route: <><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="7" r="2.5" /><path d="M8.5 17H14a3 3 0 0 0 3-3V9.5" /></>,
  wrench: <path d="M14.5 6.500a4 4 0 0 0-5 5L4 17l3 3 5.5-5.500a4 4 0 0 0 5-5L15 12l-3-3 2.5-2.500Z" />,
  shield: <path d="M12 3.500l7 2.500v5.500c0 4.2-2.8 7.3-7 9-4.2-1.7-7-4.8-7-9V6l7-2.500ZM9 12l2.2 2.2 4-4.2" />,
  bell: <path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.5 2h-15l1.5-2ZM10 20.500a2 2 0 0 0 4 0" />,
  drop: <path d="M12 3c3.5 4.2 6 7.3 6 10.500a6 6 0 0 1-12 0C6 10.3 8.5 7.2 12 3Z" />,
  pothole: <><ellipse cx="12" cy="15.5" rx="8" ry="3.5" /><path d="M8 8.500l1.5 2.500M12 7v3.500M16 8.500L14.5 11" /></>,
  bulb: <path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.800c.6.5.9 1.1.9 1.700h5.400c0-.6.3-1.2.9-1.700A6 6 0 0 0 12 3Z" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  alert: <path d="M12 4 2.8 19.500h18.400L12 4ZM12 10v4.500M12 17.200v.3" />,
  tap: <path d="M4 8h9a4 4 0 0 1 4 4v1.500h-3M9 8V5M6.5 5h5M15.5 16.500c.9 1.1 1.5 1.9 1.5 2.700a1.5 1.5 0 0 1-3 0c0-.8.6-1.6 1.5-2.700Z" />,
  volume: <path d="M4 9.500v5h3.500L12 18V6L7.5 9.500H4ZM15.5 9a4 4 0 0 1 0 6M18 6.500a7.5 7.5 0 0 1 0 11" />,
  mute: <path d="M4 9.500v5h3.500L12 18V6L7.5 9.500H4ZM16 9.500l5 5M21 9.500l-5 5" />,
  pin: <><path d="M12 21c4.5-4.6 7-8 7-11a7 7 0 0 0-14 0c0 3 2.5 6.4 7 11Z" /><circle cx="12" cy="10" r="2.5" /></>,
  camera: <><path d="M4 8h3.200l1.6-2.500h6.400L16.8 8H20v11H4V8Z" /><circle cx="12" cy="13.2" r="3.3" /></>,
  calendar: <path d="M4 6h16v14H4V6ZM4 10h16M8 3.500V7M16 3.500V7" />,
  bag: <path d="M5 8h14l-1 12H6L5 8ZM9 8V7a3 3 0 0 1 6 0v1" />,
  rain: <path d="M7 15a4 4 0 0 1 .6-7.950A5.5 5.5 0 0 1 18 8.500a3.3 3.3 0 0 1-.5 6.500H7ZM8.5 18l-1 2.500M12.5 18l-1 2.500M16.5 18l-1 2.5" />,
  school: <path d="M3 10l9-5 9 5-9 5-9-5ZM7 12.500V17c1.4 1.2 3 1.8 5 1.800s3.6-.6 5-1.800v-4.500M21 10v5" />,
  recycle: <path d="M6.5 9A6.5 6.5 0 0 1 18 9.500M18.5 5.500v4h-4M17.5 15A6.5 6.5 0 0 1 6 14.500M5.5 18.500v-4h4" />,
  tree: <path d="M12 21v-6M12 15c-3.5 0-6-2.3-6-5.500S8.7 3.5 12 3.500s6 2.8 6 6S15.5 15 12 15ZM12 12.500l2.5-2.5" />,
  bus: <path d="M5 5.500h14V17H5V5.500ZM5 11.500h14M8 20v-3M16 20v-3M8.5 14.300h.01M15.5 14.300h.01" />,
  speech: <path d="M4 5.500h16v11h-9L6.5 20v-3.500H4v-11Z" />,
} as const;
export type GlyphName = keyof typeof P;
export default function Glyph({ name }: { name: GlyphName }) {
  return <svg className="gl" viewBox="0 0 24 24" aria-hidden="true">{P[name] ?? P.speech}</svg>;
}
