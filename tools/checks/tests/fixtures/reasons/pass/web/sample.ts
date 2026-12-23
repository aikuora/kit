// A sample module whose every TypeScript suppression carries its reason.
// @ts-nocheck -- the sample is read as text, never compiled
// oxlint-disable-next-line no-console -- the sample prints on purpose
export const first = 1;
/* eslint-disable no-console -- as ESLint's own comment names the rule */
// @ts-expect-error -- a number is no string, on purpose
export const second: string = 2;
// @ts-ignore -- kept as the specification writes it
export const third = 3;
/* prettier-ignore */ // -- the matrix keeps its rows, which Oxfmt would join
export const fourth = [
  1, 0,
  0, 1,
];
/* oxfmt-ignore */ // -- the matrix keeps its rows, which Oxfmt would join
export const fifth = [
  1, 0,
  0, 1,
];
