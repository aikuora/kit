/**
 * What a surface says to a secondary button on it. On the page's ground the button is filled with a
 * surface, which would vanish on another one: a card in the same step, or a white one. So a surface
 * gives it a layer of the ink over whatever it is on, a step more under the pointer and a step less
 * when pressed. Private to the package: a builder's theme sets the tokens it is made of.
 */
export const lifted = [
  "ak:[--ak-secondary:var(--ui-press)]",
  "ak:[--ak-secondary-hover:--alpha(var(--ui-ink)/12.5%)]",
  "ak:[--ak-secondary-press:var(--ui-hover)]",
].join(" ");

/** What takes it back, and what a card gives a pill, where a page's own ground begins again inside a surface. */
export const grounded = [
  "ak:[--ak-secondary:initial]",
  "ak:[--ak-secondary-hover:initial]",
  "ak:[--ak-secondary-press:initial]",
  "ak:[--ak-pill:initial]",
].join(" ");

/** The same on a phone alone, for a card that is no card there. */
export const groundedOnPhone = [
  "ak:max-[481px]:[--ak-secondary:initial]",
  "ak:max-[481px]:[--ak-secondary-hover:initial]",
  "ak:max-[481px]:[--ak-secondary-press:initial]",
].join(" ");
