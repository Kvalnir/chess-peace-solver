// Interface icons: one 2.2px round line on a 24×24 square, in the colour of
// the text around them.
const ICONS = {
  place: (
    <path
      d="M12 3.2a3.8 3.8 0 0 1 2.3 6.8h1.2v2h-1.8c.2 2.8 1 4.7 2.8 6H18v2.8H6V18h1.5c1.8-1.3 2.6-3.2 2.8-6H8.5v-2h1.2A3.8 3.8 0 0 1 12 3.2Z"
      fill="currentColor" stroke="none"
    />
  ),
  block:  <path d="M2.5 7.5c3.2-3.4 6.3 3.4 9.5 0s6.3 3.4 9.5 0M2.5 12.5c3.2-3.4 6.3 3.4 9.5 0s6.3 3.4 9.5 0M2.5 17.5c3.2-3.4 6.3 3.4 9.5 0s6.3 3.4 9.5 0" />,
  preset: <path d="M3 12.6C2.8 7.4 6.9 3.8 12.3 3.8S21.2 7.2 21 12.4S17 20.2 11.9 20.2S3.2 17.2 3 12.6ZM8 12.4C8 9.8 9.7 8.2 12.2 8.2" />,
  erase:  <path d="M20.5 3.5L11 13M6 9.5l8.5 8.5M6 9.5l-3 4M8.8 12.3l-3 4M11.7 15.2l-3 4M14.5 18l-3 3.5" />,
  undo:   <path d="M8.5 4.5L4 9l4.5 4.5M4 9h9.5a5.7 5.7 0 0 1 0 11.4H9" />,
  redo:   <path d="M15.5 4.5L20 9l-4.5 4.5M20 9h-9.5a5.7 5.7 0 0 0 0 11.4H15" />,
  add:    <path d="M12 5v14M5 12h14" />,
  sub:    <path d="M5 12h14" />,
  clear:  <path d="M4 7h16M9.5 7V4h5v3M6.5 7l1 13.5h9l1-13.5M10.5 11v5.5M13.5 11v5.5" />,
  light: (
    <>
      <circle cx="12" cy="12" r="4.6" fill="currentColor" />
      <path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
    </>
  ),
  dark:   <path d="M20 14.5A8.6 8.6 0 1 1 10 3.6A7 7 0 0 0 20 14.5Z" fill="currentColor" />,
  system: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" />
    </>
  ),
};

export default function Icon({ name }) {
  return (
    <svg className={`icon icon-${name}`} viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}
