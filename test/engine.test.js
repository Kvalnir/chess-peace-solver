import { test } from "node:test";
import assert from "node:assert/strict";
import { solve, hasFixedConflict } from "../src/solver/engine.js";

const at = (kind, fixedPos = null, colour = "W") => ({ kind, colour, fixedPos });
const config = (over = {}) => ({
  rows: 5, cols: 5, blocked: [], islandsMode: false, twoColour: false, presetSquares: [], ...over,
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
    const cfg = config({ rows, cols, blocked, presetSquares, twoColour: i % 4 === 1, islandsMode: i % 4 === 2 });
    const fixed = rnd(3);
    const pieces = Array.from({ length: 2 + rnd(3) }, (_, n) =>
      at("KQRBNP"[rnd(6)], n < fixed ? squares[2 + n] : null, cfg.twoColour && rnd(2) ? "B" : "W"));

    const found = solve(cfg, pieces);
    const label = JSON.stringify({ cfg, pieces, found });
    if (found) assert.ok(isValid(cfg, pieces, found), `invalid solution: ${label}`);
    else assert.equal(bruteForce(cfg, pieces), null, `missed a solution: ${label}`);
  }
});

// ── Independent reference, written without the engine's code ────
function allSquares(rows, cols) {
  return Array.from({ length: rows * cols }, (_, i) => [Math.floor(i / cols), i % cols]);
}

function islandOf(cfg, start, blocked) {
  const seen = new Set([String(start)]), stack = [start];
  while (stack.length) {
    const [r, c] = stack.pop();
    for (const n of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (n[0] < 0 || n[1] < 0 || n[0] >= cfg.rows || n[1] >= cfg.cols) continue;
      if (blocked.has(String(n)) || seen.has(String(n))) continue;
      seen.add(String(n)); stack.push(n);
    }
  }
  return seen;
}

function attacks(cfg, piece, from, to, blocked) {
  if (cfg.islandsMode && !islandOf(cfg, from, blocked).has(String(to))) return false;
  const dr = to[0] - from[0], dc = to[1] - from[1], a = Math.abs(dr), b = Math.abs(dc);
  if (piece.kind === "K") return Math.max(a, b) === 1;
  if (piece.kind === "N") return a * b === 2;
  if (piece.kind === "P") return dr === (piece.colour === "B" ? 1 : -1) && b === 1;
  const straight = (a === 0) !== (b === 0), diagonal = a === b && a > 0;
  if (!(straight && "RQ".includes(piece.kind)) && !(diagonal && "BQ".includes(piece.kind))) return false;
  for (let i = 1; i < Math.max(a, b); i++)
    if (blocked.has(String([from[0] + i * Math.sign(dr), from[1] + i * Math.sign(dc)]))) return false;
  return true;
}

function isValid(cfg, pieces, solution) {
  const blocked = new Set(cfg.blocked.map(String));
  const pos = pieces.map((_, i) => solution[i]);
  const taken = new Set(pos.map(String));
  if (taken.size !== pos.length || pos.some(p => blocked.has(String(p)))) return false;
  if (pieces.some((p, i) => p.fixedPos && String(p.fixedPos) !== String(pos[i]))) return false;
  if (cfg.presetSquares.some(p => !taken.has(String(p)))) return false;
  return !pieces.some((p, i) => pieces.some((q, j) =>
    i !== j && !(cfg.twoColour && p.colour === q.colour) && attacks(cfg, p, pos[i], pos[j], blocked)));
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
