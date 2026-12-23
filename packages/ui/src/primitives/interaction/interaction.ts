/**
 * The states of a piece with no fill of its own that a person presses, such as a row of a chart
 * they pick from, and what is chosen among such pieces, shared by every component that has them so
 * each state looks the same wherever it is.
 */

/** Under the pointer the hover layer, and pressed the press layer, both the ink, translucent. */
export const pointerLayer = "ak:hover:bg-hover ak:active:bg-press";

/**
 * What is chosen in a group: lit by a press of the ink, as a chosen segment and a highlighted
 * option are, its words in the ink; in forced colors it keeps an edge, since its fill goes.
 */
export const chosenLook =
  "ak:bg-press ak:text-ink ak:forced-colors:border ak:forced-colors:border-solid";
