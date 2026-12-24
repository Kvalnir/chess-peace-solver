// ─────────────────────────────────────────────────────────────────────────────
// Coastlines
//
// The board is drawn as an island: the open squares are land and the blocked
// ones are water. These functions turn that into SVG path data. They hold no
// state and touch no DOM, so test/coast.test.js can check them directly.
// ─────────────────────────────────────────────────────────────────────────────

const round = (n) => +n.toFixed(2);

// Every edge between land and not-land, keyed by the grid point it starts
// from. Each one runs with the land on its right, so an island's outer coast
// goes clockwise and a lake's goes the other way.
function coastEdges(rows, cols, blocked) {
  const land = (r, c) =>
    r >= 0 && c >= 0 && r < rows && c < cols && !blocked.has(`${r},${c}`);
  const edges = new Map();
  const add = (from, to) => {
    const key = from.join();
    if (!edges.has(key)) edges.set(key, []);
    edges.get(key).push(to);
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (!land(r, c)) continue;
      if (!land(r - 1, c)) add([c, r],         [c + 1, r]);
      if (!land(r, c + 1)) add([c + 1, r],     [c + 1, r + 1]);
      if (!land(r + 1, c)) add([c + 1, r + 1], [c, r + 1]);
      if (!land(r, c - 1)) add([c, r + 1],     [c, r]);
    }
  return edges;
}

// Joins the edges into closed loops and keeps only the corners, as [col, row].
export function coastLoops(rows, cols, blocked) {
  const edges = coastEdges(rows, cols, blocked);
  const loops = [];
  while (edges.size) {
    const startKey = edges.keys().next().value;
    const start = startKey.split(",").map(Number);
    let at = start, dir = null, firstDir = null;
    const corners = [];
    do {
      const key  = at.join();
      const outs = edges.get(key);
      // Two edges leave a point where two islands touch at a corner. Turning
      // right keeps to the same island, so each gets a coast of its own.
      const right = dir ? outs.findIndex(([x, y]) => x - at[0] === -dir[1] && y - at[1] === dir[0]) : 0;
      const [to] = outs.splice(Math.max(0, right), 1);
      if (!outs.length) edges.delete(key);
      const next = [to[0] - at[0], to[1] - at[1]];
      if (dir && (next[0] !== dir[0] || next[1] !== dir[1])) corners.push(at);
      firstDir ??= next;
      dir = next;
      at  = to;
    } while (at[0] !== start[0] || at[1] !== start[1]);
    // The starting point is a corner too, unless the loop runs straight past it.
    if (firstDir[0] !== dir[0] || firstDir[1] !== dir[1]) corners.push(start);
    loops.push(corners);
  }
  return loops;
}

/**
 * Path data for the coast of a board.
 *   blocked — Set of "row,col" keys
 *   size    — width of one square
 *   x, y    — where the board's top left corner goes
 * Empty when every square is blocked.
 */
export function coastPath(rows, cols, blocked, size, x = 0, y = 0) {
  const radius = size * 0.2;
  let d = "";
  for (const loop of coastLoops(rows, cols, blocked)) {
    loop.forEach((corner, i) => {
      const [px, py] = [x + corner[0] * size, y + corner[1] * size];
      // The point on the way to a neighbouring corner where the curve starts
      const toward = (other) => {
        const [dx, dy] = [Math.sign(other[0] - corner[0]), Math.sign(other[1] - corner[1])];
        return `${round(px + dx * radius)} ${round(py + dy * radius)}`;
      };
      const before = toward(loop.at(i - 1));
      const after  = toward(loop[(i + 1) % loop.length]);
      d += `${i ? "L" : "M"}${before}Q${round(px)} ${round(py)} ${after}`;
    });
    d += "Z";
  }
  return d;
}

// The mainland's shore wanders by up to `sway` either side of a straight line.
const wander = (t, sway) =>
  round(sway * (0.62 * Math.sin(t / 71 + 0.8) + 0.38 * Math.sin(t / 37 + 2.1)));

// Far enough past the window that the ends of the shore never show
const MARGIN = 160;
const STEP   = 28;

/**
 * Path data for the mainland the controls stand on. It fills everything below
 * `at` in a portrait layout, or everything right of `at` when `beside` is true.
 */
export function shorePath(width, height, at, beside, sway) {
  const end = (beside ? height : width) + MARGIN;
  const points = [];
  for (let t = -MARGIN; t < end + STEP; t += STEP) {
    const across = round(at + wander(t, sway));
    points.push(beside ? [across, t] : [t, across]);
  }
  // Curve through the midpoints, so there are no kinks between the samples
  let d = `M${points[0].join(" ")}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [p, q] = [points[i], points[i + 1]];
    d += `Q${p.join(" ")} ${round((p[0] + q[0]) / 2)} ${round((p[1] + q[1]) / 2)}`;
  }
  const last = points.at(-1);
  return beside
    ? `${d}L${last.join(" ")}H${width + MARGIN}V${-MARGIN}Z`
    : `${d}L${last.join(" ")}V${height + MARGIN}H${-MARGIN}Z`;
}
