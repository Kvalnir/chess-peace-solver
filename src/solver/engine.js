// ─────────────────────────────────────────────────────────────────────────────
// Chess Peace Solver Engine
//
// Rules, checked against the game itself (chesspeace.app):
// - Pieces attack as in chess. White pawns attack up the board, black down.
// - Sliding pieces stop at a blocked square and at the first piece in the way.
// - Knights jump over both.
// - In Two-Colour mode only opposite colours threaten each other. Either
//   colour still blocks a line.
// - Islands mode has no rule of its own. The gap stops sliding pieces, but a
//   knight can jump it, and squares that touch at a corner are still adjacent.
// ─────────────────────────────────────────────────────────────────────────────

export const PIECE_NAMES = {
  K: "King", Q: "Queen", R: "Rook",
  B: "Bishop", N: "Knight", P: "Pawn",
};

// ♟ is the only chess glyph that is also an emoji, and iOS, Android and
// Windows all draw it as one by default: a full-colour picture that ignores
// CSS `color` and doesn't match the other five. U+FE0E asks for the plain
// text glyph instead.
export const PIECE_SYMBOLS = {
  WK: "♔", WQ: "♕", WR: "♖", WB: "♗", WN: "♘", WP: "♙",
  BK: "♚", BQ: "♛", BR: "♜", BB: "♝", BN: "♞", BP: "♟\uFE0E",
};

export const PIECE_WEIGHTS = { Q: 6, R: 5, B: 4, K: 3, N: 2, P: 1 };

export const ALL_KINDS = ["K", "Q", "R", "B", "N", "P"];

const coordKey = (r, c) => (r << 4) | c;

const NO_SQUARES = [];

export class Board {
  constructor(rows, cols, blocked = [], twoColour = false) {
    this.rows       = rows;
    this.cols       = cols;
    this.twoColour  = twoColour;
    this.blockedSet = new Set(blocked.map(([r, c]) => coordKey(r, c)));

    this.accessible = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        if (!this.blockedSet.has(coordKey(r, c)))
          this.accessible.push([r, c]);

    this._precomputeLines();
  }

  _inBounds(r, c) { return r >= 0 && r < this.rows && c >= 0 && c < this.cols; }

  // For every pair of squares joined by an unbroken straight or diagonal line,
  // the squares in between. Pairs with a blocked square between are left out.
  _precomputeLines() {
    this.straight = new Map();
    this.diagonal = new Map();
    for (const [sr, sc] of this.accessible) {
      for (const [dr, dc] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]) {
        const lines = dr === 0 || dc === 0 ? this.straight : this.diagonal;
        const between = [];
        let r = sr + dr, c = sc + dc;
        while (this._inBounds(r, c) && !this.blockedSet.has(coordKey(r, c))) {
          lines.set(this._pairKey(sr, sc, r, c), [...between]);
          between.push(coordKey(r, c));
          r += dr; c += dc;
        }
      }
    }
  }

  _pairKey(r1, c1, r2, c2) { return (coordKey(r1, c1) << 8) | coordKey(r2, c2); }

  // The squares a piece's attack passes over to reach (r2, c2), or null if it
  // can't attack that square at all. The attack only lands if they're empty.
  attackPath(kind, colour, r1, c1, r2, c2) {
    const dr = Math.abs(r2 - r1), dc = Math.abs(c2 - c1);
    switch (kind) {
      case "K": return Math.max(dr, dc) === 1 ? NO_SQUARES : null;
      case "N": return dr * dc === 2 ? NO_SQUARES : null;
      case "P": return r2 === r1 + (colour === "B" ? 1 : -1) && dc === 1 ? NO_SQUARES : null;
      case "R": return this.straight.get(this._pairKey(r1, c1, r2, c2)) ?? null;
      case "B": return this.diagonal.get(this._pairKey(r1, c1, r2, c2)) ?? null;
      case "Q": {
        const key = this._pairKey(r1, c1, r2, c2);
        return this.straight.get(key) ?? this.diagonal.get(key) ?? null;
      }
      default: return null;
    }
  }

  // Whether pieces a and b, each { kind, colour, r, c }, are in each other's
  // line of attack, ignoring any piece in between.
  //
  // With one colour that settles it: whichever piece is first in line is
  // attacked instead, so a piece in between never helps.
  inLine(a, b) {
    if (this.twoColour && a.colour === b.colour) return false;
    return this.attackPath(a.kind, a.colour, a.r, a.c, b.r, b.c) !== null
        || this.attackPath(b.kind, b.colour, b.r, b.c, a.r, a.c) !== null;
  }

  // Two-Colour mode, where a piece in between can help. Returns the lines of
  // attack left open once `piece` joins `others`, given the `lines` open before
  // it, or null if it attacks or is attacked from a square where nothing fits
  // in between.
  openLines(lines, piece, others, occupied) {
    const here = coordKey(piece.r, piece.c);
    const open = lines.filter(({ path }) => !path.includes(here));
    for (const other of others) {
      if (other.colour === piece.colour) continue;
      for (const [from, to] of [[piece, other], [other, piece]]) {
        const path = this.attackPath(from.kind, from.colour, from.r, from.c, to.r, to.c);
        if (path === null || path.some(k => occupied.has(k))) continue;
        if (path.length === 0) return null;
        open.push({ colour: from.colour, path });
      }
    }
    return open;
  }
}

// An open line can still be shut by a shield, but only one of the attacker's
// own colour: any other piece there would be attacked itself. `left` counts the
// pieces still to be placed, per colour. False when they can't shut every line.
// Lines that share a square might share a shield, so those count once.
function canShield(lines, left) {
  const needed = { W: 0, B: 0 };
  const counted = { W: [], B: [] };
  for (const { colour, path } of lines) {
    const seen = counted[colour];
    if (path.some(k => seen.includes(k))) continue;
    seen.push(...path);
    if (++needed[colour] > left[colour]) return false;
  }
  return true;
}

const atFixedPos = (p) => ({ kind: p.kind, colour: p.colour, r: p.fixedPos[0], c: p.fixedPos[1] });

const countColours = (pieces) => {
  const left = { W: 0, B: 0 };
  for (const p of pieces) left[p.colour]++;
  return left;
};

const anyInLine = (board, placed) =>
  placed.some((a, i) => placed.slice(i + 1).some(b => board.inLine(a, b)));

// The open lines between pieces already on the board, or null as above.
function linesBetween(board, placed, occupied) {
  let lines = [];
  for (let i = 0; i < placed.length && lines; i++)
    lines = board.openLines(lines, placed[i], placed.slice(0, i), occupied);
  return lines;
}

function fixedPiecesClash(board, pieces) {
  const fixed = pieces.filter(p => p.fixedPos !== null).map(atFixedPos);
  if (!board.twoColour) return anyInLine(board, fixed);
  const lines = linesBetween(board, fixed, new Set(fixed.map(p => coordKey(p.r, p.c))));
  return !lines || !canShield(lines, countColours(pieces.filter(p => p.fixedPos === null)));
}

// True when pieces already fixed on the board attack each other and nothing
// left to place could change that.
export function hasFixedConflict({ rows, cols, blocked, twoColour }, pieces) {
  return fixedPiecesClash(new Board(rows, cols, blocked, twoColour), pieces);
}

// ── Solver ────────────────────────────────────────────────────────────────────
// boardConfig.presetSquares — if non-empty, every preset square must be occupied
// in the final solution, but pieces may be placed on any accessible square.
// Preset squares are tried first; branches where empty presets exceed pieces
// remaining are pruned immediately.

export function solve(boardConfig, pieces) {
  const { rows, cols, blocked, twoColour, presetSquares = [] } = boardConfig;
  const board = new Board(rows, cols, blocked, twoColour);

  if (pieces.length > board.accessible.length) return null;

  // The search below only tests the pieces it places, never fixed against fixed.
  if (fixedPiecesClash(board, pieces)) return null;

  if (!twoColour) return search(board, pieces, presetSquares, false);

  // Most boards that can be solved at all can be solved without shields, and
  // ruling them out prunes far more, so try that first. Fixed pieces already
  // in line with each other can't be solved that way.
  const fixed = pieces.filter(p => p.fixedPos !== null).map(atFixedPos);
  const needsShield = anyInLine(board, fixed);
  return (needsShield ? null : search(board, pieces, presetSquares, false))
      ?? search(board, pieces, presetSquares, true);
}

function search(board, pieces, presetSquares, allowShields) {
  const fixedIdx = [], freeIdx = [];
  for (let i = 0; i < pieces.length; i++)
    (pieces[i].fixedPos !== null ? fixedIdx : freeIdx).push(i);

  // Heavier pieces first to fail fast; kind+colour tiebreakers group identical
  // pieces together so the symmetry-breaking rule below can apply to them.
  freeIdx.sort((a, b) =>
    (PIECE_WEIGHTS[pieces[b].kind] || 0) - (PIECE_WEIGHTS[pieces[a].kind] || 0) ||
    (pieces[a].kind < pieces[b].kind ? -1 : pieces[a].kind > pieces[b].kind ? 1 : 0) ||
    (pieces[a].colour < pieces[b].colour ? -1 : pieces[a].colour > pieces[b].colour ? 1 : 0)
  );

  const fixedSquareKeys = new Set(fixedIdx.map(i => coordKey(...pieces[i].fixedPos)));

  const hasPresets = presetSquares.length > 0;
  // Presets already covered by a fixed piece are done, so only the rest count.
  const presetKeySet = hasPresets
    ? new Set(presetSquares.map(([r,c]) => coordKey(r,c)).filter(k => !fixedSquareKeys.has(k)))
    : null;
  const presetCount = hasPresets ? presetKeySet.size : 0;

  const available = board.accessible.filter(([r, c]) => !fixedSquareKeys.has(coordKey(r, c)));

  if (hasPresets) {
    available.sort((a, b) => {
      const aP = presetKeySet.has(coordKey(...a)) ? 0 : 1;
      const bP = presetKeySet.has(coordKey(...b)) ? 0 : 1;
      return aP - bP;
    });
  }

  let filledPresets = 0;

  // Every piece on the board so far, fixed ones first, and their squares.
  const placed = fixedIdx.map(i => atFixedPos(pieces[i]));
  const occupied = new Set(fixedSquareKeys);
  const positions = new Array(pieces.length);
  // available[] index chosen at each depth — drives the symmetry-breaking rule
  const availIdxAt = new Int16Array(freeIdx.length);
  let solution = null;

  // Pieces still to be placed, per colour
  const left = countColours(freeIdx.map(i => pieces[i]));

  // Lines of attack still open at each depth, when shields are allowed.
  const linesAt = [allowShields ? linesBetween(board, placed, occupied) : null];

  // Whether `piece`, about to join the ones in `placed`, can stay.
  function ok(piece, depth) {
    if (!allowShields) return !placed.some(other => board.inLine(piece, other));
    const lines = board.openLines(linesAt[depth], piece, placed, occupied);
    linesAt[depth + 1] = lines;
    return lines !== null && canShield(lines, left);
  }

  function backtrack(depth) {
    if (solution) return;
    if (hasPresets && (presetCount - filledPresets) > (freeIdx.length - depth)) return;
    if (depth === freeIdx.length) {
      const result = {};
      for (const fi of fixedIdx) result[fi] = pieces[fi].fixedPos;
      for (const pi of freeIdx)  result[pi] = positions[pi];
      solution = result;
      return;
    }
    const pieceIdx = freeIdx[depth];
    // Symmetry breaking: identical pieces are interchangeable, so force them
    // into increasing board order — any solution can be reordered to satisfy
    // this, and it prunes the (k!−1)/k! redundant permutations of k copies.
    let startIdx = 0;
    if (depth > 0) {
      const prev = pieces[freeIdx[depth - 1]];
      const cur  = pieces[pieceIdx];
      if (prev.kind === cur.kind && prev.colour === cur.colour)
        startIdx = availIdxAt[depth - 1] + 1;
    }
    for (let ai = startIdx; ai < available.length; ai++) {
      const [r, c] = available[ai];
      const k = coordKey(r,c);
      if (occupied.has(k)) continue;
      const { kind, colour } = pieces[pieceIdx];
      const piece = { kind, colour, r, c };
      left[colour]--;
      if (ok(piece, depth)) {
        placed.push(piece); occupied.add(k);
        const isPreset = hasPresets && presetKeySet.has(k);
        positions[pieceIdx] = [r, c];
        availIdxAt[depth] = ai;
        if (isPreset) filledPresets++;
        backtrack(depth+1);
        if (solution) return;
        if (isPreset) filledPresets--;
        placed.pop(); occupied.delete(k);
      }
      left[colour]++;
    }
  }

  backtrack(0);
  return solution;
}
