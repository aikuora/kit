import type { ReactElement } from "react";

import { line } from "./connection-map.variants.ts";

/** What a line of the map carries: live calls, a wait for a person, a block, a pending one, none. */
export type ConnectionState = "live" | "waiting" | "blocked" | "pending" | "off";

const DASHES: Record<ConnectionState, string | undefined> = {
  live: undefined,
  waiting: "5 5",
  blocked: "1.5 5",
  pending: "4 6",
  off: undefined,
};

/** The traffic on a live line: a dot every so often, moving along it toward the target. */
const TRAFFIC = "0.5 23.5";
const TRAFFIC_STEP = -24;
const TRAFFIC_DURATION = "1.6s";

export interface LineProps {
  d: string;
  state: ConnectionState;
  /** The line from the source into the hub, a touch heavier. */
  lead?: boolean;
  /** Whether a live line's traffic moves; it stays still for whoever asks for less motion. */
  moving: boolean;
}

/** One line of the map, dashed by its state, a live one carrying its traffic. */
export function Line({ d, state, lead = false, moving }: LineProps): ReactElement {
  return (
    <g>
      <path
        d={d}
        fill="none"
        strokeWidth={lead ? 1.75 : 1.5}
        strokeLinecap="round"
        strokeDasharray={DASHES[state]}
        className={line({ state })}
      />
      {state === "live" ? (
        <path
          d={d}
          fill="none"
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeDasharray={TRAFFIC}
          className="ak:stroke-status-ok-ink"
        >
          {moving ? (
            <animate
              attributeName="stroke-dashoffset"
              from="0"
              to={String(TRAFFIC_STEP)}
              dur={TRAFFIC_DURATION}
              repeatCount="indefinite"
            />
          ) : null}
        </path>
      ) : null}
    </g>
  );
}
