import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { STATUS_LABELS } from "../../primitives/status/index.ts";
import type { Status } from "../../primitives/status/index.ts";
import { STATUS_SHAPES } from "./marks.tsx";
import { mark, pill } from "./pill.variants.ts";

export type RootProps = PartProps<"span"> &
  VariantProps<typeof pill> & {
    /** What the pill reports. Its mark has a shape of its own, so the color is never the only sign. */
    status?: Status;
    /** The words a screen reader says for the mark; they default to the status's own. */
    statusLabel?: string;
  };

/** A small round chip with a status mark and a label. */
export function Root({
  status = "neutral",
  statusLabel = STATUS_LABELS[status],
  size,
  children,
  ...rest
}: RootProps): ReactElement {
  return usePart("span", pill({ size }), rest, {
    "data-status": status,
    children: (
      <>
        <svg
          className={mark({ status })}
          viewBox="0 0 16 16"
          role="img"
          aria-label={statusLabel}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {STATUS_SHAPES[status]}
        </svg>
        {children}
      </>
    ),
  });
}
