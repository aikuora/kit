import { useRef } from "react";
import type { ReactElement, ReactNode } from "react";

import { useChartBox } from "./box.ts";
import type { ChartBox } from "./box.ts";

export interface DrawingProps {
  /** The classes of the box the drawing fills, which set its size. */
  holder: string;
  /** The classes of the SVG. */
  drawing: string;
  /** Draws from the middle of the box, as a round chart does. */
  centered?: boolean;
  /** What is drawn, from the room the box has and the radius of the largest circle in it. */
  children: (box: ChartBox & { radius: number }) => ReactNode;
}

/**
 * A drawing a screen reader skips, in real pixels: an SVG as large as the box it fills, measured as
 * the browser lays it out, whose `children` draws from that room, from its middle when `centered`,
 * as a round chart does from the radius it is given.
 */
export function Drawing({
  holder,
  drawing,
  centered = false,
  children,
}: DrawingProps): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const room = useChartBox(box);
  const drawn = children({ ...room, radius: Math.min(room.width, room.height) / 2 });
  return (
    <div ref={box} aria-hidden="true" className={holder}>
      <svg width={room.width} height={room.height} className={drawing}>
        {centered ? (
          <g transform={`translate(${room.width / 2} ${room.height / 2})`}>{drawn}</g>
        ) : (
          drawn
        )}
      </svg>
    </div>
  );
}
