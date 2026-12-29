import { usePreview } from "@aikuora/sites/docs";
import { CodeBlock, Example as Frame, Prose, Theme } from "@aikuora/ui";
import { useSyncExternalStore } from "react";
import type { ReactElement } from "react";

import { screenOf } from "./screens.ts";

/** The mode the header's control set, which the site keeps on the document. */
const siteMode = () => document.documentElement.dataset["uiMode"] ?? "dark";

function watchSiteMode(changed: () => void): () => void {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributeFilter: ["data-ui-mode"] });
  return () => observer.disconnect();
}

/**
 * An example that is a page of its own: drawn in a window as wide as the column, where its `main`,
 * its `h1` and its height are a page's, with its source, and a link that opens it whole.
 */
export function Screen({ name }: { name: string }): ReactElement {
  const { theme, accent, tokens } = usePreview();
  const mode = useSyncExternalStore(watchSiteMode, siteMode, () => "dark");
  const screen = screenOf(name);
  if (screen === undefined) {
    throw new Error(`the documentation has no screen ${name}`);
  }
  const path = `${import.meta.env.BASE_URL}screens/${name}/`;
  const address = `${path}?${new URLSearchParams({ theme, mode, accent }).toString()}`;
  return (
    <>
      <Frame.Root title={screen.title} className="my-ui-6">
        <Frame.Preview
          className="overflow-hidden p-0 sm:p-0"
          render={<Theme name={theme} tokens={tokens} />}
        >
          <iframe
            key={address}
            src={address}
            title={`${screen.title}, the whole page`}
            loading="lazy"
            className="block h-[880px] w-full border-0"
          />
        </Frame.Preview>
        <Frame.Code>
          {/* oxlint-disable-next-line react/no-danger -- Shiki's markup of the example's own code, written when the site is built; no caller's text reaches it */}
          <CodeBlock.Pre dangerouslySetInnerHTML={{ __html: screen.Screen.source }} />
        </Frame.Code>
      </Frame.Root>
      <Prose.Paragraph>
        <Prose.Link href={path}>Open {screen.title.toLowerCase()} whole</Prose.Link>
      </Prose.Paragraph>
    </>
  );
}
