import { PIECE_NAMES, ALL_KINDS } from "../solver/engine.js";
import { Piece } from "../art/Pieces.jsx";
import Icon from "../art/Icon.jsx";

const TRAY_MODES = [
  { value: "add", label: "Tap pieces to add them to the tray" },
  { value: "sub", label: "Tap pieces to remove them from the tray" },
];

/**
 * StagingTray
 * The pieces waiting for the solver, standing on a shelf: one shelf, or one
 * for each side in Two-Colour mode. A kind with none waiting is a ghost. The
 * add, remove and empty buttons are at the end, shared by both shelves.
 */
export default function StagingTray({
  stagedCounts, trayMode, onTrayModeChange, onPieceClick, onClear, colours,
}) {
  const hasStaged = Object.values(stagedCounts).some((c) => c > 0);

  return (
    <div className="tray" role="group" aria-label="Staging tray">
      <div className="shelves">
        {colours.map((colour) => (
          <div key={colour} className="shelf">
            {ALL_KINDS.map((kind) => {
              const count = stagedCounts[colour + kind] || 0;
              return (
                <button
                  key={kind}
                  className={`tray-piece${count ? "" : " none"}`}
                  onClick={() => onPieceClick(kind, colour)}
                  aria-label={`${colour === "B" ? "Black" : "White"} ${PIECE_NAMES[kind]}: ${count} in the tray`}
                >
                  <Piece kind={kind} colour={colour} />
                  <span className="count" aria-hidden="true">{count}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="track tray-tools">
        {TRAY_MODES.map(({ value, label }) => (
          <button
            key={value}
            className={`seg${trayMode === value ? " active" : ""}`}
            onClick={() => onTrayModeChange(value)}
            title={label}
            aria-label={label}
            aria-pressed={trayMode === value}
          ><Icon name={value} /></button>
        ))}
        <button
          className="seg"
          onClick={onClear}
          disabled={!hasStaged}
          title="Empty the tray"
          aria-label="Empty the staging tray"
        ><Icon name="clear" /></button>
      </div>
    </div>
  );
}
