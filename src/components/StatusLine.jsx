/**
 * StatusLine
 * Shows the mode hint normally, and the solve result when there is one.
 * Sharing one fixed space keeps the result from pushing the board around.
 *
 * The <p> itself is never remounted, so it stays a live region that announces
 * the result; only the text inside is keyed, to fade in.
 */
export default function StatusLine({ hint, result }) {
  const time = result?.time != null && `${result.time} ms`;
  return (
    <p className={`status-line${result ? ` ${result.kind}` : ""}`} role="status">
      <span className="status-text" key={result ? result.text : hint}>
        {result ? result.text : hint}
      </span>
      {time && (
        <span className="status-time">{result.solution ? `Solved in ${time}` : time}</span>
      )}
    </p>
  );
}
