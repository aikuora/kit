import { tv } from "../../utils/cn.ts";
import { focusRing } from "../focus/index.ts";

/**
 * The look of a link, wherever it is: the ink, underlined in the strong rule, the underline in the
 * accent under the pointer.
 */
export const linkLook = [
  "ak:rounded-[2px] ak:text-ink ak:underline ak:decoration-rule-strong ak:underline-offset-[3px]",
  "ak:transition-colors ak:duration-(--ui-duration-fast) ak:ease-ui ak:motion-reduce:transition-none",
  "ak:hover:decoration-accent-mark",
  focusRing,
];

/**
 * A link that takes its type from the words around it, as a button does too once what a browser
 * draws a button with is taken off. Under a finger, what takes the press reaches past the line,
 * and the line keeps its height.
 */
export const link = tv({
  base: [
    ...linkLook,
    "ak:relative ak:m-0 ak:cursor-pointer ak:appearance-none ak:border-0 ak:bg-transparent ak:p-0",
    "ak:text-start ak:[font:inherit] ak:[letter-spacing:inherit]",
    "ak:pointer-coarse:after:absolute ak:pointer-coarse:after:inset-x-0",
    "ak:pointer-coarse:after:-inset-y-ui-2 ak:pointer-coarse:after:content-['']",
  ],
});
