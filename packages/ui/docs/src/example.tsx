import { usePreview } from "@aikuora/sites/docs";
import { CodeBlock, Example as Frame, Theme } from "@aikuora/ui";
import type { ReactElement } from "react";

/** An example: a component of the examples module, which the build gave its highlighted `source`. */
export type ExampleOf = (() => ReactElement) & { source: string };

export interface ExampleProps {
  of: ExampleOf;
  /** What the example shows, above it. */
  title?: string;
}

/**
 * A live example with its source: the preview drawn in the theme and the accent the header's
 * selector chose for every example, and the code, highlighted when the page was built. The site's
 * mode, set in the header too, reaches it through the theme around the page.
 */
export function Example({ of: Live, title }: ExampleProps): ReactElement {
  const { theme, tokens } = usePreview();
  return (
    <Frame.Root title={title} className="my-ui-6">
      <Frame.Preview render={<Theme name={theme} tokens={tokens} />}>
        <Live />
      </Frame.Preview>
      <Frame.Code>
        {/* oxlint-disable-next-line react/no-danger -- Shiki's markup of the example's own code, written when the site is built; no caller's text reaches it */}
        <CodeBlock.Pre dangerouslySetInnerHTML={{ __html: Live.source }} />
      </Frame.Code>
    </Frame.Root>
  );
}
