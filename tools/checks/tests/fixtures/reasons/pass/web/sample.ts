// A sample module whose every TypeScript suppression carries its reason.
// oxlint-disable-next-line no-console -- the sample prints on purpose
export const first = 1;
/* eslint-disable no-console -- as ESLint's own comment names the rule */
// @ts-expect-error -- a number is no string, on purpose
export const second: string = 2;
// @ts-ignore -- kept as the specification writes it
export const third = 3;
