import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { coastPath, shorePath } from "./coast.js";

const RINGS = 6;

// Where the page has put the board and the controls, relative to the page
function measure(page, board, deck) {
  const p = page.getBoundingClientRect();
  const b = board.getBoundingClientRect();
  const d = deck.getBoundingClientRect();
  return {
    width: p.width, height: p.height,
    x: b.left - p.left, y: b.top - p.top, boardWidth: b.width,
    deckLeft: d.left - p.left, deckTop: d.top - p.top,
    beside: d.left >= b.right,
  };
}

/**
 * Sea
 * The page behind everything: water raked in rings around the board, and the
 * mainland the controls stand on. It has to know where both ended up, so it
 * measures the page, and measures again whenever a part of it changes size.
 * The board's own land is drawn in BoardArt, on top of this.
 */
export default function Sea({ rows, cols, blocked }) {
  const svgRef = useRef(null);
  const [box, setBox] = useState(null);

  useLayoutEffect(() => {
    const page  = svgRef.current.parentElement;
    const parts = [".board-area", ".board-grid", ".deck"].map((s) => page.querySelector(s));
    const [, board, deck] = parts;
    const update = () => setBox((old) => {
      const next = measure(page, board, deck);
      return old && Object.keys(next).every((k) => next[k] === old[k]) ? old : next;
    });
    update();
    // Resize callbacks run just before the browser paints. Flushing puts the
    // water in that same frame, so the shore never trails behind the controls.
    const observer = new ResizeObserver(() => flushSync(update));
    [page, ...parts].forEach((part) => observer.observe(part));
    return () => observer.disconnect();
  }, [rows, cols]);

  return (
    <svg ref={svgRef} className="sea" aria-hidden="true">
      {box && <Water box={box} rows={rows} cols={cols} blocked={blocked} />}
    </svg>
  );
}

function Water({ box, rows, cols, blocked }) {
  const { width, height, x, y, boardWidth, deckLeft, deckTop, beside } = box;
  const cell  = boardWidth / cols;
  const gap   = Math.max(5.5, Math.min(10, cell * 0.1));
  const sway  = Math.min(width, height) < 480 ? 5 : 8;
  // The controls leave room for the shore: see --shore in index.css
  const shore = shorePath(width, height, beside ? deckLeft - 26 : deckTop + 9, beside, sway);
  // One path for both coasts, so their rings run into each other
  const coasts = coastPath(rows, cols, blocked, cell, x, y) + shore;

  // Each ring is the coast stroked wide, then a little less wide in the colour
  // of the sea. The widest goes down first and the others cover its middle.
  const rings = [];
  for (let i = RINGS; i > 0; i--)
    rings.push(
      <g key={i}>
        <path className="rake" d={coasts} strokeWidth={2 * i * gap + 1.5} strokeOpacity={1 - 0.6 * (i - 1) / RINGS} />
        <path className="sea-fill" d={coasts} strokeWidth={2 * i * gap - 1.5} />
      </g>
    );

  return (
    <>
      {rings}
      <path className="shore-foam" d={shore} />
      <path className="shore" d={shore} />
    </>
  );
}
