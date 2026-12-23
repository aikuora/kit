import type { ReactElement } from "react";
import type { VariantProps } from "tailwind-variants";

import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { count } from "./count.variants.ts";

export type RootProps = PartProps<"span"> &
  VariantProps<typeof count> & {
    /**
     * Drawn in the accent, for what waits for the person, such as the things in an inbox.
     * @default false
     */
    attention?: boolean;
  };

/**
 * How many there are, as a number in a small pill beside what it counts. The control it sits in
 * says what is counted, such as "Inbox, 2 need you", for a screen reader.
 */
export function Root({ attention = false, ...rest }: RootProps): ReactElement {
  return usePart("span", count({ attention }), rest);
}
