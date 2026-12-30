// The tests of the documentation drive Chromium over the built site, so they run in Node.
import { WAITS } from "../src/testing/waits.ts";

export default {
  test: {
    ...WAITS,
    include: ["tests/**/*.test.ts"],
  },
};
