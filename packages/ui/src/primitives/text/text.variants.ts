import { tv } from "../../utils/cn.ts";

export const text = tv({
  base: "ak:m-0",
  variants: {
    size: {
      meta: "ak:text-meta",
      nav: "ak:text-nav",
      body: "ak:text-body",
      title: "ak:text-title",
      lead: "ak:text-lead",
    },
    tone: {
      ink: "ak:text-ink",
      muted: "ak:text-muted",
    },
    family: {
      ui: "ak:font-ui",
      code: "ak:font-code",
    },
    weight: {
      body: "ak:font-(weight:--ui-weight-body)",
      medium: "ak:font-(weight:--ui-weight-medium)",
    },
  },
  defaultVariants: { size: "body", tone: "ink", family: "ui", weight: "body" },
});
