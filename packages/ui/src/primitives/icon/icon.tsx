import type { ReactElement } from "react";

import { cn } from "../../utils/cn.ts";
import { Glyph } from "./glyph.tsx";
import type { GlyphProps } from "./glyph.tsx";

export function SearchGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={className}>
      <circle cx="7" cy="7" r="4.75" />
      <path d="m10.5 10.5 3.25 3.25" />
    </Glyph>
  );
}

export function MoonGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={className}>
      <path d="M13 9.6A5.25 5.25 0 0 1 6.4 3a5.25 5.25 0 1 0 6.6 6.6Z" />
    </Glyph>
  );
}

export function SunGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={className}>
      <circle cx="8" cy="8" r="2.75" />
      <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05" />
    </Glyph>
  );
}

export function MenuGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={className}>
      <path d="M2.5 5.5h11M2.5 10.5h11" />
    </Glyph>
  );
}

export function CloseGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={className}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </Glyph>
  );
}

export function ChevronDownGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={className}>
      <path d="M4 6l4 4 4-4" />
    </Glyph>
  );
}

/** A ring around an exclamation, for what was refused or went wrong. */
export function AlertGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={className}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.75v3.75M8 11.25v.01" />
    </Glyph>
  );
}

/** The tick of a chosen item; a touch heavier, since it is drawn smaller. */
export function CheckGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={cn("ak:size-3.5", className)} stroke={1.75}>
      <path d="M3.5 8.5l3 3 6-7" />
    </Glyph>
  );
}

/** Two sheets, one over the other, for copying a value to the clipboard. */
export function CopyGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={className}>
      <rect x="5.75" y="5.75" width="8.5" height="8.5" rx="1.5" />
      <path d="M3.75 10.25h-.5a1.5 1.5 0 0 1-1.5-1.5v-5.5a1.5 1.5 0 0 1 1.5-1.5h5.5a1.5 1.5 0 0 1 1.5 1.5v.5" />
    </Glyph>
  );
}

/** An arrow down onto a line, for saving a file. */
export function DownloadGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={className}>
      <path d="M8 2.5v7.75M4.75 7 8 10.25 11.25 7M2.75 13.25h10.5" />
    </Glyph>
  );
}

/** A paper plane, for sending a message. */
export function SendGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph className={className}>
      <path d="M14.25 1.75 7.4 8.6M14.25 1.75 9.9 14.25 7.4 8.6 1.75 6.1l12.5-4.35Z" />
    </Glyph>
  );
}

/** A turning ring, for a part that waits; still when the person asks for less motion. */
export function SpinnerGlyph({ className }: GlyphProps): ReactElement {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className={cn(
        "ak:size-(--ui-space-4) ak:animate-spin ak:motion-reduce:animate-none",
        className,
      )}
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="28 10"
      />
    </svg>
  );
}
