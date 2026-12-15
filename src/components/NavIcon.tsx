// Small, quiet line icons for the sidebar. One style everywhere: thin strokes, rounded ends.
const PATHS: Record<string, React.ReactNode> = {
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>),
  plus: <path d="M12 5v14M5 12h14" />,
  back: <path d="M14.5 6 8.5 12l6 6" />,
  chevron: <path d="m7 10 5 5 5-5" />,
  home: <path d="M4 11.5 12 4l8 7.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  tasks: (<><rect x="4" y="4" width="16" height="16" rx="4" /><path d="m8.5 12.3 2.4 2.4 4.6-5" /></>),
  calendar: (<><rect x="4" y="5.5" width="16" height="14.5" rx="3" /><path d="M4 10.5h16M9 3.5v4M15 3.5v4" /></>),
  projects: <path d="M3.5 8a2 2 0 0 1 2-2H9l2 2h7.5a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />,
  campaigns: (<><path d="M6 20.5V4" /><path d="M6 4.5h11l-2.2 4 2.2 4H6" /></>),
  ideas: (<><path d="M9.5 18.5h5M10.5 21h3" /><path d="M12 3.5a5.5 5.5 0 0 0-3.3 9.9c.7.6 1.1 1.3 1.1 2.1h4.4c0-.8.4-1.5 1.1-2.1A5.5 5.5 0 0 0 12 3.5z" /></>),
  templates: (<><rect x="4" y="4" width="16" height="5.5" rx="1.8" /><rect x="4" y="12.5" width="7" height="7.5" rx="1.8" /><rect x="14" y="12.5" width="6" height="7.5" rx="1.8" /></>),
  overview: (<><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></>),
  discovery: (<><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>),
  strategy: (<><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r=".8" /></>),
  brandkit: <path d="m12 3.5 1.9 5.3 5.3 1.9-5.3 1.9L12 18l-1.9-5.4-5.3-1.9 5.3-1.9z" />,
  reviews: (<><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12.3 2.4 2.4 4.6-5" /></>),
  galleries: (<><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><circle cx="9" cy="10" r="1.4" /><path d="m20.5 16-4.7-4.7L8 19" /></>),
  boards: (<><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M10 4v16M10 11h10" /></>),
  people: (<><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19.5c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5" /><path d="M16 5.8a3 3 0 0 1 0 5.4M17.5 14.4c2 .6 3 2.4 3 5.1" /></>),
  family: (<><circle cx="6.5" cy="12" r="2.3" /><circle cx="17.5" cy="6.5" r="2.3" /><circle cx="17.5" cy="17.5" r="2.3" /><path d="m8.6 11 6.8-3.4M8.6 13l6.8 3.4" /></>),
}

export default function NavIcon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: '0 0 auto' }}>
      {PATHS[name] ?? PATHS.overview}
    </svg>
  )
}
