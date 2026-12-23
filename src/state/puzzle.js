// ─────────────────────────────────────────────────────────────────────────────
// Puzzle state — the board, the staging tray and undo/redo, as one reducer.
//
// Board and tray live together because most edits touch both: a piece placed
// from the tray has to leave it, and come back when it is removed. Everything
// here is pure, so the rules can be tested without a browser (test/).
//
// Edits return the SAME puzzle object when they change nothing. The reducer
// relies on that to keep no-ops out of the undo history, and App.jsx relies on
// it to know whether a displayed solution still belongs to the board.
// ─────────────────────────────────────────────────────────────────────────────
import { ALL_KINDS } from "../solver/engine.js";

// Modes played with one of each piece. Their tray starts full, and placing a
// piece on the board takes it out of the tray.
export const AUTO_TRAY_MODES = ["Classic", "Islands", "Presets"];

// How many edits back you can go. Snapshots are small (a sparse cell map and
// a short piece list), so this is generous without being worth trimming.
export const HISTORY_LIMIT = 50;

const isAutoTray = (mode) => AUTO_TRAY_MODES.includes(mode);

export const defaultStaged = () => ALL_KINDS.map(kind => ({ kind, colour: "W" }));

export const initialState = () => ({
  puzzle: {
    cells: {}, staged: defaultStaged(),
    boardRows: 5, boardCols: 5, mode: "Classic",
  },
  past: [],
  future: [],
  // Id of the drag stroke the newest history entry belongs to, if any.
  stroke: null,
});

// ── Helpers ─────────────────────────────────────────────────────
const sameKind = (a) => (b) => a.kind === b.kind && a.colour === b.colour;

const without = (list, idx) => [...list.slice(0, idx), ...list.slice(idx + 1)];

const setCell = (cells, key, value) => {
  const next = { ...cells };
  if (value) next[key] = value;
  else delete next[key];
  return next;
};

// What a square goes back to when the piece or block on it is removed: the
// preset marker it was covering, or nothing.
const uncovered = (cell) => (cell.hadPreset ? { type: "preset" } : null);

// Only pieces that came out of the tray go back into it. Returning every
// removed piece would let the tray grow past what the puzzle started with.
const returnToTray = (staged, cell) =>
  cell?.type === "fixed" && cell.fromTray
    ? [...staged, { kind: cell.kind, colour: cell.colour }]
    : staged;

// ── Edits ───────────────────────────────────────────────────────

// One square. Every action names what it does rather than toggling, so a drag
// that starts by blocking can only block, whatever it passes over.
// `continuing` is true for every square of a drag after the first.
function paint(p, { r, c, action, kind, colour }, continuing) {
  const key = `${r},${c}`;
  const cur = p.cells[key];
  const covers = cur?.type === "preset" || cur?.hadPreset ? { hadPreset: true } : null;

  switch (action) {
    case "place": {
      if (cur && cur.type !== "preset") return p;
      const idx = isAutoTray(p.mode) ? p.staged.findIndex(sameKind({ kind, colour })) : -1;
      // Dragging deals pieces out of the tray, so it stops when they run out.
      // A deliberate tap is still allowed to place an extra one.
      if (continuing && isAutoTray(p.mode) && idx === -1) return p;
      return {
        ...p,
        cells: setCell(p.cells, key, {
          type: "fixed", kind, colour, ...covers, ...(idx !== -1 && { fromTray: true }),
        }),
        staged: idx === -1 ? p.staged : without(p.staged, idx),
      };
    }
    case "block":
      if (cur?.type === "blocked") return p;
      return {
        ...p,
        cells: setCell(p.cells, key, { type: "blocked", ...covers }),
        staged: returnToTray(p.staged, cur),
      };
    case "preset":
      return cur ? p : { ...p, cells: setCell(p.cells, key, { type: "preset" }) };

    // Removals: each only touches its own kind of square, except Erase.
    case "remove":
    case "unblock":
    case "unpreset":
    case "erase": {
      const only = { remove: "fixed", unblock: "blocked", unpreset: "preset" }[action];
      if (!cur || (only && cur.type !== only)) return p;
      return {
        ...p,
        cells: setCell(p.cells, key, uncovered(cur)),
        staged: returnToTray(p.staged, cur),
      };
    }
    default:
      return p;
  }
}

// Pieces on squares that no longer exist go back to the tray.
function resize(p, rows, cols) {
  if (rows === p.boardRows && cols === p.boardCols) return p;
  const cells = {};
  let staged = p.staged;
  for (const [key, cell] of Object.entries(p.cells)) {
    const [r, c] = key.split(",").map(Number);
    if (r < rows && c < cols) cells[key] = cell;
    else staged = returnToTray(staged, cell);
  }
  return { ...p, cells, staged, boardRows: rows, boardCols: cols };
}

function changeMode(p, mode) {
  if (mode === p.mode) return p;
  let { cells, staged } = p;

  // Black pieces only exist in Two-Colour mode. Anywhere else they'd still be
  // solved for, with no tray row to show them, so they leave with the mode.
  if (p.mode === "Two-Colour") {
    staged = staged.filter(piece => piece.colour === "W");
    for (const [key, cell] of Object.entries(cells))
      if (cell.type === "fixed" && cell.colour === "B")
        cells = setCell(cells, key, uncovered(cell));
  }

  // Preset markers likewise only mean something in Presets mode. That covers
  // the ones hidden under a piece or block too.
  if (p.mode === "Presets") {
    for (const [key, { hadPreset, ...cell }] of Object.entries(cells))
      if (hadPreset || cell.type === "preset")
        cells = setCell(cells, key, hadPreset ? cell : null);
  }

  // Entering a one-of-each mode: an empty tray is refilled, then pieces
  // already on the board are taken out of it so none is counted twice. A
  // refilled tray starts over, so which pieces came out of it does as well.
  if (isAutoTray(mode)) {
    const refill = staged.length === 0;
    if (refill) staged = defaultStaged();
    if (refill || !isAutoTray(p.mode)) {
      for (const [key, cell] of Object.entries(cells)) {
        if (cell.type !== "fixed" || (cell.fromTray && !refill)) continue;
        const idx = staged.findIndex(sameKind(cell));
        const fromTray = idx !== -1;
        if (fromTray) staged = without(staged, idx);
        if (fromTray !== Boolean(cell.fromTray)) cells = setCell(cells, key, { ...cell, fromTray });
      }
    }
  }
  return { ...p, cells, staged, mode };
}

function changeTray(p, { op, kind, colour }) {
  if (op === "add") return { ...p, staged: [...p.staged, { kind, colour }] };
  const idx = p.staged.findLastIndex(sameKind({ kind, colour }));
  return idx === -1 ? p : { ...p, staged: without(p.staged, idx) };
}

// Clears the board and restores the mode's starting tray. Board size and mode
// are part of how the puzzle is set up, so they stay.
function reset(p) {
  const staged = isAutoTray(p.mode) ? defaultStaged() : [];
  const trayUnchanged =
    staged.length === p.staged.length &&
    staged.every(piece =>
      p.staged.filter(sameKind(piece)).length === staged.filter(sameKind(piece)).length);
  if (Object.keys(p.cells).length === 0 && trayUnchanged) return p;
  return { ...p, cells: {}, staged };
}

function edit(p, action, continuing) {
  switch (action.type) {
    case "paint":     return paint(p, action, continuing);
    case "resize":    return resize(p, action.rows, action.cols);
    case "mode":      return changeMode(p, action.mode);
    case "tray":      return changeTray(p, action);
    case "clearTray": return p.staged.length === 0 ? p : { ...p, staged: [] };
    case "reset":     return reset(p);
    default:          return p;
  }
}

// ── Reducer ─────────────────────────────────────────────────────
// One history entry per edit, each a snapshot of everything that defines the
// puzzle. Tool and colour selections are deliberately left out — they're how
// you're editing, not what you edited. A drag shares one `stroke` id across
// its squares and folds into a single entry.
export function reducer(state, action) {
  const { puzzle, past, future } = state;

  if (action.type === "undo") {
    if (past.length === 0) return state;
    return {
      puzzle: past[past.length - 1],
      past: past.slice(0, -1), future: [puzzle, ...future], stroke: null,
    };
  }
  if (action.type === "redo") {
    if (future.length === 0) return state;
    return {
      puzzle: future[0],
      past: [...past, puzzle], future: future.slice(1), stroke: null,
    };
  }

  const stroke = action.stroke ?? null;
  const next = edit(puzzle, action, Boolean(action.continuing));
  if (next === puzzle) return state;
  const sameStroke = stroke !== null && stroke === state.stroke;
  return {
    puzzle: next,
    past: sameStroke ? past : [...past, puzzle].slice(-HISTORY_LIMIT),
    future: [],
    stroke,
  };
}

// ── Solver input ────────────────────────────────────────────────
export function toSolverInput({ cells, staged, boardRows, boardCols, mode }) {
  const blocked = [], pieces = [], presetSquares = [];
  for (const [key, cell] of Object.entries(cells)) {
    const [r, c] = key.split(",").map(Number);
    if      (cell.type === "blocked") blocked.push([r, c]);
    else if (cell.type === "fixed")   pieces.push({ kind: cell.kind, colour: cell.colour, fixedPos: [r, c] });
    else if (cell.type === "preset")  presetSquares.push([r, c]);
  }
  for (const { kind, colour } of staged) pieces.push({ kind, colour, fixedPos: null });
  return {
    boardConfig: {
      rows: boardRows, cols: boardCols, blocked,
      twoColour: mode === "Two-Colour",
      presetSquares,
    },
    pieces,
  };
}
