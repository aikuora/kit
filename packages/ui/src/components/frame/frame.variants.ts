import { focusRing } from "../../primitives/focus/index.ts";
import { tv } from "../../utils/cn.ts";

export const root = tv({
  base: "ak:box-border ak:flex ak:min-h-dvh ak:flex-col ak:bg-bg ak:text-ink ak:font-ui",
});
export const header = tv({
  base: "ak:box-border ak:flex ak:h-(--ui-nav-height) ak:items-center ak:gap-ui-3 ak:px-(--ui-gutter)",
});
export const logo = tv({ base: "ak:inline-flex ak:items-center ak:text-ink" });
export const content = tv({
  base: "ak:box-border ak:mx-auto ak:w-full ak:max-w-(--ui-page-width) ak:flex-1 ak:px-(--ui-gutter) ak:py-ui-7",
});

/** The site's name and logo as one link home: the name sits on the logo's baseline. */
export const brand = tv({
  base: [
    "ak:inline-flex ak:items-baseline ak:gap-[9px] ak:rounded-ui-sm ak:text-ink ak:no-underline",
    focusRing,
  ],
});

/** The site's name: on its own, a title; beside a logo, the quieter part of the brand the site is. */
export const name = tv({
  base: "ak:text-ink",
  variants: {
    beside: {
      false: "ak:text-title ak:font-semibold",
      true: "ak:text-lead ak:leading-none ak:font-(weight:--ui-weight-medium) ak:text-muted",
    },
  },
  defaultVariants: { beside: false },
});

/** A link of the header's navigation: the ink, underlined under the pointer. */
export const link = tv({
  base: ["ak:rounded-ui-sm ak:text-nav ak:text-ink ak:no-underline ak:hover:underline", focusRing],
});
