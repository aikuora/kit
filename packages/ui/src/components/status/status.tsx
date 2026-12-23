import type { ReactElement, ReactNode } from "react";
import type { VariantProps } from "tailwind-variants";

import type { Status } from "../../primitives/status/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { mark, pulse, root } from "./status.variants.ts";

/**
 * The shape of each status inside its round mark, so none is told by color alone: a tick, a cross,
 * a clock's hands, and for no status the ring alone.
 */
const SHAPES: Record<Status, ReactNode> = {
  neutral: null,
  success: <path d="M4.5 8.4 6.9 10.8 11.5 5.6" />,
  failure: <path d="M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2" />,
  waiting: <path d="M8 4.9v3.3l2 1.2" />,
};

export type MarkProps = PartProps<"span"> &
  Omit<VariantProps<typeof mark>, "status"> & {
    /**
     * What the mark reports. Its shape is its own, so the color is never the only sign.
     * @default 'neutral'
     */
    status?: Status;
    /**
     * The words a screen reader says for the mark, when nothing beside it says the status; unset,
     * the mark is hidden from it, since the words beside it say it.
     */
    label?: string;
    /**
     * A slow pulse around the mark, for something going on now; still for whoever asks for less
     * motion.
     * @default false
     */
    live?: boolean;
  };

/** A status as a small round mark: its shape says it, its color repeats it. */
export function Mark({
  status = "neutral",
  size,
  label,
  live = false,
  ...rest
}: MarkProps): ReactElement {
  const named =
    label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label };
  return usePart("span", mark({ status, size }), rest, {
    ...named,
    "data-status": status,
    children: (
      <>
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={size === "xl" ? 1.1 : 1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
          className="ak:size-full"
        >
          {SHAPES[status]}
        </svg>
        {live ? <span aria-hidden="true" className={pulse} /> : null}
      </>
    ),
  });
}

export type RootProps = PartProps<"span"> & {
  /**
   * What the words report, which the mark before them shows by its shape.
   * @default 'neutral'
   */
  status?: Status;
};

/**
 * A status said in words, after its mark, both in the status's ink: "Live", "No key", "Waits for
 * you". The words carry the status, so the mark is hidden from a screen reader.
 */
export function Root({ status = "neutral", children, ...rest }: RootProps): ReactElement {
  return usePart("span", root({ status }), rest, {
    "data-status": status,
    children: (
      <>
        <Mark status={status} size="sm" />
        <span className="ak:min-w-0">{children}</span>
      </>
    ),
  });
}
