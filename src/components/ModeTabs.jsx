/** ModeTabs — button strip for choosing the active game mode. */
export default function ModeTabs({ modes, active, onChange }) {
  return (
    <div className="mode-tabs" role="group" aria-label="Game mode">
      {modes.map((mode) => (
        <button
          key={mode}
          aria-pressed={active === mode}
          className={`mode-tab${active === mode ? " active" : ""}`}
          onClick={() => onChange(mode)}
        >
          {/* The button fills the row's height for thumbs; this is the part you see */}
          <span>{mode}</span>
        </button>
      ))}
    </div>
  );
}
