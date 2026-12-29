import { focusRing } from "../../primitives/focus/index.ts";
import { groundedOnPhone } from "../../primitives/lift/index.ts";
import { surface } from "../../primitives/surface/index.ts";
import { tv } from "../../utils/cn.ts";

/**
 * A page with one card in its middle, which keeps its width and its place whatever it asks. What is
 * close in meaning is close in space, in the package's steps: 8 pixels from a title to its lead, 16
 * between the parts of one group, 24 between groups, 40 from the logo to the title and from the
 * card's edge to what it holds. On a phone, 480 pixels or less, there is no card: the page is the
 * surface, what it asks takes its width, and every control is as high as a finger needs.
 */
export const cardLayout = tv({
  slots: {
    page: [
      "ak:box-border ak:flex ak:min-h-dvh ak:w-full ak:flex-col ak:items-center ak:bg-bg ak:px-ui-4",
      "ak:font-ui ak:leading-[1.45] ak:text-ink ak:antialiased",
      "ak:max-[481px]:[--ui-control-md:var(--ui-control-lg)]",
      "ak:max-[481px]:[--ui-control-sm:calc(var(--ui-space-6)+var(--ui-space-1))]",
      "ak:max-[481px]:ps-[max(var(--ui-space-5),env(safe-area-inset-left))]",
      "ak:max-[481px]:pe-[max(var(--ui-space-5),env(safe-area-inset-right))]",
    ],
    card: [
      surface({ padding: "none" }),
      "ak:mt-[72px] ak:flex ak:w-full ak:max-w-[416px] ak:flex-col ak:gap-ui-5 ak:rounded-ui-xl",
      "ak:bg-(image:--ui-light) ak:px-ui-6 ak:py-[40px] ak:shadow-ui-2",
      "ak:max-[481px]:mt-0 ak:max-[481px]:max-w-none ak:max-[481px]:rounded-none",
      "ak:max-[481px]:bg-transparent ak:max-[481px]:bg-none ak:max-[481px]:shadow-none",
      "ak:max-[481px]:px-0 ak:max-[481px]:pb-0",
      "ak:max-[481px]:pt-[calc(40px+env(safe-area-inset-top))]",
      groundedOnPhone,
      "ak:min-[481px]:[--ak-pill:var(--ui-press)]",
    ],
    logo: [
      "ak:mx-auto ak:-mt-ui-2 ak:mb-ui-2 ak:flex ak:p-ui-2 ak:rounded-ui-sm ak:text-ink",
      "ak:no-underline",
      focusRing,
    ],
    heading: "ak:flex ak:flex-col ak:gap-ui-2 ak:text-center",
    title: [
      "ak:m-0 ak:text-(length:--ui-step-1) ak:leading-[1.25] ak:font-(weight:--ui-weight-medium)",
      "ak:tracking-(--ui-tracking-heading) ak:text-ink ak:text-balance ak:wrap-anywhere",
    ],
    lead: "ak:m-0 ak:text-nav ak:leading-[1.5] ak:text-muted ak:text-balance ak:wrap-anywhere",
    body: "ak:flex ak:min-w-0 ak:flex-col ak:gap-ui-5",
    /**
     * A live line with nothing to say yet takes no room. A part the
     * page gives the focus to, which Tab never reaches, draws no ring: there is nothing to press.
     */
    section: [
      "ak:flex ak:min-w-0 ak:flex-col ak:gap-ui-4",
      "ak:[&>[role=status]:empty]:-mt-ui-4",
      "ak:[&>[tabindex='-1']]:outline-none",
    ],
    sectionTitle: [
      "ak:m-0 ak:text-nav ak:leading-[1.45] ak:font-(weight:--ui-weight-medium) ak:text-ink",
    ],
    actions: "ak:flex ak:flex-wrap ak:gap-ui-2 ak:[&>*]:flex-1",
    onPhone: "ak:hidden ak:max-[481px]:block",
    /**
     * Each link has room of its own above and below, more on a phone, and that room is what takes the
     * press, so no link's reach falls on the one beside it. The rule is part of the 24 pixels above.
     */
    links: [
      "ak:flex ak:flex-col ak:gap-ui-2 ak:border-0 ak:border-t ak:border-solid ak:border-rule",
      "ak:pt-[calc(var(--ui-space-5)-1px)] ak:text-center ak:text-nav ak:leading-[1.5] ak:text-muted ak:[&>p]:m-0",
      "ak:[&>p>:is(a,button)]:inline-block ak:[&>p>:is(a,button)]:py-[2px]",
      "ak:[&>p>:is(a,button)]:text-center",
      "ak:max-[481px]:[&>p>:is(a,button)]:py-ui-2 ak:[&>p>:is(a,button)]:after:inset-y-0",
    ],
    footer: [
      "ak:mt-auto ak:flex ak:justify-center ak:pt-ui-7 ak:pb-ui-5 ak:text-meta ak:text-muted",
      "ak:max-[481px]:pb-[calc(var(--ui-space-4)+env(safe-area-inset-bottom))]",
    ],
  },
});
