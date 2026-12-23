// A sample module whose TypeScript suppressions carry no reason, or a reason in another form.
// @ts-nocheck
// oxlint-disable-next-line no-console
export const first = 1;
/* eslint-disable no-console */
// @ts-expect-error
export const second: string = 2;
// @ts-ignore: a reason after a colon, as TypeScript's own documentation writes one
export const third = 3;
// prettier-ignore
export const fourth = [
  1, 0,
  0, 1,
];
// oxfmt-ignore
export const fifth = [
  1, 0,
  0, 1,
];
