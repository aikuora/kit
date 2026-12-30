// The package's own Vite+ configuration: the build of its compiled stylesheet, which Tailwind
// writes from the components' classes, and the browser tests, which draw the components with that
// same stylesheet and read what Chromium computes.
import { rmSync } from "node:fs";
import { join } from "node:path";

import tailwind from "@tailwindcss/vite";
import type { Plugin } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";

import { WAITS } from "./src/testing/waits.ts";

// Only the stylesheet leaves this build; tsc writes the package's code.
const stylesheetOnly: Plugin = {
  name: "stylesheet-only",
  writeBundle(options, bundle) {
    for (const name of Object.keys(bundle)) {
      if (name.endsWith(".js") && options.dir !== undefined) {
        rmSync(join(options.dir, name));
      }
    }
  },
};

// A plain object, not `defineConfig`: its types and the Tailwind plugin's come from two copies of
// Vite, which TypeScript 7 cannot compare.
export default {
  plugins: [tailwind(), stylesheetOnly],
  build: {
    outDir: "dist",
    emptyOutDir: false,
    lib: { entry: "build/styles.ts", formats: ["es"], cssFileName: "styles" },
  },
  // Vite would find these during the first run and reload the page under the tests, with a second
  // copy of React for what it found late.
  optimizeDeps: {
    include: [
      "vite-plus/test/browser",
      "d3-scale",
      "d3-shape",
      "qr",
      "qr/decode.js",
      "react",
      "react-dom",
      "react-dom/client",
      "react-dom/server",
      "@base-ui/react/autocomplete",
      "@base-ui/react/button",
      "@base-ui/react/collapsible",
      "@base-ui/react/dialog",
      "@base-ui/react/field",
      "@base-ui/react/menu",
      "@base-ui/react/meter",
      "@base-ui/react/otp-field",
      "@base-ui/react/progress",
      "@base-ui/react/tabs",
      "@base-ui/react/toggle",
      "@base-ui/react/toggle-group",
      "@base-ui/react/use-render",
    ],
  },
  test: {
    ...WAITS,
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/testing/setup.ts"],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
};
