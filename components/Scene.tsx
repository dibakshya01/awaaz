/** One drawn scene per kind of civic issue, so every report has a picture even when no photo was shared. Line art on the shared 320×180 stage; colour comes from CSS. */
const CITY = "M0 122V88h22V72h26v30h18V60h30v42h20V80h24v22h22V66h28v36h20V84h26v18h22V74h26v28h36v20Z";
const MOTIF: Record<string, React.ReactNode> = {
  road: <>
    <path className="f" d="M36 180 140 122h40l104 58Z" />
    <path className="l dash" d="M160 126v54" />
    <ellipse className="hole" cx="204" cy="156" rx="30" ry="10" />
    <path className="l a" d="M176 152l-12-5M234 158l13 4M196 146l-5-9M214 166l6 8" />
    <path className="l" d="M140 122 36 180M180 122l104 58" />
    <path className="af" d="M88 172l10-32h8l10 32Z" /><path className="l a" d="M80 172h44M88 172l10-32h8l10 32M92 160h20M95 150h14" />
  </>,
  water: <>
    <rect className="f" x="24" y="126" width="272" height="18" rx="9" /><rect className="l" x="24" y="126" width="272" height="18" rx="9" />
    <path className="f" d="M104 120h12v30h-12ZM204 120h12v30h-12Z" /><path className="l" d="M104 120h12v30h-12ZM204 120h12v30h-12Z" />
    <path className="l a" d="M160 126l-4-14M166 126l8-12M154 128l-14-8" />
    <path className="af" d="M160 150c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11ZM178 146c2.500 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1.500-4 4-7ZM144 147c2.500 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1.500-4 4-7Z" />
    <ellipse className="af" cx="160" cy="174" rx="46" ry="5" />
  </>,
  streetlight: <>
    <path className="af" d="M150 60 118 172h72Z" opacity=".35" /><path className="l dash a" d="M150 60 118 172M158 60l32 112" />
    <path className="l thick" d="M206 174V72q0-18-18-18h-20" />
    <rect className="f" x="140" y="47" width="30" height="13" rx="6.5" /><rect className="l" x="140" y="47" width="30" height="13" rx="6.5" />
    <path className="l a" d="M150 66l10 10M160 66l-10 10" />
    <path className="l" d="M196 174h20" />
    <path className="f" d="M62 30a16 16 0 1 0 18 22A13 13 0 0 1 62 30Z" /><path className="l" d="M62 30a16 16 0 1 0 18 22A13 13 0 0 1 62 30Z" />
    <path className="l" d="M108 34v6M105 37h6M262 40v6M259 43h6M236 24v4M234 26h4" />
  </>,
  garbage: <>
    <path className="af" d="M134 118q2-22 20-20 10-14 24-2 14 0 10 22Z" /><path className="l a" d="M134 118q2-22 20-20 10-14 24-2 14 0 10 22" />
    <path className="f" d="M126 118h68l-7 56h-54Z" /><path className="l" d="M126 118h68l-7 56h-54ZM120 118h80M146 130l3 34M160 130v34M174 130l-3 34" />
    <path className="af" d="M78 174q-4-20 14-22 16 0 14 22Z" /><path className="l a" d="M78 174q-4-20 14-22 16 0 14 22ZM90 152l-3-7M95 152l4-7" />
    <path className="af" d="M212 174q0-17 15-17 15 2 13 17Z" /><path className="l a" d="M212 174q0-17 15-17 15 2 13 17ZM226 157l1-7" />
    <path className="l" d="M150 78q-6-8 0-16t0-16M172 74q-6-8 0-16" opacity=".5" />
  </>,
  drainage: <>
    <path className="f" d="M70 62a15 15 0 0 1 3-30 21 21 0 0 1 40-4 14 14 0 0 1 7 34Z" /><path className="l" d="M70 62a15 15 0 0 1 3-30 21 21 0 0 1 40-4 14 14 0 0 1 7 34Z" />
    <path className="l a" d="M76 72l-5 12M92 72l-5 12M108 72l-5 12M84 92l-5 12M100 92l-5 12" />
    <path className="af" d="M0 146q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V180H0Z" />
    <path className="l a" d="M0 146q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" />
    <path className="l" d="M0 162q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" opacity=".5" />
    <path className="l thick" d="M232 150V104" /><path className="f" d="M232 76l20 30h-40Z" /><path className="l a" d="M232 76l20 30h-40ZM232 88v8M232 100v.5" />
  </>,
  encroachment: <>
    <path className="f" d="M0 152h320v28H0Z" /><path className="l" d="M0 152h320M40 152l-12 28M110 152l-8 28M180 152l-2 28M250 152l6 28" opacity=".6" />
    <path className="af" d="M92 98h104l10 20H82Z" /><path className="l a" d="M92 98h104l10 20H82ZM108 98l-5 20M128 98l-2 20M148 98v20M168 98l3 20M184 98l6 20" />
    <path className="l" d="M92 118v34M196 118v34" /><path className="f" d="M100 134h88v18h-88Z" /><path className="l" d="M100 134h88v18h-88Z" />
    <path className="f" d="M212 132h26v20h-26ZM220 114h24v18h-24Z" /><path className="l" d="M212 132h26v20h-26ZM220 114h24v18h-24ZM225 132v20M232 114v18" />
    <circle className="af" cx="54" cy="128" r="15" /><circle className="l a" cx="54" cy="128" r="15" /><path className="l a thick" d="M45 128h18" />
  </>,
  other: <>
    <path className="l" d="M40 110h240M40 140h240M40 170h240M90 96v84M160 96v84M230 96v84" opacity=".4" />
    <path className="af" d="M160 164c22-23 34-39 34-55a34 34 0 0 0-68 0c0 16 12 32 34 55Z" /><path className="l a thick" d="M160 164c22-23 34-39 34-55a34 34 0 0 0-68 0c0 16 12 32 34 55Z" />
    <circle className="f" cx="160" cy="108" r="12" /><circle className="l a" cx="160" cy="108" r="12" />
    <ellipse className="af" cx="160" cy="170" rx="24" ry="4" />
  </>,
};
/** The picture behind a report with no shared photo: an AI-generated illustration of that kind of issue, never presented as the real place. */
export default function Scene({ kind }: { kind: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="sceneimg" src={`/scenes/${kind in MOTIF ? kind : "other"}.webp`} alt="" loading="lazy" />;
}
