import { lifted } from "../lift/index.ts";

/**
 * The surface of what floats over the page, a dialog's box or a menu's: the theme's overlay surface,
 * lifted to the top step, blurring what is under it, in the ink; it grows in from a touch smaller and
 * fades. Each part adds its own radius, padding and the speed it moves at.
 */
export const overlaySurface = [
  "ak:bg-surface-overlay ak:shadow-ui-3 ak:backdrop-blur-(--ui-blur-overlay) ak:text-ink",
  "ak:font-ui ak:outline-none",
  "ak:transition-[opacity,scale] ak:ease-ui ak:motion-reduce:transition-none",
  "ak:data-starting-style:scale-[0.98] ak:data-starting-style:opacity-0",
  "ak:data-ending-style:opacity-0",
  lifted,
];
