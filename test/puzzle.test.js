import { test } from "node:test";
import assert from "node:assert/strict";
import { reducer, initialState, toSolverInput, HISTORY_LIMIT } from "../src/state/puzzle.js";

// ── Helpers ─────────────────────────────────────────────────────
let strokes = 0;
const run = (state, ...actions) => actions.reduce(reducer, state);
const start = (...actions) => run(initialState(), ...actions);
const tap = (r, c, action, kind = "Q", colour = "W") =>
  ({ type: "paint", r, c, action, kind, colour, stroke: ++strokes, continuing: false });
const drag = (action, squares, kind = "Q") => {
  const stroke = ++strokes;
  return squares.map(([r, c], i) =>
    ({ type: "paint", r, c, action, kind, colour: "W", stroke, continuing: i > 0 }));
};
const mode = (m) => ({ type: "mode", mode: m });
const tray = ({ puzzle }) => puzzle.staged.map(p => p.colour + p.kind).sort().join(" ");
const cell = ({ puzzle }, key) => puzzle.cells[key]?.type ?? "empty";
const FULL = "WB WK WN WP WQ WR";
const placeAllSix = [..."KQRBNP"].map((k, i) => tap(Math.floor(i / 5), i % 5, "place", k));

// ── Tray and board stay in step ─────────────────────────────────
test("placing takes a piece from the tray and removing returns it", () => {
  const placed = start(tap(0, 0, "place"));
  assert.equal(tray(placed), "WB WK WN WP WR");
  for (const action of ["remove", "erase", "block"])
    assert.equal(tray(run(placed, tap(0, 0, action))), FULL, action);
});

test("an extra piece placed by hand doesn't end up in the tray", () => {
  const s = start(tap(0, 0, "place"), tap(1, 2, "place"), tap(0, 0, "remove"), tap(1, 2, "remove"));
  assert.equal(tray(s), FULL);
});

test("shrinking the board returns cut-off pieces to the tray", () => {
  const s = start(tap(4, 4, "place"), { type: "resize", rows: 4, cols: 4 });
  assert.deepEqual(s.puzzle.cells, {});
  assert.equal(tray(s), FULL);
});

test("switching mode with all six placed doesn't add six more", () => {
  const s = start(...placeAllSix, mode("Islands"));
  assert.equal(tray(s), "");
  assert.equal(toSolverInput(s.puzzle).pieces.length, 6);
});

test("an emptied tray refills without the pieces already on the board", () => {
  const s = start(tap(0, 0, "place"), { type: "clearTray" }, mode("Presets"));
  assert.equal(tray(s), "WB WK WN WP WR");
});

test("a piece placed in Multiples isn't counted twice back in Classic", () => {
  const s = start(mode("Multiples"), tap(0, 0, "place"), mode("Classic"));
  assert.equal(toSolverInput(s.puzzle).pieces.length, 6);
  assert.equal(tray(run(s, tap(0, 0, "remove"))), FULL);
});

test("black pieces leave with Two-Colour mode, and undo brings them back", () => {
  const two = start(mode("Two-Colour"),
    { type: "tray", op: "add", kind: "Q", colour: "B" }, tap(2, 2, "place", "R", "B"));
  const classic = run(two, mode("Classic"));
  assert.equal(tray(classic), FULL);
  assert.equal(cell(classic, "2,2"), "empty");
  assert.equal(run(classic, { type: "undo" }).puzzle, two.puzzle);
});

test("a refilled tray isn't owed more pieces than it lent out", () => {
  // The queen at 0,1 is an extra; the one at 0,2 came from the tray.
  const s = start(tap(0, 0, "place"), tap(0, 1, "place"), tap(0, 0, "remove"), tap(0, 2, "place"),
    { type: "clearTray" }, mode("Islands"), tap(0, 1, "remove"), tap(0, 2, "remove"));
  assert.equal(tray(s), FULL);
});

// ── Dragging ────────────────────────────────────────────────────
test("dragging Block leaves blocked squares blocked", () => {
  const s = start(tap(0, 1, "block"), ...drag("block", [[0, 0], [0, 1], [0, 2]]));
  assert.deepEqual(["0,0", "0,1", "0,2"].map(k => cell(s, k)), ["blocked", "blocked", "blocked"]);
});

test("dragging to unblock leaves pieces alone", () => {
  const s = start(tap(0, 0, "block"), tap(0, 1, "place"), ...drag("unblock", [[0, 0], [0, 1]]));
  assert.deepEqual(["0,0", "0,1"].map(k => cell(s, k)), ["empty", "fixed"]);
});

test("dragging Place stops when the tray runs out and never removes", () => {
  const s = start(tap(0, 1, "place", "R"), ...drag("place", [[0, 0], [0, 1], [0, 2]]));
  assert.deepEqual(["0,0", "0,1", "0,2"].map(k => cell(s, k)), ["fixed", "fixed", "empty"]);
});

test("dragging Place in Multiples fills every square it crosses", () => {
  const s = start(mode("Multiples"), ...drag("place", [[0, 0], [0, 1], [0, 2]]));
  assert.equal(Object.keys(s.puzzle.cells).length, 3);
});

// ── Preset markers ──────────────────────────────────────────────
test("a covered marker returns when its piece or block is removed", () => {
  const marked = start(mode("Presets"), tap(1, 1, "preset"));
  for (const [cover, uncover] of [["block", "unblock"], ["place", "remove"], ["block", "erase"]])
    assert.equal(cell(run(marked, tap(1, 1, cover), tap(1, 1, uncover)), "1,1"), "preset", uncover);
  assert.equal(cell(run(marked, tap(1, 1, "erase")), "1,1"), "empty");
});

test("markers leave with Presets mode, and undo brings them back", () => {
  const marked = start(mode("Presets"), tap(0, 0, "preset"), tap(1, 1, "preset"), tap(1, 1, "block"));
  const classic = run(marked, mode("Classic"));
  assert.deepEqual(classic.puzzle.cells, { "1,1": { type: "blocked" } });
  assert.equal(run(classic, { type: "undo" }).puzzle, marked.puzzle);
});

// ── History ─────────────────────────────────────────────────────
test("edits that change nothing leave the state untouched", () => {
  const s = initialState();
  for (const action of [
    mode("Classic"), { type: "resize", rows: 5, cols: 5 }, tap(0, 0, "erase"), { type: "reset" },
    { type: "tray", op: "sub", kind: "Q", colour: "B" }, { type: "undo" }, { type: "redo" },
  ]) assert.equal(reducer(s, action), s, JSON.stringify(action));
});

test("a drag undoes in one step, even if its first square did nothing", () => {
  const before = start(tap(0, 1, "block"), tap(0, 2, "block"));
  const after = run(before, ...drag("erase", [[0, 0], [0, 1], [0, 2]]));
  assert.deepEqual(after.puzzle.cells, {});
  const undone = run(after, { type: "undo" });
  assert.equal(undone.puzzle, before.puzzle);
  assert.equal(run(undone, { type: "redo" }).puzzle, after.puzzle);
});

test("history is capped", () => {
  const taps = Array.from({ length: HISTORY_LIMIT + 10 }, () => ({ type: "tray", op: "add", kind: "Q", colour: "W" }));
  assert.equal(start(...taps).past.length, HISTORY_LIMIT);
});

test("reset clears the board and refills the tray but keeps size and mode", () => {
  const s = start(mode("Islands"), { type: "resize", rows: 6, cols: 4 }, tap(0, 0, "place"), { type: "reset" });
  assert.deepEqual(s.puzzle, { cells: {}, staged: s.puzzle.staged, boardRows: 6, boardCols: 4, mode: "Islands" });
  assert.equal(tray(s), FULL);
});
