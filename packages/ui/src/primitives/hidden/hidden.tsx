import type { ReactElement } from "react";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";

/** Clipped to nothing on screen, still read by a screen reader. */
const HIDDEN =
  "ak:absolute ak:size-px ak:overflow-hidden ak:whitespace-nowrap ak:[clip-path:inset(50%)]";

export type HiddenProps = PartProps<"span">;

/** Text for people who cannot see the screen. */
export function Hidden(props: HiddenProps): ReactElement {
  return usePart("span", HIDDEN, props);
}
