// ─────────────────────────────────────────────────────────────────────────────
// The piece set
//
// Six pieces drawn on a 100×100 square, lit from the upper left. Each is a
// stack of solids, bottom to top as they overlap. A solid is its outline and
// how far its lit face slides toward the light, which leaves the shaded edge.
//
// PieceSprite goes on the page once. Everything else points at it with <use>,
// and the .piece-w / .piece-b classes in index.css supply the colours.
// ─────────────────────────────────────────────────────────────────────────────

const n = (value) => +value.toFixed(2);

const roundedRect = (x, y, w, h, r) =>
  `M${x + r} ${y}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}` +
  `h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

const solid  = (d, face = 6) => ({ d, face });
const foot   = (left, right) => solid(roundedRect(left, 81, right - left, 11, 4.5));
const collar = (left, right, y, h) => solid(roundedRect(left, y, right - left, h, h / 2));
const ball   = (x, y, r) =>
  solid(`M${n(x - r)} ${y}a${r} ${r} 0 1 1 ${n(2 * r)} 0a${r} ${r} 0 1 1 ${n(-2 * r)} 0Z`, n(r * 0.42));
// A waist `neck` wide at the top that flares to `base` just above the foot
const stem = (neck, base, y) => {
  const mid = n(y + (82 - y) * 0.55);
  return solid(
    `M${50 - neck} ${y}C${50 - neck} ${mid} ${54 - base} 76 ${50 - base} 83H${50 + base}` +
    `C${46 + base} 76 ${50 + neck} ${mid} ${50 + neck} ${y}Z`
  );
};

const PIECES = {
  K: {
    solids: [
      stem(14, 25, 65),
      solid("M46.5 6Q46.5 5 47.5 5H52.5Q53.5 5 53.5 6V10.5H58Q59 10.5 59 11.5V16.5Q59 17.5 58 17.5H53.5V28H46.5V17.5H42Q41 17.5 41 16.5V11.5Q41 10.5 42 10.5H46.5Z", 2.2),
      solid("M50 27C57 19.5 82 18 80.5 38C79.5 49 73 55 70.5 62H29.5C27 55 20.5 49 19.5 38C18 18 43 19.5 50 27Z", 8),
      collar(27, 73, 59, 7),
      foot(20, 80),
    ],
    lines: "M50 28V56M50 56C44.5 49.5 35.5 47.5 33 40C31.5 34 36.5 30.5 41.5 33M50 56C55.5 49.5 64.5 47.5 67 40C68.5 34 63.5 30.5 58.5 33M26 81.2H74",
    gleam: "M25.5 37C26 32 29 29 33 28",
  },
  Q: {
    solids: [
      stem(14, 25, 65),
      solid("M17 33C23 40 27 43 30.5 43C34 41 34.5 32 34 22C38 34 41 41 44 41C47 40 49 30 50 17C51 30 53 40 56 41C59 41 62 34 66 22C65.5 32 66 41 69.5 43C73 43 77 40 83 33C80 45 75 54 71 62H29C25 54 20 45 17 33Z", 7),
      ball(16.5, 30.5, 4.8), ball(33.5, 20, 4.8), ball(50, 14.5, 5.4), ball(66.5, 20, 4.8), ball(83.5, 30.5, 4.8),
      collar(27, 73, 59, 7),
      foot(20, 80),
    ],
    lines: "M26 81.2H74",
    gleam: "M26.5 47C28 51 29.5 54 31 56",
  },
  R: {
    solids: [
      solid("M34 40C36 56 35 70 28 83H72C65 70 64 56 66 40Z", 7),
      solid("M23 16.5Q23 14 25.5 14H34.5Q37 14 37 16.5V24H44V16.5Q44 14 46.5 14H53.5Q56 14 56 16.5V24H63V16.5Q63 14 65.5 14H74.5Q77 14 77 16.5V33C77 39.5 72 42 66 43.5H34C28 42 23 39.5 23 33Z"),
      foot(20, 80),
    ],
    lines: "M28 81.2H72M23.5 31.5H76.5",
    gleam: "M29 19.5V26",
  },
  B: {
    solids: [
      stem(9.5, 23, 61),
      ball(50, 13.5, 5.5),
      solid("M50 17C61 24 68.5 33.5 68.5 43.5C68.5 53.5 60 58.5 50 58.5S31.5 53.5 31.5 43.5C31.5 33.5 39 24 50 17Z", 8),
      collar(33, 67, 56.5, 6.5),
      foot(22, 78),
    ],
    lines: "M59 26L49 43.5M28 81.2H72",
    gleam: "M38 44C37.5 38 40.5 33 44.5 29",
  },
  // Eyes closed: it is at peace
  N: {
    solids: [
      solid("M57 9.5C57.5 14 58.5 17 60.5 19C74 25 82 40 80.5 58C80 68 76 76 73 83H29C28 71 36 64 43.5 58.5C47.5 55.5 49.5 52 49.5 48C45 51 40.5 51.5 37 53.5C35 57.5 32 62 27.5 62C22 62 15.5 56.5 16 50.5C16.5 46 21.5 42.5 24.5 37.5C27.5 31 31.5 24.5 40.5 20.5C41.5 17 42 13 44.5 9.5C47.5 11.5 50 14 51 16.8C52.5 13.5 54.5 11 57 9.5Z", 7),
      foot(20, 80),
    ],
    lines: "M26 81.2H74M20.5 56.5C24 56.5 27 55 29 52.5M49.5 48C52 45 53 41 52.5 37M61 27C69 34 72.5 44 71.5 56M60 36C64.5 42 66 49 64.5 58M35 33.5C37.5 37 41.5 37 44 33M22.2 49.8h.01",
    gleam: "M28 39.5C29.5 35 32 31 35.5 28.5",
  },
  P: {
    solids: [stem(8.5, 20, 54), ball(50, 36, 15), collar(34, 66, 50, 6.5), foot(25, 75)],
    lines: "M31 81.2H69",
    gleam: "M40.5 31.5C42 27.5 45.5 25.2 49 25",
  },
};

const PieceSymbol = ({ kind }) => {
  const { solids, lines, gleam } = PIECES[kind];
  return (
    <>
      {solids.map(({ d }, i) => (
        <clipPath key={i} id={`solid-${kind}${i}`}><path d={d} /></clipPath>
      ))}
      <symbol id={`piece-${kind}`} viewBox="0 0 100 100">
        <path className="p-outline" d={solids.map(({ d }) => d).join("")} />
        {solids.map(({ d, face }, i) => (
          <g key={i}>
            {/* Where one solid overlaps another, a line keeps them apart */}
            {i > 0 && <path className="p-seam" d={d} />}
            <g clipPath={`url(#solid-${kind}${i})`}>
              <path className="p-shade" d={d} />
              <path className="p-face" d={d} transform={`translate(${-face} ${n(-face / 4)})`} />
            </g>
          </g>
        ))}
        <path className="p-line" d={lines} />
        <path className="p-gleam" d={gleam} />
      </symbol>
    </>
  );
};

export const PieceSprite = () => (
  <svg className="sprite" width="0" height="0" aria-hidden="true">
    <defs>
      {Object.keys(PIECES).map((kind) => <PieceSymbol key={kind} kind={kind} />)}
    </defs>
  </svg>
);

export const pieceClass = (colour) => (colour === "B" ? "piece-b" : "piece-w");

// A piece on a button. The board places its own <use> inside its drawing.
export const Piece = ({ kind, colour }) => (
  <svg className={`piece ${pieceClass(colour)}`} viewBox="0 0 100 100" aria-hidden="true">
    <use href={`#piece-${kind}`} width="100" height="100" />
  </svg>
);
