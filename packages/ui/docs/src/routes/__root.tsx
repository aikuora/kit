import { DocsDocument } from "@aikuora/sites/docs";
import { Locale } from "@aikuora/ui";
import { Outlet, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

import styles from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({ links: [{ rel: "stylesheet", href: styles }] }),
  shellComponent: ({ children }: { children: ReactNode }) => (
    <DocsDocument>{children}</DocsDocument>
  ),
  component: () => (
    <Locale language="en">
      <Outlet />
    </Locale>
  ),
});
