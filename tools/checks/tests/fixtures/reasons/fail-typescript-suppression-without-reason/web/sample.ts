// A sample module whose TypeScript suppressions carry no reason, or a reason in another form.
// oxlint-disable-next-line no-console
export const first = 1;
/* eslint-disable no-console */
// @ts-expect-error
export const second: string = 2;
// @ts-ignore: a reason after a colon, as TypeScript's own documentation writes one
export const third = 3;
