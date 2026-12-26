import type { ReactElement } from "react";

const DRAWINGS = {
  plus: <path d="M12 5v14M5 12h14" />,
  sliders: (
    <>
      <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <circle cx="16" cy="7" r="2.5" />
      <circle cx="8" cy="17" r="2.5" />
    </>
  ),
  flip: <path d="M8 4v16M8 4 4.5 7.5M8 4l3.5 3.5M16 20V4M16 20l-3.5-3.5M16 20l3.5-3.5" />,
  first: <path d="M7 6v12M18 6l-7 6 7 6" />,
  previous: <path d="M15 6l-7 6 7 6" />,
  next: <path d="M9 6l7 6-7 6" />,
  last: <path d="M17 6v12M6 6l7 6-7 6" />,
  undo: <path d="M8 7 4 11l4 4M4 11h10a5 5 0 0 1 0 10h-3" />,
  bulb: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z" />,
  rotate: <path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5" />,
  check: <path d="M5 12.5 9.5 17 19 7.5" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  alert: <path d="M12 4 21 20H3zM12 10v4M12 17.4v.2" />,
  offline: <path d="M4 4l16 16M9 6.5A6 6 0 0 1 18 11a4 4 0 0 1 2.6 6.2M6.3 9.5A6 6 0 0 0 7 19h9" />,
  route: (
    <>
      <path d="M6 20v-7h12V6" />
      <circle cx="6" cy="20" r="1.4" />
      <path d="M15 8l3-3 3 3" />
    </>
  ),
  goal: <path d="M5 4h14M12 20V9M7.5 13 12 8.5 16.5 13" />,
} satisfies Record<string, ReactElement>;

export type IconName = keyof typeof DRAWINGS;

export function Icon({ name }: { readonly name: IconName }): ReactElement {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {DRAWINGS[name]}
    </svg>
  );
}
