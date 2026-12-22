// ─────────────────────────────────────────────────────────────────────────────
// Solver Web Worker
// Runs in a separate thread so the board UI stays responsive during solve.
// ─────────────────────────────────────────────────────────────────────────────
import { solve, hasFixedConflict } from "./engine.js";

self.onmessage = ({ data }) => {
  const { boardConfig, pieces, requestId } = data;

  try {
    const solution = solve(boardConfig, pieces);
    // Says why there's no solution when the cause is on the board already.
    const fixedConflict = !solution && hasFixedConflict(boardConfig, pieces);
    self.postMessage({ requestId, solution, fixedConflict, error: null });
  } catch (err) {
    self.postMessage({ requestId, solution: null, error: err.message });
  }
};
