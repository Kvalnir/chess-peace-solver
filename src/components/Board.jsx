import { useRef, useCallback, useMemo, useState } from "react";
import { PIECE_NAMES } from "../solver/engine.js";
import BoardArt from "../art/BoardArt.jsx";

const ARROWS = {
  ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
};

// How far apart, in pixels, a drag is sampled. Half the smallest square.
const DRAG_STEP = 12;

const pieceName = ({ kind, colour }) =>
  `${colour === "B" ? "black" : "white"} ${PIECE_NAMES[kind].toLowerCase()}`;

export default function Board({
  boardRows, boardCols, cells, blocked, solutionMap,
  activeTool, onCellAction,
}) {
  const gridRef   = useRef(null);
  const paintRef  = useRef(null);
  const strokeRef = useRef(0);

  // The one square Tab lands on; arrow keys move it. Clamped when rendering,
  // so shrinking the board can't leave it out of reach.
  const [cursor, setCursor] = useState([0, 0]);
  const cursorRow = Math.min(cursor[0], boardRows - 1);
  const cursorCol = Math.min(cursor[1], boardCols - 1);

  // What the active tool does to this square. The answer is fixed for a whole
  // drag: one that starts by blocking blocks, one that starts on a blocked
  // square only unblocks.
  const getAction = useCallback((r, c) => {
    const type = cells[`${r},${c}`]?.type;
    switch (activeTool) {
      case "erase":  return "erase";
      case "block":  return type === "blocked" ? "unblock" : "block";
      case "preset":
        // Can only mark empty squares as preset
        if (type === "fixed" || type === "blocked") return null;
        return type === "preset" ? "unpreset" : "preset";
      default:       // "place"
        if (type === "blocked") return null;
        return type === "fixed" ? "remove" : "place";
    }
  }, [activeTool, cells]);

  const getCellAt = useCallback((x, y) => {
    const el   = document.elementFromPoint(x, y);
    const cell = el?.closest?.("[data-row]");
    if (!cell) return null;
    return { r: parseInt(cell.dataset.row, 10), c: parseInt(cell.dataset.col, 10) };
  }, []);

  const handlePointerDown = useCallback((e) => {
    // Primary button and first finger only: a right-click shouldn't paint.
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    const cell = getCellAt(e.clientX, e.clientY);
    if (!cell) return;
    gridRef.current?.setPointerCapture(e.pointerId);
    const { r, c } = cell;
    const action = getAction(r, c);
    if (!action) return;
    // Every square of a drag carries the same stroke id, so it undoes as one.
    const stroke = ++strokeRef.current;
    paintRef.current = {
      action, stroke, visited: new Set([`${r},${c}`]), x: e.clientX, y: e.clientY,
    };
    onCellAction(r, c, action, stroke, false);
  }, [getCellAt, getAction, onCellAction]);

  const handlePointerMove = useCallback((e) => {
    const drag = paintRef.current;
    if (!drag || !e.isPrimary) return;
    // A quick drag jumps several squares between events, so check every square
    // on the way from the last point, not just the one it landed on.
    const { action, stroke, visited, x, y } = drag;
    const dx = e.clientX - x, dy = e.clientY - y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / DRAG_STEP));
    drag.x = e.clientX;
    drag.y = e.clientY;
    for (let i = 1; i <= steps; i++) {
      const cell = getCellAt(x + dx * i / steps, y + dy * i / steps);
      if (!cell) continue;
      const { r, c } = cell;
      const key = `${r},${c}`;
      if (visited.has(key)) continue;
      visited.add(key);
      onCellAction(r, c, action, stroke, true);
    }
  }, [getCellAt, onCellAction]);

  const handlePointerUp = useCallback((e) => {
    if (e.isPrimary) paintRef.current = null;
  }, []);

  // Arrows move between squares; Enter or Space is a tap.
  const handleKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const step = ARROWS[e.key];
    if (step) {
      e.preventDefault();
      const r = Math.max(0, Math.min(boardRows - 1, cursorRow + step[0]));
      const c = Math.max(0, Math.min(boardCols - 1, cursorCol + step[1]));
      setCursor([r, c]);
      gridRef.current?.querySelector(`[data-row="${r}"][data-col="${c}"]`)?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (e.repeat) return;
      const action = getAction(cursorRow, cursorCol);
      if (action) onCellAction(cursorRow, cursorCol, action, ++strokeRef.current, false);
    }
  };

  const describe = (r, c) => {
    const cell = cells[`${r},${c}`];
    const sol  = solutionMap[`${r},${c}`];
    const piece =
      sol                    ? pieceName(sol) :
      cell?.type === "fixed" ? `${pieceName(cell)}, placed by you` : null;
    const what =
      piece                    ? piece + (cell?.type === "preset" || cell?.hadPreset ? ", on a preset" : "") :
      cell?.type === "blocked" ? "blocked" :
      cell?.type === "preset"  ? "preset" : "empty";
    return `${String.fromCharCode(65 + c)}${boardRows - r}, ${what}`;
  };

  const { pieces, presets } = useMemo(() => {
    const pieces = [], presets = [];
    for (const [key, cell] of Object.entries(cells)) {
      const [r, c] = key.split(",").map(Number);
      // A piece you put on a preset stands on its stone; water covers it.
      if (cell.type === "preset" || (cell.type === "fixed" && cell.hadPreset)) presets.push([r, c]);
      if (cell.type === "fixed")
        pieces.push({ r, c, kind: cell.kind, colour: cell.colour, mine: true, order: 0 });
    }
    for (const [key, piece] of Object.entries(solutionMap)) {
      const [r, c] = key.split(",").map(Number);
      pieces.push({ r, c, ...piece });
    }
    return { pieces, presets };
  }, [cells, solutionMap]);

  return (
    <div
      ref={gridRef}
      className="board-grid"
      role="grid"
      aria-label="Board"
      style={{
        "--board-cols": boardCols,
        "--board-rows": boardRows,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
    >
      <BoardArt
        rows={boardRows} cols={boardCols}
        blocked={blocked} pieces={pieces} presets={presets}
      />
      {Array.from({ length: boardRows }, (_, r) => (
        <div key={r} role="row" className="board-row">
          {Array.from({ length: boardCols }, (_, c) => (
            <div
              key={c}
              className="board-cell"
              data-row={r}
              data-col={c}
              role="gridcell"
              aria-label={describe(r, c)}
              tabIndex={r === cursorRow && c === cursorCol ? 0 : -1}
              onFocus={() => setCursor([r, c])}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
