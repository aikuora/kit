// How long the tests of the packages wait, in milliseconds. A wait ends as soon as what it waits for
// arrives, so a longer limit slows no test that passes; it only lets a machine with little to spare
// arrive. On one, a dialog can take two seconds to leave the page, past the one second a poll waits
// by default.

/** The longest one state is waited for, by `expect.poll`. */
const STATE = 15_000;

/** The longest a whole test lasts: one that scans a page in every look takes over a minute there. */
const TEST = 180_000;

/** The longest a preparation lasts, such as starting a browser and opening its first page. */
const PREPARATION = 60_000;

/** The limits, as the `test` block of a Vitest configuration takes them. */
export const WAITS = {
  testTimeout: TEST,
  hookTimeout: PREPARATION,
  expect: { poll: { timeout: STATE } },
} as const;
