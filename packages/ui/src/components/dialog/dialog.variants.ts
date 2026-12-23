import { overlaySurface } from "../../primitives/overlay/index.ts";
import { scrim } from "../../primitives/scrim/index.ts";
import { tv } from "../../utils/cn.ts";

/** The page behind an open dialog: the theme's scrim, so the dialog is all that reads. */
export const backdrop = tv({ base: scrim });

export const viewport = tv({
  base: "ak:fixed ak:inset-0 ak:z-50 ak:flex ak:justify-center ak:overflow-y-auto ak:px-ui-4",
  variants: {
    placement: {
      center: "ak:items-center ak:py-ui-6",
      top: "ak:items-start ak:pt-[min(14vh,8rem)] ak:pb-ui-6",
      side: "ak:items-stretch ak:justify-end ak:p-0 ak:sm:p-ui-2",
    },
  },
  defaultVariants: { placement: "center" },
});

/**
 * The dialog: the overlay surface, its largest radius, shrinking a touch as it goes. At the side, it
 * is a sheet as tall as the screen, sliding in from the end; on a phone it covers the whole screen.
 * Its parts take the sheet's own room: a `Header`, a `Body` that scrolls, and a `Footer` under a rule.
 */
export const popup = tv({
  base: [
    ...overlaySurface,
    "ak:group/dialog ak:relative ak:box-border ak:flex ak:w-full ak:flex-col ak:gap-ui-3",
    "ak:rounded-ui-xl ak:duration-(--ui-duration) ak:data-ending-style:scale-[0.98]",
  ],
  variants: {
    size: {
      sm: "ak:max-w-sm ak:p-ui-5",
      md: "ak:max-w-lg ak:p-ui-5",
      lg: "ak:max-w-2xl ak:p-ui-2",
    },
    placement: {
      center: "",
      top: "",
      side: [
        "ak:h-full ak:max-w-[460px] ak:gap-0 ak:overflow-hidden ak:rounded-none ak:p-0",
        "ak:sm:rounded-ui-xl ak:[&>*]:px-ui-5 ak:transition-[opacity,translate]",
        "ak:data-starting-style:translate-x-6 ak:data-ending-style:translate-x-6",
        "ak:data-starting-style:scale-100 ak:data-ending-style:scale-100",
      ],
    },
  },
  defaultVariants: { size: "md", placement: "center" },
});

/** A sheet's head: its title, and anything beside it, such as a count. */
export const header = tv({
  base: [
    "ak:flex ak:items-center ak:gap-ui-3",
    "ak:group-data-[placement=side]/dialog:pt-ui-5 ak:group-data-[placement=side]/dialog:pb-ui-3",
  ],
});

/** What a sheet holds, which scrolls when it is taller than the screen. */
export const body = tv({
  base: [
    "ak:min-h-0 ak:flex-1 ak:overflow-y-auto",
    "ak:group-data-[placement=side]/dialog:pb-ui-5",
  ],
});

/** The dialog's name: `md` in the type of a title, `lg` a display line for a page-sized decision. */
export const title = tv({
  base: "ak:m-0 ak:text-ink",
  variants: {
    size: {
      md: "ak:text-title ak:font-(weight:--ui-weight-medium)",
      lg: [
        "ak:text-[22px] ak:leading-tight ak:font-(weight:--ui-weight-display)",
        "ak:tracking-(--ui-tracking-heading)",
      ],
    },
  },
  defaultVariants: { size: "md" },
});
export const description = tv({ base: "ak:m-0 ak:text-body ak:leading-[1.6] ak:text-muted" });
/** The row of actions at the end; in a sheet, held at its foot under a rule. */
export const footer = tv({
  base: [
    "ak:mt-ui-2 ak:flex ak:flex-wrap ak:items-center ak:justify-end ak:gap-ui-2",
    "ak:group-data-[placement=side]/dialog:mt-0 ak:group-data-[placement=side]/dialog:py-ui-4",
    "ak:group-data-[placement=side]/dialog:justify-start",
    "ak:group-data-[placement=side]/dialog:shadow-[inset_0_1px_0_var(--ui-rule)]",
  ],
});
