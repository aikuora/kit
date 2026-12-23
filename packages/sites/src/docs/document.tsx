import { HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";

/**
 * The HTML document of a TanStack Start site: its head, the page and the scripts that revive it. The
 * document itself is in Aikuora's theme, so its ground, past the page's edges too, is the theme's in
 * the mode the layout sets on it.
 */
export function DocsDocument({ children }: { children?: ReactNode }): ReactElement {
  return (
    <html lang="en" data-ui-theme="aikuora">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
