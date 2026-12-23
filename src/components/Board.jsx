import { useRef, useCallback, useState } from "react";
import { PIECE_SYMBOLS, PIECE_NAMES } from "../solver/engine.js";

const ARROWS = {
  ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
};

// How far apart, in pixels, a drag is sampled. Half the smallest square.
const DRAG_STEP = 12;

const pieceName = ({ kind, colour }) =>
  `${colour === "B" ? "black" : "white"} ${PIECE_NAMES[kind].toLowerCase()}`;

export default function Board({
  boardRows, boardCols, cells, solutionMap,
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
    const what =
      sol                      ? pieceName(sol) :
      cell?.type === "fixed"   ? pieceName(cell) :
      cell?.type === "blocked" ? "blocked" :
      cell?.type === "preset"  ? "preset" : "empty";
    return `${String.fromCharCode(65 + c)}${boardRows - r}, ${what}`;
  };

  const isBlocked = (r, c) =>
    r >= 0 && r < boardRows && c >= 0 && c < boardCols &&
    cells[`${r},${c}`]?.type === "blocked";

  const renderCell = (r, c) => {
    const cellKey  = `${r},${c}`;
    const cellData = cells[cellKey];
    const solPiece = solutionMap[cellKey];
    const isLight  = (r + c) % 2 === 0;
    let cls = `board-cell ${isLight ? "light" : "dark"}`;
    let content = null;

    if (cellData?.type === "blocked") {
      cls += " blocked";
      // Fill the grid gap toward neighbouring blocked cells so a connected
      // blocked region reads as one solid mass instead of separate squares.
      const fills = [];
      if (isBlocked(r - 1, c)) fills.push(<div key="t" className="blk-fill blk-t" />);
      if (isBlocked(r + 1, c)) fills.push(<div key="b" className="blk-fill blk-b" />);
      if (isBlocked(r, c - 1)) fills.push(<div key="l" className="blk-fill blk-l" />);
      if (isBlocked(r, c + 1)) fills.push(<div key="r" className="blk-fill blk-r" />);
      content = fills.length ? <>{fills}</> : null;

    } else {
      // Teal boundary lines outlining each island of accessible squares:
      // drawn on sides adjacent to a blocked cell.
      const edges = [];
      if (isBlocked(r - 1, c)) edges.push(<div key="t" className="bnd bnd-t" />);
      if (isBlocked(r + 1, c)) edges.push(<div key="b" className="bnd bnd-b" />);
      if (isBlocked(r, c - 1)) edges.push(<div key="l" className="bnd bnd-l" />);
      if (isBlocked(r, c + 1)) edges.push(<div key="r" className="bnd bnd-r" />);

      let glyph = null;
      if (solPiece) {
        cls += ` solution-piece${solPiece.colour === "B" ? " black" : ""}`;
        glyph = <span className="piece-glyph" aria-hidden="true">{PIECE_SYMBOLS[solPiece.colour + solPiece.kind]}</span>;
      } else if (cellData?.type === "preset") {
        cls += " preset";
      } else if (cellData?.type === "fixed") {
        cls += ` fixed-piece${cellData.colour === "B" ? " black" : ""}`;
        glyph = <span className="piece-glyph" aria-hidden="true">{PIECE_SYMBOLS[cellData.colour + cellData.kind]}</span>;
      }
      content = <>{edges}{glyph}</>;
    }

    // --d staggers the solution reveal piece by piece (capped so large
    // boards never feel sluggish)
    const style = solPiece
      ? { "--d": `${Math.min(solPiece.order * 45, 540)}ms` }
      : undefined;

    return (
      <div
        key={cellKey}
        className={cls}
        data-row={r}
        data-col={c}
        role="gridcell"
        aria-label={describe(r, c)}
        tabIndex={r === cursorRow && c === cursorCol ? 0 : -1}
        onFocus={() => setCursor([r, c])}
        style={style}
      >
        {content}
      </div>
    );
  };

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
      {Array.from({ length: boardRows }, (_, r) => (
        <div key={r} role="row" className="board-row">
          {Array.from({ length: boardCols }, (_, c) => renderCell(r, c))}
        </div>
      ))}
    </div>
  );
}
