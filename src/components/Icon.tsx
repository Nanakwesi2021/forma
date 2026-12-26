const PATHS = {
  search: <><circle cx="10.5" cy="10.5" r="7.4" /><path d="m16 16 5.3 5.3" /></>,
  heart: <path d="M20.8 4.9a5.57 5.57 0 0 0-7.9 0L12 6l-1-1.1a5.57 5.57 0 0 0-7.9 7.9L12 21.2l8.8-8.4a5.57 5.57 0 0 0 0-7.9Z" />,
  bag: <path d="M4.3 7.4h15.4l1 14H3.3zM8.5 9V6a3.5 3.5 0 0 1 7 0v3" />,
  user: <><circle cx="12" cy="8" r="4.2" /><path d="M4 21c.6-4.4 3.8-6.6 8-6.6s7.4 2.200 8 6.600" /></>,
  menu: <path d="M3 8h18M3 16h18" />,
  left: <path d="M21 12H3m7-7-7 7 7 7" />,
  right: <path d="M3 12h18m-7-7 7 7-7 7" />,
  up: <path d="m5 15 7-7 7 7" />,
  close: <path d="m5 5 14 14M5 19 19 5" />,
  plus: <path d="M12 4v16M4 12h16" />,
  minus: <path d="M4 12h16" />,
  play: <path d="M8 5.500v13l10-6.500z" fill="currentColor" />,
  pause: <path d="M8.500 5.500v13M15.500 5.500v13" />,
  swap: <path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4" />,
  share: <path d="M12 15V3m-4.500 4L12 3l4.500 4M5 12v9h14v-9" />,
  check: <path d="m4 12.500 5.500 5.500L20 6.500" />,
  filter: <path d="M3 7h18M6 12h12M10 17h4" />,
} as const;
export type IconName = keyof typeof PATHS;
export function Icon({ name, size = 21, fill, className }: { name: IconName; size?: number; fill?: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} className={className} stroke="currentColor" strokeWidth={1.5} fill={fill ? "currentColor" : "none"} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </svg>
  );
}
