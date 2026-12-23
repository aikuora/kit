declare module "virtual:ui-api" {
  import type { ApiRow } from "docs-build/api.ts";

  const api: Record<string, ApiRow[]>;
  export default api;
}

declare module "virtual:docs-headings" {
  import type { Heading } from "docs-build/headings.ts";

  const headings: Record<string, Heading[]>;
  export default headings;
}
