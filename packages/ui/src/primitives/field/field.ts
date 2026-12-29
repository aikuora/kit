import { tv } from "../../utils/cn.ts";
import { focusRing } from "../focus/index.ts";

/** The ring a field draws while it, or anything inside it, has focus. */
const RING_WITHIN = [
  "ak:outline-none ak:focus-within:outline-solid ak:focus-within:outline-(length:--ui-focus-width)",
  "ak:focus-within:outline-focus ak:focus-within:outline-offset-(--ui-focus-offset)",
];

/**
 * The type of what is entered in a field, on a phone: iOS zooms the page into a control whose text is
 * under 16 pixels. A phone is a narrow screen, or one a finger points at, since held on its side it is
 * wide.
 */
export const enteredText = [
  "ak:max-sm:text-[length:max(16px,var(--ui-text-title))]",
  "ak:pointer-coarse:text-[length:max(16px,var(--ui-text-title))]",
].join(" ");

/**
 * The look of a field, defined once: the theme's field edge and ground, a well's inset shadow, the
 * small radius, a height from the control scale, a stronger edge under the pointer, and the focus
 * ring. A field whose value is refused (`aria-invalid`) draws the failure's ink on its edge, under
 * the pointer too; a disabled one lies flat on the disabled fill, its words muted, its edge still
 * under the pointer. A text field draws it on its input; a part that holds its input beside a glyph
 * draws it on the holder, ringed while anything inside has focus (`within`); a button that opens a
 * search draws it on itself, so it reads as the field it opens. A field that is a surface's own,
 * such as a command palette's, is `bare`: the field's type and height on the surface itself, with
 * no edge, no ground and no ring, since where the focus is goes without saying.
 */
export const fieldSurface = tv({
  base: "ak:box-border ak:m-0 ak:font-ui ak:text-ink",
  variants: {
    size: {
      sm: "ak:h-(--ui-control-sm) ak:text-nav",
      md: "ak:h-(--ui-control-md) ak:text-nav",
      lg: "ak:h-(--ui-control-lg) ak:text-body",
    },
    bare: {
      false: [
        "ak:rounded-ui-sm ak:border ak:border-solid ak:border-field-edge ak:bg-field-bg",
        "ak:shadow-ui-well ak:transition-[border-color] ak:duration-(--ui-duration-fast)",
        "ak:ease-ui ak:motion-reduce:transition-none ak:hover:border-field-edge-hover",
        "ak:aria-invalid:border-status-bad-ink",
        "ak:disabled:cursor-not-allowed ak:disabled:border-field-edge ak:disabled:bg-fill-disabled",
        "ak:disabled:text-disabled ak:disabled:shadow-none",
      ],
      true: "ak:outline-none",
    },
    within: { false: "", true: "" },
  },
  compoundVariants: [
    { bare: false, within: false, class: focusRing },
    { bare: false, within: true, class: RING_WITHIN },
  ],
  defaultVariants: { size: "md", within: false, bare: false },
});
