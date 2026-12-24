import { memo } from "react";
import { coastPath } from "./coast.js";
import { pieceClass } from "./Pieces.jsx";

// Everything here is drawn at 100 units to a square and scaled to fit.
const SQ = 100;
const at = (r, c) => `translate(${c * SQ} ${r * SQ})`;

// A flat stone, a little uneven, turned a different way on every square
const STONE  = "M-33 4C-34-14-20-30 2-31C22-32 35-17 34 2C33 20 19 31-1 31C-20 31-32 21-33 4Z";
const STRATA = "M-22 6C-23-9-13-21 2-21.5C16-22 24-12 23.5 1C23 13 13 21-1 21C-13 21-21 15-22 6Z";

const Stone = ({ r, c }) => (
  <g transform={`translate(${(c + 0.5) * SQ} ${(r + 0.5) * SQ}) rotate(${(r * 70 + c * 40) % 360})`}>
    <path className="stone" d={STONE} />
    <path className="strata" d={STRATA} />
  </g>
);

// Sand raked around the foot of a piece the solver placed
const RAKED = [36, 46, 56, 66, 76];

/**
 * BoardArt
 * The picture under the board's squares: the island, what is marked on it and
 * the pieces. Board.jsx keeps the real, focusable squares on top and says
 * what is where in the terms a screen reader needs, so this is decoration.
 *   pieces  — [{ r, c, kind, colour, mine, order }]; `mine` was placed by hand
 *   presets — [[r, c]]
 */
export default memo(function BoardArt({ rows, cols, blocked, pieces, presets }) {
  const coast = coastPath(rows, cols, blocked, SQ);
  const onStone = new Set(presets.map(([r, c]) => `${r},${c}`));

  let dark = "";
  const water = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (blocked.has(`${r},${c}`)) water.push([r, c]);
      else if ((r + c) % 2) dark += `M${c * SQ} ${r * SQ}h${SQ}v${SQ}h${-SQ}Z`;
    }

  const solved = pieces.filter((p) => !p.mine);

  return (
    <svg className="board-art" viewBox={`0 0 ${cols * SQ} ${rows * SQ}`} aria-hidden="true">
      <clipPath id="land"><path d={coast} /></clipPath>
      <clipPath id="square"><rect width={SQ} height={SQ} /></clipPath>

      {/* ── The island ── */}
      <path className="foam" d={coast} />
      <path className="cliff-edge" d={coast} transform="translate(0 7)" />
      <path className="cliff" d={coast} transform="translate(0 7)" />
      <path className="sand" d={coast} />
      <g clipPath="url(#land)">
        <path className="sand-dark" d={dark} />
        {solved.filter(({ r, c }) => !onStone.has(`${r},${c}`)).map(({ r, c, order }) => (
          <g key={`${r},${c}`} transform={at(r, c)} clipPath="url(#square)" style={{ "--order": order }}>
            <g className={`raked${(r + c) % 2 ? " on-dark" : ""}`}>
              {RAKED.map((rx) => <ellipse key={rx} cx="50" cy="80" rx={rx} ry={rx * 0.62} />)}
            </g>
          </g>
        ))}
        {/* One ring spreads from each piece as it lands, then is gone */}
        {solved.map(({ r, c, order }) => (
          <g key={`${r},${c}`} transform={at(r, c)} style={{ "--order": order }}>
            <ellipse className="ripple" cx="50" cy="80" rx="100" ry="62" />
          </g>
        ))}
      </g>
      {presets.map(([r, c]) => <Stone key={`${r},${c}`} r={r} c={c} />)}
      <path className="coast" d={coast} />

      {/* ── A buoy in each blocked square, so they can still be counted ── */}
      {water.map(([r, c]) => (
        <g key={`${r},${c}`} transform={at(r, c)}>
          <circle className="splash" cx="50" cy="50" r="40" />
          <circle className="buoy" cx="50" cy="50" r="3" />
        </g>
      ))}

      {/* ── Pieces ── */}
      {pieces.map(({ r, c, kind, colour, mine, order }) => (
        <g key={`${r},${c},${colour}${kind}`} transform={at(r, c)} style={{ "--order": order }}>
          <ellipse className="shadow" cx="55" cy="86.5" rx="30" ry="5.5" />
          <g className={`landing ${pieceClass(colour)}`}>
            <use href={`#piece-${kind}`} x="9" y="5.5" width="82" height="82" />
          </g>
          {mine && <rect className="seal" x="77" y="9" width="14" height="14" rx="3" />}
        </g>
      ))}
    </svg>
  );
});
