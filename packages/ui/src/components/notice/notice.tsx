import { createContext, use } from "react";
import type { ReactElement } from "react";

import type { Status } from "../../primitives/status/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { notice } from "./notice.variants.ts";

/** The status of the notice around an `Icon`, which draws in its ink. */
const NoticeStatus = createContext<Status>("neutral");

export type RootProps = PartProps<"div"> & {
  /**
   * What the notice is about: its tint, and the ink of its glyph.
   * @default 'neutral'
   */
  status?: Status;
};

/**
 * A line of words on a faint tint of a status, after a glyph, for what holds on the thing around
 * it: "Still approved, but blocked: there is no key to send it with." It is not announced: it is
 * part of the page, read where it sits.
 */
export function Root({ status = "neutral", ...rest }: RootProps): ReactElement {
  const part = usePart("div", notice({ status }).root(), rest, { "data-status": status });
  return <NoticeStatus value={status}>{part}</NoticeStatus>;
}

export type IconProps = PartProps<"span">;

/** The glyph before the words, in the status's ink, hidden from a screen reader. */
export function Icon(props: IconProps): ReactElement {
  const status = use(NoticeStatus);
  return usePart("span", notice({ status }).icon(), props, { "aria-hidden": true });
}
