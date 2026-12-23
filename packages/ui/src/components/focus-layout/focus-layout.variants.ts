import { focusRing } from "../../primitives/focus/index.ts";
import { tv } from "../../utils/cn.ts";

/** The whole page, on the ground, lit from above by the stage's light. */
export const root = tv({
  slots: {
    page: "ak:relative ak:flex ak:min-h-dvh ak:flex-col ak:bg-bg ak:font-ui ak:text-ink",
    light: [
      "ak:pointer-events-none ak:absolute ak:inset-x-0 ak:top-0 ak:h-[520px]",
      "ak:bg-(image:--ui-stage-light)",
    ],
  },
});

/** Where the person came from on one side, what the task is about in the middle, them on the other. */
export const header = tv({
  base: [
    "ak:relative ak:z-10 ak:box-border ak:grid ak:h-14 ak:grid-cols-[1fr_auto_1fr] ak:items-center",
    "ak:gap-ui-3 ak:px-ui-3 ak:md:px-ui-5",
  ],
});

export const back = tv({
  slots: {
    root: [
      "ak:col-start-1 ak:row-start-1 ak:inline-flex ak:h-9 ak:items-center ak:gap-ui-2",
      "ak:justify-self-start ak:rounded-ui-sm ak:px-ui-2 ak:text-nav ak:text-muted ak:no-underline",
      "ak:transition-colors ak:duration-(--ui-duration-fast) ak:ease-ui ak:motion-reduce:transition-none",
      "ak:hover:bg-hover ak:hover:text-ink",
      focusRing,
    ],
    words: "ak:max-sm:sr-only",
  },
});

export const context = tv({
  base: [
    "ak:col-start-2 ak:row-start-1 ak:flex ak:min-w-0 ak:items-center ak:gap-ui-2 ak:text-nav",
    "ak:text-muted",
  ],
});

export const end = tv({
  base: [
    "ak:col-start-3 ak:row-start-1 ak:flex ak:items-center ak:justify-end ak:gap-ui-2",
    "ak:text-meta ak:text-muted",
  ],
});

/** One narrow column that reads from top to bottom; wider for a task that shows more side by side. */
export const body = tv({
  base: [
    "ak:relative ak:z-[1] ak:mx-auto ak:box-border ak:flex ak:w-full ak:flex-1 ak:flex-col",
    "ak:gap-ui-6 ak:px-ui-4 ak:pt-ui-6 ak:pb-ui-8 ak:md:pt-ui-8",
  ],
  variants: {
    wide: { false: "ak:max-w-[680px]", true: "ak:max-w-[880px]" },
  },
  defaultVariants: { wide: false },
});

export const heading = tv({ base: "ak:flex ak:flex-col ak:gap-ui-3" });

export const eyebrow = tv({
  base: "ak:flex ak:items-center ak:gap-ui-2 ak:text-meta ak:leading-snug ak:text-muted",
});

/** The question the task asks, in the display weight. */
export const title = tv({
  base: [
    "ak:m-0 ak:text-[28px] ak:leading-[1.12] ak:font-(weight:--ui-weight-display)",
    "ak:tracking-(--ui-tracking-heading) ak:text-ink ak:text-balance ak:md:text-[40px]",
  ],
});

export const lead = tv({
  base: "ak:m-0 ak:text-lead ak:leading-[1.5] ak:text-muted ak:text-pretty",
});

export const section = tv({ base: "ak:flex ak:flex-col ak:gap-ui-3" });

export const sectionTitle = tv({
  base: "ak:m-0 ak:text-meta ak:font-(weight:--ui-weight-medium) ak:text-muted",
});

/**
 * The decision, held at the foot of the screen so it is always in reach, over the page seen
 * through it, blurred. On a phone its actions share the width.
 */
export const footer = tv({
  slots: {
    bar: [
      "ak:sticky ak:bottom-0 ak:z-20 ak:mt-auto ak:bg-bg/80 ak:backdrop-blur-[18px]",
      "ak:shadow-[inset_0_1px_0_var(--ui-rule)]",
    ],
    inner: [
      "ak:mx-auto ak:box-border ak:flex ak:w-full ak:max-w-[680px] ak:flex-col ak:gap-ui-3",
      "ak:px-ui-4 ak:py-ui-3 ak:sm:flex-row ak:sm:items-center ak:sm:py-ui-4",
    ],
  },
});

export const note = tv({
  base: [
    "ak:flex ak:min-w-0 ak:flex-1 ak:items-center ak:gap-ui-2 ak:text-meta ak:leading-snug",
    "ak:text-muted",
  ],
});

export const actions = tv({
  base: "ak:flex ak:items-center ak:gap-ui-2 ak:sm:ml-auto ak:max-sm:[&>*]:flex-1",
});
