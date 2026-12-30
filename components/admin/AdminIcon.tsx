// Иконки разделов админки (линейные, как на сайте).
const paths: Record<string, React.ReactNode> = {
  home: <path d="M4 11 12 4l8 7M6 9.5V20h12V9.5" />,
  layers: <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />,
  box: <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5M12 12v9" />,
  briefcase: <path d="M4 8h16v11H4zM9 8V5h6v3M4 13h16" />,
  news: <path d="M5 4h11v16H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1Zm11 5h3v9a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3" />,
  calendar: <path d="M5 6h14v14H5zM5 10h14M9 3v4M15 3v4" />,
  handshake: (
    <>
      <circle cx="9" cy="7" r="3" />
      <circle cx="16" cy="8" r="2.5" />
      <path d="M3 19c1.2-3.2 3.4-5 6-5s4.8 1.8 6 5" />
      <path d="M14.5 14.2c1.4-.8 3-.9 4.5-.2 1.2.6 2 1.8 2.5 3.5" />
    </>
  ),
  quote: <path d="M5 18v-5c0-4 2-6 5-7l.7 1.5C9 8.3 8 9.6 8 11h3v7H5Zm9 0v-5c0-4 2-6 5-7l.7 1.5C18 8.3 17 9.6 17 11h3v7h-6Z" />,
  user: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c1-4 3.5-6 7-6s6 2 7 6" />,
  doc: <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />,
  mail: <path d="M4 6h16v12H4zM4 7l8 6 8-6" />,
  log: <path d="M6 4h12v16H6zM9 8h6M9 12h6M9 16h4" />,
  site: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
  logout: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  plus: <path d="M12 5v14M5 12h14" />,
  edit: <path d="m15 5 4 4L9 19H5v-4L15 5Z" />,
  trash: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  copy: <path d="M8 8h10v12H8zM6 16H4V4h10v2" />,
  up: <path d="m6 15 6-6 6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  eye: <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,
};

export function AdminIcon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] ?? paths.box}
    </svg>
  );
}
