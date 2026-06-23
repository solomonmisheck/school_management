// Lightweight inline-SVG icon set (lucide-style strokes) so the UI gets clean
// line icons without adding an icon-library dependency. Each icon is drawn with
// the current text color and scales with the `size` prop.
const PATHS = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
  'graduation-cap': <><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c0 1 2.7 2.5 6 2.5s6-1.5 6-2.5v-5" /></>,
  'user-cog': <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 11-4.7" /><circle cx="18" cy="16" r="2.5" /><path d="M18 12.5v1M18 18.5v1M21 16h-1M16 16h-1M20.1 13.9l-.7.7M16.6 17.4l-.7.7M20.1 18.1l-.7-.7M16.6 14.6l-.7-.7" /></>,
  'book-open': <><path d="M12 7c-1.5-1.2-3.6-2-6-2-1.1 0-2.1.2-3 .5V19c.9-.3 1.9-.5 3-.5 2.4 0 4.5.8 6 2 1.5-1.2 3.6-2 6-2 1.1 0 2.1.2 3 .5V5.5c-.9-.3-1.9-.5-3-.5-2.4 0-4.5.8-6 2Z" /><path d="M12 7v12" /></>,
  table: <><rect x="3" y="4" width="18" height="16" rx="1.5" /><path d="M3 9h18M3 14.5h18M9 4v16M15 4v16" /></>,
  video: <><rect x="2" y="6" width="14" height="12" rx="2" /><path d="m16 10 6-3v10l-6-3" /></>,
  library: <><path d="M4 4v16M8 4v16" /><path d="m13 5 4 15M13 5l-2 .5 4 15 2-.5" /><path d="M3 20h7" /></>,
  wallet: <><path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2" /><path d="M3 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3" /><path d="M21 11h-5a2 2 0 0 0 0 4h5a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1Z" /></>,
  coins: <><circle cx="9" cy="9" r="6" /><path d="M16.5 4.2a6 6 0 0 1 0 11.6M14.5 6.5a6 6 0 0 1 0 8M9 6v6M7 8h2.5a1.5 1.5 0 0 1 0 3H7" /></>,
  banknote: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 10v4M18 10v4" /></>,
  box: <><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" /><path d="m3 8 9 5 9-5M12 13v8" /></>,
  truck: <><path d="M2 6h11v9H2zM13 9h4l3 3v3h-7z" /><circle cx="6.5" cy="17.5" r="1.8" /><circle cx="16.5" cy="17.5" r="1.8" /></>,
  'message-square': <><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4L4 21l1.1-3.8A8.4 8.4 0 1 1 21 11.5Z" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 20a8 8 0 0 1 16 0" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M17.5 20a6.5 6.5 0 0 0-3-5.5" /></>,
  'help-circle': <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1 1-1.1 1.8" /><circle cx="12" cy="17" r=".6" fill="currentColor" /></>,
  'credit-card': <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  bell: <><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  'chevron-down': <path d="m6 9 6 6 6-6" />,
  'trending-up': <><path d="m3 16 5-5 4 4 8-8" /><path d="M16 7h4v4" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  'alert-circle': <><circle cx="12" cy="12" r="9" /><path d="M12 8v4" /><circle cx="12" cy="16" r=".6" fill="currentColor" /></>,
  'calendar-check': <><rect x="3" y="4.5" width="18" height="17" rx="2" /><path d="M3 9h18M8 2.5v4M16 2.5v4" /><path d="m9 15 2 2 4-4" /></>,
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" /></>,
  'bar-chart': <><path d="M3 21h18" /><path d="M6.5 21v-7M12 21V6M17.5 21v-10" /></>,
  lightbulb: <><path d="M12 3a6 6 0 0 0-4 10.4c.6.6 1 1.4 1 2.6h6c0-1.2.4-2 1-2.6A6 6 0 0 0 12 3Z" /><path d="M9.5 18.5h5M10.5 21h3" /></>,
  'git-compare': <><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.5 6H15a2.5 2.5 0 0 1 2.5 2.5V15M15.5 18H9a2.5 2.5 0 0 1-2.5-2.5V9" /></>,
  list: <><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h0M3.5 12h0M3.5 18h0" /></>,
  swap: <><path d="m16 3 4 4-4 4" /><path d="M20 7H8a4 4 0 0 0-4 4" /><path d="m8 21-4-4 4-4" /><path d="M4 17h12a4 4 0 0 0 4-4" /></>,
  'file-text': <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h5" /></>,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>,
  'check-square': <><path d="m9 11 3 3 7-7" /><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" /></>,
  send: <><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4Z" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />,
  database: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M20 5v6c0 1.7-3.6 3-8 3s-8-1.3-8-3V5" /><path d="M20 11v6c0 1.7-3.6 3-8 3s-8-1.3-8-3v-6" /></>,
  activity: <path d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  'dollar-sign': <><path d="M12 1v22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>,
  receipt: <><path d="M6 2h12v19l-3-2-3 2-3-2-3 2Z" /><path d="M9 7h6M9 11h6" /></>,
  'plus-circle': <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  'minus-circle': <><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></>,
  clipboard: <><rect x="8" y="3" width="8" height="4" rx="1" /><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" /><path d="m9 14 2 2 4-4" /></>,
  'shopping-cart': <><circle cx="9" cy="20" r="1.4" /><circle cx="19" cy="20" r="1.4" /><path d="M2 3h3l2.6 13a2 2 0 0 0 2 1.6h8.4a2 2 0 0 0 2-1.6L23 7H6" /></>,
  building: <><path d="M3 21h18" /><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2" /></>,
  zap: <path d="M13 2 4 14h7l-2 8 9-12h-7l2-8Z" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  trash: <><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
  download: <><path d="M12 3v12" /><path d="m7 11 5 4 5-4" /><path d="M5 21h14" /></>,
  upload: <><path d="M12 21V9" /><path d="m7 13 5-4 5 4" /><path d="M5 3h14" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
};

export default function Icon({ name, size = 20, className = '', strokeWidth = 1.9 }) {
  const path = PATHS[name];
  if (!path) return null;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {path}
    </svg>
  );
}
