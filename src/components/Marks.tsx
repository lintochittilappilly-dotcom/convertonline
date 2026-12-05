import { useId, type ReactNode } from "react";
import type { CategoryIcon } from "../lib/data";

const ICONS: Record<CategoryIcon, ReactNode> = {
  image: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <circle cx="8.6" cy="9.4" r="1.6" />
      <path d="m4 17.2 4.7-4.4 3.2 2.9 3-2.5 4.1 3.7" />
    </>
  ),
  audio: (
    <>
      <path d="M9.4 17.4V6.4l9.2-1.8v11" />
      <circle cx="6.8" cy="17.8" r="2.6" />
      <circle cx="16" cy="15.8" r="2.6" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="5.4" width="13.4" height="13.2" rx="2.4" />
      <path d="m16.4 10.6 4.6-2.7v8.2l-4.6-2.7z" />
    </>
  ),
  document: (
    <>
      <path d="M6 3.4h7.4L19 9v11.6H6z" />
      <path d="M13.2 3.4V9H19M9 12.6h7M9 16.2h5" />
    </>
  ),
  archive: (
    <>
      <rect x="3.2" y="4" width="17.6" height="5" rx="1.4" />
      <path d="M4.6 9v10.6h14.8V9" />
      <path d="M10.4 13.4h3.2" />
    </>
  ),
  ebook: (
    <>
      <path d="M12 6.6C10.6 5.4 8.6 5 6.4 5H3.6v13.2h3c2.1 0 4 .4 5.4 1.4" />
      <path d="M12 6.6c1.4-1.2 3.4-1.6 5.6-1.6h2.8v13.2h-3c-2.1 0-4 .4-5.4 1.4" />
      <path d="M12 6.6v13" />
    </>
  ),
  device: (
    <>
      <rect x="6.4" y="2.6" width="11.2" height="18.8" rx="2.6" />
      <path d="M10.6 5.4h2.8M10.8 18.4h2.4" />
    </>
  ),
  web: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M3.6 12h16.8M12 3.4c2.3 2.3 3.5 5.2 3.5 8.6s-1.2 6.3-3.5 8.6c-2.3-2.3-3.5-5.2-3.5-8.6S9.7 5.7 12 3.4z" />
    </>
  ),
  pdf: (
    <>
      <path d="M6 3.4h7.4L19 9v11.6H6z" />
      <path d="M13.2 3.4V9H19" />
      <path d="M9 17.2c1.6-2.4 2.4-4.6 2.6-6.4.1-1-.5-1.7-1.2-1.6-.8.1-1 1-.6 2 .8 2 2.2 4 4.4 5.2" />
    </>
  ),
  bmp: (
    <>
      <rect x="3" y="3.6" width="18" height="16.8" rx="1.6" />
      <path d="M3 8.4h18M3 13.2h18M3 18h18M8.4 3.6v16.8M15.6 3.6v16.8" />
    </>
  ),
  compress: (
    <>
      <path d="M9 3.4v5.2H3.8M15 20.6v-5.2h5.2" />
      <path d="m9.6 8.6-5.4-5.2M14.4 15.4l5.4 5.2" />
      <path d="M20.2 9H15v-5.6M3.8 15H9v5.6" />
    </>
  ),
};

export function Icon({ name, className }: { name: CategoryIcon; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

type Glyph =
  | "arrow"
  | "check"
  | "plus"
  | "download"
  | "upload"
  | "close"
  | "search"
  | "info"
  | "bolt";

const GLYPHS: Record<Glyph, ReactNode> = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  plus: <path d="M12 5v14M5 12h14" />,
  download: <path d="M12 3.5v11M7.5 10.5 12 15l4.5-4.5M4 19.5h16" />,
  upload: <path d="M12 15.5v-11M7.5 8.5 12 4l4.5 4.5M4 19.5h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.4" />
      <path d="m15.8 15.8 4 4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 11v5.4M12 8.1v.1" />
    </>
  ),
  bolt: <path d="M13.4 3.4 5.6 13.6h5.2l-.6 7 8-10.4h-5.3z" />,
};

export function Glyph({ name, className }: { name: Glyph; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {GLYPHS[name]}
    </svg>
  );
}

export function BrandMark() {
  const id = useId();
  return (
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5ce1ff" />
          <stop offset="1" stopColor="#3ddc84" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${id})`} />
      <g
        fill="none"
        stroke="#05060a"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 23h23" />
        <path d="m37 16.5 6.5 6.5-6.5 6.5" />
        <path d="M50 41H27" />
        <path d="m27 34.5-6.5 6.5 6.5 6.5" />
      </g>
    </svg>
  );
}
