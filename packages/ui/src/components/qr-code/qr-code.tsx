import { useMemo } from "react";
import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { marksOf } from "./marks.ts";
import { qrCode } from "./qr-code.variants.ts";

export type RootProps = Omit<PartProps<"svg">, "children"> & {
  /**
   * What the code says, such as a web address. It is drawn in the browser and sent nowhere. A QR code
   * holds at most 2953 bytes, one for each plain letter: a longer value throws.
   */
  value: string;
  /** What the code is for, which a screen reader says in its place. */
  label: string;
};

/**
 * A QR code: a value a phone's camera reads. Its marks are dark on a light plate, with the blank
 * margin a reader needs, in both modes, so every reader takes it.
 */
export function Root({ value, label, ...rest }: RootProps): ReactElement {
  const { side, path } = useMemo(() => marksOf(value), [value]);
  return usePart("svg", qrCode(), rest, {
    role: "img",
    "aria-label": label,
    viewBox: `0 0 ${side} ${side}`,
    shapeRendering: "crispEdges",
    children: <path fill="currentColor" d={path} />,
  });
}
