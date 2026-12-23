// The tests of the documentation drive Chromium over the built site, so they run in Node.
export default {
  test: {
    include: ["tests/**/*.test.ts"],
    testTimeout: 60_000,
  },
};
