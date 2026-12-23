import { createContext, use } from "react";
import type { ReactElement } from "react";

import { Hidden } from "../../primitives/hidden/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Status } from "../status/index.ts";
import { action, body, detail, item, marker, rail, root, title } from "./steps.variants.ts";

type Direction = "across" | "down";
type State = "done" | "current" | "todo";

/** What a screen reader says before each step's words, unless the builder words it. */
const STATE_LABELS: Record<State, string> = {
  done: "Done:",
  current: "Current step:",
  todo: "To do:",
};

const DirectionContext = createContext<Direction>("across");

export type RootProps = PartProps<"ol"> & {
  /**
   * `across` lays the steps side by side as cards once there is room, and down on a phone; `down`
   * hangs them from one rail, for steps with more to say, such as a process under way.
   * @default 'across'
   */
  direction?: Direction;
};

/**
 * A short sequence and where the person is in it: the steps done, the current one with its action,
 * and those to come, numbered in order.
 */
export function Root({ direction = "across", ...rest }: RootProps): ReactElement {
  const list = usePart("ol", root({ direction }), rest);
  return <DirectionContext value={direction}>{list}</DirectionContext>;
}

export type ItemProps = PartProps<"li"> & {
  /** Where the step is: `done`, the `current` one, or one still `todo`. */
  state: State;
  /** What a screen reader says before the step's words; it defaults to the state's own. */
  stateLabel?: string;
};

/** One step: its mark, then its `Title`, `Detail` and `Action`. */
export function Item({
  state,
  stateLabel = STATE_LABELS[state],
  children,
  ...rest
}: ItemProps): ReactElement {
  const direction = use(DirectionContext);
  const quiet = state === "todo" || (state === "done" && direction === "across");
  return usePart("li", item({ direction, current: state === "current" }), rest, {
    "aria-current": state === "current" ? "step" : undefined,
    "data-state": state,
    "data-quiet": quiet ? "" : undefined,
    children: (
      <>
        {direction === "down" ? <span aria-hidden="true" className={rail} /> : null}
        <span aria-hidden="true" className="ak:relative ak:pt-px">
          {state === "done" ? (
            <Status.Mark status="success" />
          ) : (
            <span className={marker({ state })} />
          )}
        </span>
        <div className={body()}>
          <Hidden>{stateLabel}</Hidden>
          {children}
        </div>
      </>
    ),
  });
}

export type TitleProps = PartProps<"span">;

/** What the step is. */
export function Title(props: TitleProps): ReactElement {
  return usePart("span", title(), props);
}

export type DetailProps = PartProps<"span">;

/** What the step means, or when it was done. */
export function Detail(props: DetailProps): ReactElement {
  return usePart("span", detail(), props);
}

export type ActionProps = PartProps<"div">;

/** The action that takes the current step, such as a button. */
export function Action(props: ActionProps): ReactElement {
  return usePart("div", action(), props);
}
