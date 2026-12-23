import { iconNameFor } from "./iconAliases";

/*
 * Aequitas icons: one line style everywhere (24px grid, 1.8 stroke,
 * rounded ends), drawn in the current text colour so they follow the
 * theme. Emoji render differently on every phone; these don't.
 *
 *   <Icon name="bank" />         by name
 *   <Icon name="🏦" />           an older emoji maps to its icon
 */
const DOT = { strokeWidth: 2.6 };

const PATHS = {
  home: (
    <>
      <path d="M3.5 10.5 12 4l8.5 6.5" />
      <path d="M5.5 9v10.5h13V9" />
      <path d="M10 19.5v-5.5h4v5.5" />
    </>
  ),
  portfolio: (
    <>
      <rect x="4" y="3.5" width="9" height="16.5" rx="1" />
      <path d="M13 9.5h7v10.5h-7" />
      <path d="M7 7.5h3M7 11h3M7 14.5h3M16 13h1.5M16 16.5h1.5" />
    </>
  ),
  add: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  calculator: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <path d="M8.5 7.5h7" />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" {...DOT} />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  bank: (
    <>
      <path d="M3.5 9 12 4.5 20.5 9" />
      <path d="M5 9h14" />
      <path d="M6.5 11.5V17M10.5 11.5V17M13.5 11.5V17M17.5 11.5V17" />
      <path d="M4 19.5h16" />
    </>
  ),
  checkin: (
    <>
      <path d="M13 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V11" />
      <path d="M17.6 3.6a1.8 1.8 0 0 1 2.6 2.6L13 13.4l-3.2.8.8-3.2z" />
    </>
  ),
  receipt: (
    <>
      <path d="M6.5 3.5h11v17l-2.75-1.6-2.75 1.6-2.75-1.6-2.75 1.6z" />
      <path d="M9.5 8h5M9.5 11.5h5M9.5 15h3" />
    </>
  ),
  trend: (
    <>
      <path d="M4 4.5v15h16" />
      <path d="M7.5 15l3.5-4 3 2.5 5-6" />
      <path d="M15.5 7.5h3.5V11" />
    </>
  ),
  bars: (
    <>
      <path d="M4 20h16" />
      <path d="M7 16.5v-4M12 16.5V7.5M17 16.5v-7" strokeWidth="2.4" />
    </>
  ),
  money: (
    <>
      <rect x="3" y="6.5" width="18" height="11" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6.5 9.5h.01M17.5 14.5h.01" {...DOT} />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3 10h18M7 14.5h3" />
    </>
  ),
  sparkle: (
    <>
      <path d="M11 3.5l1.7 4.8 4.8 1.7-4.8 1.7L11 16.5l-1.7-4.8L4.5 10l4.8-1.7z" />
      <path d="M18 14.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </>
  ),
  file: (
    <>
      <path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z" />
      <path d="M14 3.5V8h4.5M8.5 12.5h7M8.5 16h5" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M20.5 15.5l-4.5-4.5-8.5 8.5" />
    </>
  ),
  paperclip: (
    <path d="M19.5 11.5l-7.6 7.6a5 5 0 0 1-7.1-7.1l8-8a3.3 3.3 0 0 1 4.7 4.7l-7.9 7.9a1.7 1.7 0 0 1-2.4-2.4l7.2-7.2" />
  ),
  folder: (
    <path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4.2l2 2.2H19a1.5 1.5 0 0 1 1.5 1.5v8.3A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" />
  ),
  key: (
    <>
      <circle cx="8" cy="15.5" r="4" />
      <path d="M11 12.5 19.5 4M16.5 7l2.5 2.5M14 9.5l2 2" />
    </>
  ),
  tag: (
    <>
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.3 6.3a1.5 1.5 0 0 1-2.1 0z" />
      <circle cx="8" cy="8" r="1.3" />
    </>
  ),
  building: (
    <>
      <path d="M5 20.5V5a1.5 1.5 0 0 1 1.5-1.5h11A1.5 1.5 0 0 1 19 5v15.5M3.5 20.5h17" />
      <path d="M9 7.5h.01M15 7.5h.01M9 11.5h.01M15 11.5h.01M9 15.5h.01M15 15.5h.01" {...DOT} />
      <path d="M10.5 20.5v-3h3v3" />
    </>
  ),
  buildings: (
    <>
      <path d="M3.5 20.5h17" />
      <path d="M5 20.5V10l5-3v13.5" />
      <path d="M10 20.5V4.5l9 3.5v12.5" />
      <path d="M13 10.5h3M13 13.5h3M13 16.5h3M7 12.5h.5M7 15.5h.5" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3.5 3.5 8l8.5 4.5L20.5 8z" />
      <path d="M3.5 12.2 12 16.7l8.5-4.5M3.5 16 12 20.5l8.5-4.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="15" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  pencil: (
    <>
      <path d="M15.5 4.5a2 2 0 0 1 2.8 2.8L8 17.6l-3.5.9.9-3.5z" />
      <path d="M13.8 6.2l2.8 2.8" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15M9.5 7V4.5h5V7" />
      <path d="M6.5 7l.9 12a1.5 1.5 0 0 0 1.5 1.5h6.2a1.5 1.5 0 0 0 1.5-1.5l.9-12M10 11v5.5M14 11v5.5" />
    </>
  ),
  download: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 7.6-1.7" />
    </>
  ),
  warning: (
    <>
      <path d="M10.3 4.4 2.9 17.5a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0z" />
      <path d="M12 9.5V14" />
      <path d="M12 17.2h.01" {...DOT} />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.2 12.3l2.6 2.6 5-5.4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5" />
      <path d="M12 7.8h.01" {...DOT} />
    </>
  ),
  bulb: (
    <>
      <path d="M9.5 18h5M10.5 21h3" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />
    </>
  ),
  flask: (
    <>
      <path d="M9.5 3.5h5" />
      <path d="M10.5 3.5v5.2L5 18.2a1.5 1.5 0 0 0 1.3 2.3h11.4a1.5 1.5 0 0 0 1.3-2.3l-5.5-9.5V3.5" />
      <path d="M7.5 14.5h9" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.4" />
    </>
  ),
  sunrise: (
    <>
      <path d="M3.5 18.5h17M8.5 21h7" />
      <path d="M7 18.5a5 5 0 0 1 10 0" />
      <path d="M12 8.5v2.5M5.3 11.8l1.6 1.6M18.7 11.8l-1.6 1.6M2.5 16h1.5M20 16h1.5" />
    </>
  ),
  gem: (
    <>
      <path d="M6.5 4.5h11l3 5-8.5 10-8.5-10z" />
      <path d="M3.5 9.5h17M9.5 4.5 8 9.5l4 10 4-10-1.5-5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5 5 6v5.5c0 4.3 3 7.7 7 9 4-1.3 7-4.7 7-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  save: (
    <>
      <path d="M4.5 5A1.5 1.5 0 0 1 6 3.5h10.4l3.1 3.1V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19z" />
      <path d="M8 3.5V8h7V3.5M7.5 20.5v-6h9v6" />
    </>
  ),
  star: <path d="M12 3.8l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.4l-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7z" />,
  palette: (
    <>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.9 1.8-1.8 0-1.4-1.2-1.6-1.2-2.9 0-1 .8-1.8 1.8-1.8h2.1a4 4 0 0 0 4-4c0-3.6-3.8-6.5-8.5-6.5z" />
      <path d="M7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01" {...DOT} />
    </>
  ),
  bell: (
    <>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2" />
      <path d="M11 17.5h2" />
    </>
  ),
  moon: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
    </>
  ),
  monitor: (
    <>
      <rect x="3.5" y="4.5" width="17" height="12" rx="1.5" />
      <path d="M9 20.5h6M12 16.5v4" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M20 20l-4.4-4.4" />
    </>
  ),
  ruler: (
    <>
      <path d="M4 15.5 15.5 4l4.5 4.5L8.5 20z" />
      <path d="M8 11.5l1.8 1.8M10.5 9l1.3 1.3M13 6.5l1.8 1.8" />
    </>
  ),
  scale: (
    <>
      <path d="M12 4v16M7.5 20.5h9M5 7.5h14" />
      <path d="M2.5 13.5a2.5 2.5 0 0 0 5 0L5 7.5zM16.5 13.5a2.5 2.5 0 0 0 5 0L19 7.5z" />
    </>
  ),
  book: (
    <>
      <path d="M12 6.5c-1.8-1.3-4.3-2-7.5-2V18c3.2 0 5.7.7 7.5 2 1.8-1.3 4.3-2 7.5-2V4.5c-3.2 0-5.7.7-7.5 2z" />
      <path d="M12 6.5V20" />
    </>
  ),
  camera: (
    <>
      <path d="M4.5 8A1.5 1.5 0 0 1 6 6.5h2.5l1.5-2h4l1.5 2H18A1.5 1.5 0 0 1 19.5 8v10a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18z" />
      <circle cx="12" cy="12.8" r="3.3" />
    </>
  ),
  branch: (
    <>
      <circle cx="6" cy="5.5" r="2" />
      <circle cx="18" cy="5.5" r="2" />
      <circle cx="12" cy="18.5" r="2" />
      <path d="M6 7.5v1.5a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V7.5M12 12v4.5" />
    </>
  ),
  "arrow-down-right": <path d="M7 7l10 10M17 9v8H9" />,
  "arrows-h": <path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4" />,
  "arrow-right": <path d="M4.5 12h15M14 7l5 5-5 5" />,
  "circle-dot": (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  dot: <circle cx="12" cy="12" r="3" />,
};
PATHS.tools = PATHS.calculator;

export default function Icon({ name, size = 20, title, style, className }) {
  const key = iconNameFor(name);
  const shape = PATHS[key] || PATHS.dot;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : "true"}
      focusable="false"
      className={className}
      style={{ flexShrink: 0, ...style }}
    >
      {shape}
    </svg>
  );
}
