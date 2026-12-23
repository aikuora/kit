// Vite+ runs Oxfmt, Oxlint and Vitest on the repository's TypeScript with the limits of the
// system's TypeScript standards; warnings fail the lint task. A web app draws text its users wrote,
// so no React component may set markup from a string.
import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: {
    printWidth: 100,
  },
  lint: {
    plugins: ["eslint", "typescript", "unicorn", "oxc", "react"],
    rules: {
      "max-lines": ["error", { max: 400 }],
      "max-lines-per-function": ["error", { max: 60 }],
      "max-depth": ["error", { max: 4 }],
      "max-params": ["error", { max: 5 }],
      complexity: ["error", { max: 10 }],
      "typescript/no-explicit-any": "error",
      "react/no-danger": "error",
    },
    overrides: [
      {
        files: ["**/*.test.ts", "**/*.test.tsx", "**/tests/**/*.test.ts"],
        rules: { "max-lines": "off", "max-lines-per-function": "off" },
      },
      {
        // The React plugin turns these two on with it, and the standards do not ask for them; what
        // they flag is done on purpose: a part reads the browser once drawn, so the server's draw and
        // the browser's first one agree, and a map keeps its nodes in a ref its parent owns. Only
        // the packages in packages/ turn them off; the examples keep them.
        files: ["packages/**"],
        rules: { "react/set-state-in-effect": "off", "react/immutability": "off" },
      },
    ],
  },
  // Only the repository's own tools, never the engine's checkout in target/. Coverage measures the
  // Node checks in tools/packages.
  test: {
    include: ["tools/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["tools/packages/**/*.ts"],
      reporter: ["text-summary"],
    },
  },
});
