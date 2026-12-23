// The documentation's build: TanStack Start prerenders every page into a static site served under
// `/ui/`, MDX turns each page's Markdown into a component, and Tailwind writes its styles.
import mdx from "@mdx-js/rollup";
import tailwind from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";

import { headingsPlugin, rehypeHeadingIds } from "./build/headings.ts";
import { apiPlugin, examplesPlugin } from "./build/plugins.ts";
import { rehypeHighlight } from "./build/highlight.ts";

// A plain object, not `defineConfig`: its types and the plugins' come from copies of Vite that
// TypeScript 7 cannot compare.
export default {
  base: "/ui/",
  plugins: [
    apiPlugin(import.meta.dirname),
    headingsPlugin(import.meta.dirname),
    examplesPlugin(),
    { enforce: "pre", ...mdx({ rehypePlugins: [rehypeHeadingIds, rehypeHighlight] }) },
    tailwind(),
    tanstackStart({ prerender: { enabled: true, crawlLinks: true } }),
    react({ include: /\.(mdx|js|jsx|ts|tsx)$/ }),
  ],
};
