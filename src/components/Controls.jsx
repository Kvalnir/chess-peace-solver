import { PIECE_NAMES, ALL_KINDS } from "../solver/engine.js";
import { Piece } from "../art/Pieces.jsx";
import Icon from "../art/Icon.jsx";

const COLOURS = [
  { colour: "W", label: "White" },
  { colour: "B", label: "Black" },
];

const SizePicker = ({ label, name, sizes, value, onChange }) => (
  <div className="size-picker">
    <span className="mini-label">{label}</span>
    <div className="track" role="group" aria-label={name}>
      {sizes.map((n) => (
        <button
          key={n}
          className={`seg${value === n ? " active" : ""}`}
          onClick={() => onChange(n)}
          aria-label={`${n} ${name.toLowerCase()}`}
          aria-pressed={value === n}
        >{n}</button>
      ))}
    </div>
  </div>
);

/**
 * Controls
 * The top of the control deck: board size, click tool, and — only while the
 * Place tool is active — the piece the tool puts down. Each is a single row
 * so the board keeps as much height as possible; the piece row is hidden for
 * the other tools because it has no effect on them.
 */
export default function Controls({
  activeTool, onToolChange,
  selectedKind, selectedColour,
  onKindChange, onColourChange,
  mode,
  sizes, boardCols, boardRows, onColsChange, onRowsChange,
  onUndo, onRedo, canUndo, canRedo,
}) {
  // The Preset tool only appears in Presets mode
  const tools = [
    { id: "place", label: "Place" },
    { id: "block", label: "Block" },
    ...(mode === "Presets" ? [{ id: "preset", label: "Preset" }] : []),
    { id: "erase", label: "Erase" },
  ];

  return (
    <>
      {/* ── Board size ── */}
      <div className="size-row">
        <SizePicker label="Cols" name="Columns" sizes={sizes} value={boardCols} onChange={onColsChange} />
        <SizePicker label="Rows" name="Rows"    sizes={sizes} value={boardRows} onChange={onRowsChange} />
      </div>

      {/* ── Click tool ── */}
      <div className="tool-row">
        <div className={`track tools count-${tools.length}`} role="group" aria-label="Click tool">
          {tools.map(({ id, label }) => (
            <button
              key={id}
              className={`seg${activeTool === id ? " active" : ""}`}
              onClick={() => onToolChange(id)}
              aria-pressed={activeTool === id}
            >
              <Icon name={id} /><span>{label}</span>
            </button>
          ))}
        </div>

        {/* Undo and redo sit with the tools: they act on the board too. */}
        <button
          className="icon-btn"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo last edit"
        ><Icon name="undo" /></button>
        <button
          className="icon-btn"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo last undone edit"
        ><Icon name="redo" /></button>
      </div>

      {/* ── Piece to place (Place tool only) ── */}
      {activeTool === "place" && (
        <div className="piece-row">
          <div className="track pieces" role="group" aria-label="Piece to place">
            {ALL_KINDS.map((kind) => (
              <button
                key={kind}
                className={`seg${selectedKind === kind ? " active" : ""}`}
                onClick={() => onKindChange(kind)}
                title={PIECE_NAMES[kind]}
                aria-label={PIECE_NAMES[kind]}
                aria-pressed={selectedKind === kind}
              ><Piece kind={kind} colour={selectedColour} /></button>
            ))}
          </div>
          {/* Colour only matters for pieces placed by hand — the tray has its
              own row for each — and only Two-Colour mode has two sides. */}
          {mode === "Two-Colour" && (
            <div className="track pieces colours" role="group" aria-label="Piece colour">
              {COLOURS.map(({ colour, label }) => (
                <button
                  key={colour}
                  className={`seg${selectedColour === colour ? " active" : ""}`}
                  onClick={() => onColourChange(colour)}
                  title={label}
                  aria-label={label}
                  aria-pressed={selectedColour === colour}
                ><Piece kind="P" colour={colour} /></button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
