import type { ReactElement, ReactNode } from "react";

import { cn } from "../../utils/cn.ts";

export interface GlyphProps {
  className?: string | undefined;
}

/**
 * The glyphs the components draw, as System v2 draws them: a 16-unit grid, a 1.5 stroke in the
 * text's color, hidden from assistive technology, since the words or the control around each one
 * carry its meaning.
 */
export function Glyph({
  className,
  stroke = 1.5,
  children,
}: GlyphProps & { stroke?: number; children: ReactNode }): ReactElement {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn("ak:size-4 ak:shrink-0", className)}
    >
      {children}
    </svg>
  );
}

/** A glyph of the drawing `paths`, which takes a `className` and nothing else. */
export function glyphOf(paths: ReactNode, stroke?: number): (props: GlyphProps) => ReactElement {
  return function Drawn({ className }: GlyphProps): ReactElement {
    return (
      <Glyph className={className} stroke={stroke}>
        {paths}
      </Glyph>
    );
  };
}
