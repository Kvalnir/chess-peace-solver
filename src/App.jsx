import { useState, useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import { reducer, initialState, toSolverInput } from "./state/puzzle.js";
import Board from "./components/Board.jsx";
import Controls from "./components/Controls.jsx";
import StagingTray from "./components/StagingTray.jsx";
import ModeTabs from "./components/ModeTabs.jsx";
import StatusLine from "./components/StatusLine.jsx";
import Icon from "./art/Icon.jsx";
import Sea from "./art/Sea.jsx";
import { PieceSprite } from "./art/Pieces.jsx";

const MODES = ["Classic", "Multiples", "Two-Colour", "Islands", "Presets"];

// Each hint fits on one line at 320px, the same height as a solve result, so
// the board doesn't move when one replaces the other.
const MODE_HINTS = {
  Classic:       "One of each piece. The tray starts with all six.",
  Multiples:     "Some pieces repeat. Set how many in the tray.",
  "Two-Colour":  "Only opposite colours threaten each other.",
  Islands:       "Block squares to form islands. Knights can cross.",
  Presets:       "Mark the squares that must hold a piece.",
};

const SIZES = [4, 5, 6];

// ── Theme switcher ──────────────────────────────────────────────
// Cycle order shown on the header button: dark → light → system → dark.
const THEME_NEXT  = { dark: "light", light: "system", system: "dark" };
const THEME_LABEL = { dark: "Dark", light: "Light", system: "System" };
// The colour of the sea in each theme, as --sea in index.css
const THEME_BG    = { dark: "#12304a", light: "#8fc3cf" };

const getStoredTheme = () => {
  try {
    const t = localStorage.getItem("theme");
    return t in THEME_NEXT ? t : "system";
  } catch { return "system"; }
};

export default function App() {
  // Board, tray and undo history — every rule about them is in state/puzzle.js
  const [{ puzzle, past, future }, dispatch] = useReducer(reducer, undefined, initialState);
  const { cells, staged, boardRows, boardCols, mode } = puzzle;

  const [selectedKind, setSelectedKind] = useState("Q");
  const [chosenColour, setChosenColour] = useState("W");
  // Default tool is "block" — configure the board before placing pieces
  const [chosenTool, setChosenTool] = useState("block");
  const [trayMode, setTrayMode] = useState("add");

  // The Preset tool and the Black colour each have a control in one mode only.
  // Outside it they fall back, so a selection is never stuck out of sight.
  const activeTool     = chosenTool === "preset" && mode !== "Presets" ? "block" : chosenTool;
  const selectedColour = mode === "Two-Colour" ? chosenColour : "W";

  const [solving, setSolving] = useState(false);
  // The last outcome, with the puzzle it was for. It only shows while that is
  // still the puzzle on screen, so a solution can't land on a changed board.
  const [result, setResult] = useState(null);
  const shown = result?.puzzle === puzzle ? result : null;

  const [theme, setTheme] = useState(getStoredTheme);

  // ── Solver worker ─────────────────────────────────────────────
  const workerRef = useRef(null);
  // The solve in flight, or null: its id, start time, puzzle and pieces array.
  // Solution indices map into that array, never into a rebuilt one.
  const jobRef    = useRef(null);
  const nextIdRef = useRef(0);

  const finishJob = useCallback((outcome) => {
    const { puzzle: solved, pieces } = jobRef.current;
    jobRef.current = null;
    setSolving(false);
    setResult({ ...outcome, puzzle: solved, pieces });
  }, []);

  const stopWorker = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  // The running worker, or a new one. A cancelled or failed worker is dropped
  // rather than reused, so the next solve always starts from a working one.
  const getWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    const w = new Worker(
      new URL("./solver/worker.js", import.meta.url),
      { type: "module" }
    );
    w.onmessage = ({ data }) => {
      const job = jobRef.current;
      // Ignore responses from solves that were superseded or cancelled.
      if (data.requestId !== job?.id) return;
      const time = Math.round(performance.now() - job.start);
      if (data.error)
        finishJob({ kind: "warning", text: `Solver error: ${data.error}` });
      else if (data.solution)
        finishJob({ kind: "success", text: "At peace", time, solution: data.solution });
      else if (data.fixedConflict)
        finishJob({ kind: "failure", text: "Pieces on the board attack each other.", time });
      else
        finishJob({ kind: "failure", text: "No valid arrangement exists.", time });
    };
    // Also fires if the script itself can't load. With no solve waiting there's
    // nothing to report yet: the next Solve tries again with a fresh worker.
    w.onerror = () => {
      if (workerRef.current !== w) return;
      stopWorker();
      if (jobRef.current)
        finishJob({ kind: "warning", text: "Solver failed. Reload the page and try again." });
    };
    workerRef.current = w;
    return w;
  }, [finishJob, stopWorker]);

  // Start it early so the first solve doesn't wait for the script.
  useEffect(() => {
    getWorker();
    return stopWorker;
  }, [getWorker, stopWorker]);

  // Terminating is the only way to stop a busy worker.
  const cancelJob = useCallback(() => {
    if (!jobRef.current) return;
    jobRef.current = null;
    stopWorker();
    setSolving(false);
  }, [stopWorker]);

  // Any change to the puzzle drops its result and whatever solve is running.
  useEffect(() => {
    cancelJob();
    setResult(null);
  }, [puzzle, cancelJob]);

  // ── Undo / redo ───────────────────────────────────────────────
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);

  useEffect(() => {
    const onKey = (e) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === "z")      { e.preventDefault(); (e.shiftKey ? redo : undo)(); }
      else if (key === "y") { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // ── Theme: apply choice, persist, keep PWA status-bar colour in sync ──
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    try { localStorage.setItem("theme", theme); } catch { /* ignore */ }

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const syncMeta = () => {
      const dark = theme === "dark" || (theme === "system" && mq.matches);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", dark ? THEME_BG.dark : THEME_BG.light);
    };
    syncMeta();
    // Only the System choice needs to react to OS changes (CSS handles the rest).
    if (theme === "system") {
      mq.addEventListener("change", syncMeta);
      return () => mq.removeEventListener("change", syncMeta);
    }
  }, [theme]);

  const cycleTheme = useCallback(() => setTheme(t => THEME_NEXT[t]), []);

  // ── Edits ─────────────────────────────────────────────────────
  // Changing the columns sets the rows to match; most puzzles are square.
  const handleColsChange = useCallback((n) => dispatch({ type: "resize", rows: n, cols: n }), []);
  const handleRowsChange = useCallback(
    (n) => dispatch({ type: "resize", rows: n, cols: boardCols }),
    [boardCols]
  );
  const handleModeChange = useCallback((m) => dispatch({ type: "mode", mode: m }), []);

  const handleCellAction = useCallback((r, c, action, stroke, continuing) => {
    // Clears a displayed solution even when the square itself doesn't change.
    setResult(null);
    dispatch({
      type: "paint", r, c, action, stroke, continuing,
      kind: selectedKind, colour: selectedColour,
    });
  }, [selectedKind, selectedColour]);

  const handleTrayClick = useCallback(
    (kind, colour) => dispatch({ type: "tray", op: trayMode, kind, colour }),
    [trayMode]
  );
  // Empty the staging tray without touching the board or board setup.
  const handleClearStaged = useCallback(() => dispatch({ type: "clearTray" }), []);

  const stagedCounts = useMemo(() => {
    const counts = {};
    for (const { kind, colour } of staged) {
      const k = `${colour}${kind}`;
      counts[k] = (counts[k] || 0) + 1;
    }
    return counts;
  }, [staged]);

  // Clears the board, refills the tray and returns to the Block tool, since
  // board setup comes first.
  const handleReset = useCallback(() => {
    cancelJob();
    setResult(null);
    dispatch({ type: "reset" });
    setChosenTool("block");
  }, [cancelJob]);

  // ── Solve / Cancel ────────────────────────────────────────────
  const handleSolve = useCallback(() => {
    if (jobRef.current) {
      // The button doubles as Cancel while a solve is running
      cancelJob();
      setResult({ kind: "warning", text: "Solve cancelled.", puzzle });
      return;
    }
    const { boardConfig, pieces } = toSolverInput(puzzle);
    if (pieces.length === 0) {
      setResult({ kind: "warning", text: "Add pieces to the staging tray first.", puzzle });
      return;
    }
    const id = ++nextIdRef.current;
    jobRef.current = { id, puzzle, pieces, start: performance.now() };
    setSolving(true);
    setResult(null);
    getWorker().postMessage({ boardConfig, pieces, requestId: id });
  }, [puzzle, cancelJob, getWorker]);

  // ── What the board shows ──────────────────────────────────────
  const blocked = useMemo(
    () => new Set(Object.keys(cells).filter((key) => cells[key].type === "blocked")),
    [cells]
  );

  // The pieces the solver placed; `order` staggers their arrival. The ones
  // you placed are in the solution too, but they are on the board already.
  const solutionMap = useMemo(() => {
    const map = {};
    if (!shown?.solution) return map;
    let order = 0;
    for (const [idx, pos] of Object.entries(shown.solution)) {
      const { kind, colour, fixedPos } = shown.pieces[Number(idx)];
      if (!fixedPos) map[`${pos[0]},${pos[1]}`] = { kind, colour, order: order++ };
    }
    return map;
  }, [shown]);

  return (
    <div className="app">
      <PieceSprite />
      <Sea rows={boardRows} cols={boardCols} blocked={blocked} />

      {/* These two halves sit side by side in a landscape window. In a portrait
          one they dissolve and their parts stack in a single column, with the
          status line above the board: see index.css. */}
      <div className="at-sea">
        <header className="app-header">
          <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} width="40" height="40" alt="" />
          <h1>Chess Peace <span className="sr-only">Solver</span></h1>
          <button
            className="theme-toggle"
            onClick={cycleTheme}
            title={`Theme: ${THEME_LABEL[theme]} (tap for ${THEME_LABEL[THEME_NEXT[theme]]})`}
            aria-label={`Theme: ${THEME_LABEL[theme]}. Tap to switch to ${THEME_LABEL[THEME_NEXT[theme]]}.`}
          >
            <Icon name={theme} />
          </button>
        </header>

        <ModeTabs modes={MODES} active={mode} onChange={handleModeChange} />

        {/* The board takes every pixel the deck below doesn't need. */}
        <main className="stage">
          <div className="board-area" style={{ "--board-rows": boardRows }}>
            <Board
              boardRows={boardRows}
              boardCols={boardCols}
              cells={cells}
              blocked={blocked}
              solutionMap={solutionMap}
              activeTool={activeTool}
              onCellAction={handleCellAction}
            />
          </div>
        </main>
      </div>

      <div className="ashore">
        <StatusLine hint={MODE_HINTS[mode]} result={shown} />

        <div className="deck">
          <Controls
            activeTool={activeTool}
            onToolChange={setChosenTool}
            selectedKind={selectedKind}
            selectedColour={selectedColour}
            onKindChange={setSelectedKind}
            onColourChange={setChosenColour}
            mode={mode}
            sizes={SIZES}
            boardCols={boardCols}
            boardRows={boardRows}
            onColsChange={handleColsChange}
            onRowsChange={handleRowsChange}
            onUndo={undo}
            onRedo={redo}
            canUndo={past.length > 0}
            canRedo={future.length > 0}
          />

          <StagingTray
            stagedCounts={stagedCounts}
            trayMode={trayMode}
            onTrayModeChange={setTrayMode}
            onPieceClick={handleTrayClick}
            onClear={handleClearStaged}
            colours={mode === "Two-Colour" ? ["W", "B"] : ["W"]}
          />

          <div className="action-row">
            <button className={`btn-solve${solving ? " solving" : ""}`} onClick={handleSolve}>
              {solving ? <><span className="spinner" aria-hidden="true" />Cancel</> : "Solve"}
            </button>
            <button className="btn-reset" onClick={handleReset}>Reset</button>
          </div>
        </div>
      </div>
    </div>
  );
}
