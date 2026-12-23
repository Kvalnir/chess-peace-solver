import { test } from "node:test";
import assert from "node:assert/strict";
import { solve, hasFixedConflict } from "../src/solver/engine.js";

const at = (kind, fixedPos = null, colour = "W") => ({ kind, colour, fixedPos });
const config = (over = {}) => ({
  rows: 5, cols: 5, blocked: [], twoColour: false, presetSquares: [], ...over,
});

test("solves one of each piece on an empty board", () => {
  const pieces = [..."KQRBNP"].map(k => at(k));
  assert.ok(isValid(config(), pieces, solve(config(), pieces)));
});

test("fixed pieces that attack each other have no solution", () => {
  const pieces = [at("Q", [0, 0]), at("R", [0, 4]), at("P")];
  assert.equal(solve(config(), pieces), null);
  assert.equal(hasFixedConflict(config(), pieces), true);
});

test("a blocked square between two fixed pieces makes them safe", () => {
  const cfg = config({ blocked: [[0, 2]] });
  const pieces = [at("R", [0, 0]), at("R", [0, 4])];
  assert.equal(hasFixedConflict(cfg, pieces), false);
  assert.ok(solve(cfg, pieces));
});

test("same-colour fixed pieces are safe in Two-Colour mode only", () => {
  const same = [at("R", [0, 0]), at("R", [0, 4])];
  const opposite = [at("R", [0, 0]), at("R", [0, 4], "B")];
  const cfg = config({ twoColour: true });
  assert.ok(solve(cfg, same));
  assert.equal(solve(cfg, opposite), null);
  assert.equal(solve(config(), same), null);
});

test("in Two-Colour mode a friendly piece shields the one behind it", () => {
  // White rook, white knight, black pawn along one row.
  const row = [at("R", [0, 0]), at("N", [0, 1]), at("P", [0, 2], "B")];
  const cfg = config({ twoColour: true });
  assert.ok(solve(cfg, row));
  assert.equal(solve(cfg, row.toSpliced(1, 1)), null);
});

test("a shield can still be placed after the pieces it separates", () => {
  // Only the square between the rook and the pawn is open.
  const cfg = config({ rows: 4, cols: 4, twoColour: true,
    blocked: allSquares(4, 4).filter(([r, c]) => r > 0 || c > 2) });
  const pieces = [at("R", [0, 0]), at("P", [0, 2], "B"), at("N")];
  assert.equal(hasFixedConflict(cfg, pieces), false);
  assert.deepEqual(solve(cfg, pieces)[2], [0, 1]);
});

test("two fixed pieces in line aren't solved until something shields them", () => {
  // Black rook and white pawn share the bottom row with one square between.
  const cfg = config({ rows: 2, cols: 5, twoColour: true, blocked: [[0, 2], [1, 4]] });
  const pieces = [at("P", [1, 0]), at("R", [1, 2], "B"), at("R", null, "B"), at("R"), at("Q")];
  const found = solve(cfg, pieces);
  assert.ok(found === null || isValid(cfg, pieces, found), JSON.stringify(found));
  assert.equal(found === null, bruteForce(cfg, pieces) === null);
});

test("more pieces than open squares is rejected without searching", () => {
  // Same-colour pieces never clash here, so a search would try every order.
  const cfg = config({ rows: 4, cols: 4, twoColour: true });
  const pieces = [..."QQRRBBNNPPPPPPPPP"].map(k => at(k));
  assert.equal(solve(cfg, pieces), null);
  assert.ok(solve(cfg, pieces.slice(1)));
});

test("knights jump the gap between islands, and corners still touch", () => {
  const only = (...open) => config({ rows: 4, cols: 4,
    blocked: allSquares(4, 4).filter(s => !open.some(o => String(o) === String(s))) });
  assert.equal(solve(only([0, 0], [1, 2]), [at("N"), at("P")]), null);
  assert.equal(solve(only([0, 0], [1, 1]), [at("K"), at("P")]), null);
  assert.ok(solve(only([0, 0], [0, 2]), [at("R"), at("P")]));
});

test("every preset square ends up occupied", () => {
  const cfg = config({ presetSquares: [[0, 0], [2, 3]] });
  const taken = Object.values(solve(cfg, [..."KQRBNP"].map(k => at(k)))).map(String);
  assert.ok(taken.includes("0,0") && taken.includes("2,3"));
});

// Compares the solver with a plain try-everything search on random small
// boards. The generator is seeded, so a failure repeats.
test("agrees with a brute-force search on random puzzles", () => {
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
  for (let i = 0; i < 1200; i++) {
    const rows = 3 + rnd(2), cols = 3 + rnd(2);
    const squares = allSquares(rows, cols);
    for (let a = squares.length - 1; a > 0; a--) {
      const b = rnd(a + 1);
      [squares[a], squares[b]] = [squares[b], squares[a]];
    }
    const blocked = squares.splice(0, rnd(6));
    const presetSquares = i % 4 === 3 ? squares.slice(0, 1 + rnd(2)) : [];
    const cfg = config({ rows, cols, blocked, presetSquares, twoColour: i % 2 === 0 });
    const fixed = rnd(3);
    const pieces = Array.from({ length: 2 + rnd(3) }, (_, n) =>
      at("KQRBNP"[rnd(6)], n < fixed ? squares[2 + n] : null, cfg.twoColour && rnd(2) ? "B" : "W"));

    const found = solve(cfg, pieces);
    const label = JSON.stringify({ cfg, pieces, found });
    if (found) assert.ok(isValid(cfg, pieces, found), `invalid solution: ${label}`);
    else assert.equal(bruteForce(cfg, pieces), null, `missed a solution: ${label}`);
  }
});

// Puzzles shown on chesspeace.app, which says each has exactly one solution.
// "." is an open square, "#" is blocked, "o" a preset. A letter is a piece the
// puzzle starts with. White pieces are upper case and black are lower case.
const OFFICIAL = [
  { name: "Classic 5×5 Easy #1",      board: "....# .R### ..### Q###. ...B.", tray: "KNP",
    answer: "B43 K03 N44 P42 Q30 R11" },
  { name: "Classic 6×6 daily, Hard",  board: "Q##### .##### .##.## ...... .####. .#####", tray: "KRBNP",
    answer: "B33 K31 N34 P23 Q00 R45" },
  { name: "Multiples 5×5 Easy #1",    board: "##Q#. ...#B ..... ###.# ##.K#", tray: "PRR",
    answer: "B14 K43 P04 Q02 R10 R21" },
  { name: "Two-Colour 5×6 Hard #1",   board: "###.p ##..# #...# q.... ..##. .####", tray: "KrBN", twoColour: true,
    answer: "B23 K22 N44 p04 q30 r40" },
  { name: "Islands 6×6 Hard #1",      board: "#.#### Q..### ..#### ..#### #.##.# ##....", tray: "KRBNP",
    answer: "B54 K52 N55 P44 Q10 R31" },
  { name: "Presets 5×6 Easy #1",      board: ".o.o. ..o.# o.### ..### ..### .o.##", tray: "KQRBNP",
    answer: "B04 K51 N03 P01 Q20 R12" },
];

for (const { name, board, tray, answer, twoColour = false } of OFFICIAL) {
  test(`solves the official ${name}`, () => {
    const grid = board.split(" ");
    const squares = allSquares(grid.length, grid[0].length);
    const where = (test) => squares.filter(([r, c]) => test(grid[r][c]));
    const piece = (ch, pos = null) => at(ch.toUpperCase(), pos, ch === ch.toUpperCase() ? "W" : "B");
    const cfg = config({
      rows: grid.length, cols: grid[0].length, twoColour,
      blocked: where(ch => ch === "#"), presetSquares: where(ch => ch === "o"),
    });
    const pieces = [
      ...where(ch => /[KQRBNP]/i.test(ch)).map(([r, c]) => piece(grid[r][c], [r, c])),
      ...[...tray].map(ch => piece(ch)),
    ];
    const found = solve(cfg, pieces);
    assert.ok(found, "no solution found");
    const shown = pieces.map((p, i) =>
      (p.colour === "W" ? p.kind : p.kind.toLowerCase()) + found[i].join("")).sort().join(" ");
    assert.equal(shown, answer);
  });
}

// ── Independent reference, written without the engine's code ────
function allSquares(rows, cols) {
  return Array.from({ length: rows * cols }, (_, i) => [Math.floor(i / cols), i % cols]);
}

// `inTheWay` holds every blocked or occupied square.
function attacks(piece, from, to, inTheWay) {
  const dr = to[0] - from[0], dc = to[1] - from[1], a = Math.abs(dr), b = Math.abs(dc);
  if (piece.kind === "K") return Math.max(a, b) === 1;
  if (piece.kind === "N") return a * b === 2;
  if (piece.kind === "P") return dr === (piece.colour === "B" ? 1 : -1) && b === 1;
  const straight = (a === 0) !== (b === 0), diagonal = a === b && a > 0;
  if (!(straight && "RQ".includes(piece.kind)) && !(diagonal && "BQ".includes(piece.kind))) return false;
  for (let i = 1; i < Math.max(a, b); i++)
    if (inTheWay.has(String([from[0] + i * Math.sign(dr), from[1] + i * Math.sign(dc)]))) return false;
  return true;
}

function isValid(cfg, pieces, solution) {
  const blocked = new Set(cfg.blocked.map(String));
  const pos = pieces.map((_, i) => solution[i]);
  const taken = new Set(pos.map(String));
  if (taken.size !== pos.length || pos.some(p => blocked.has(String(p)))) return false;
  if (pieces.some((p, i) => p.fixedPos && String(p.fixedPos) !== String(pos[i]))) return false;
  if (cfg.presetSquares.some(p => !taken.has(String(p)))) return false;
  const inTheWay = new Set([...blocked, ...taken]);
  return !pieces.some((p, i) => pieces.some((q, j) =>
    i !== j && !(cfg.twoColour && p.colour === q.colour) && attacks(p, pos[i], pos[j], inTheWay)));
}

function bruteForce(cfg, pieces, pos = pieces.map(p => p.fixedPos)) {
  const next = pos.findIndex(p => p === null);
  if (next === -1) return isValid(cfg, pieces, pos) ? pos : null;
  const taken = new Set([...cfg.blocked, ...pos.filter(Boolean)].map(String));
  for (const square of allSquares(cfg.rows, cfg.cols)) {
    if (taken.has(String(square))) continue;
    const found = bruteForce(cfg, pieces, pos.with(next, square));
    if (found) return found;
  }
  return null;
}
