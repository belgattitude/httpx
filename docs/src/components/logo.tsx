import type { SVGProps } from "react";

/**
 * The @httpx mark: an "x" joining four small independent parts.
 * Keep the drawing in sync with the favicon (`app/icon.svg`).
 */
export const LogoMark = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" {...props}>
    <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="currentColor" />
    {/* no <mask>: its id would be duplicated, the layouts render the logo twice */}
    <g fill="var(--color-fd-background)">
      <path
        d="M10 10L22 22M22 10L10 22"
        stroke="var(--color-fd-background)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="10" cy="10" r="2.4" />
      <circle cx="22" cy="10" r="2.4" />
      <circle cx="10" cy="22" r="2.4" />
      <circle cx="22" cy="22" r="2.4" />
    </g>
  </svg>
);

export const Logo = () => (
  <span className="inline-flex items-center gap-2">
    <LogoMark className="size-5 text-fd-primary" />
    <span className="font-semibold tracking-tight">@httpx</span>
  </span>
);
