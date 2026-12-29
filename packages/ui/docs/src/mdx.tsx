import { CodeBlock, Prose } from "@aikuora/ui";
import { Link } from "@tanstack/react-router";
import type { MDXComponents } from "mdx/types";
import type { ComponentProps, ReactElement, ReactNode } from "react";

import { Api } from "./api.tsx";
import { Example } from "./example.tsx";
import { Screen } from "./screen.tsx";

/** A link to another page of the documentation, drawn by the router so the visit stays in the page. */
function Doc({ to, children }: { to: string; children?: ReactNode }): ReactElement {
  return <Prose.Link render={<Link to={to} />}>{children}</Prose.Link>;
}

/** The name a fenced block's language is shown by. */
const LANGUAGES: Partial<Record<string, string>> = {
  sh: "Terminal",
  ts: "TypeScript",
  tsx: "TypeScript",
  css: "CSS",
};

/**
 * A fenced block of code, highlighted when the page was built, with its language above it. The
 * highlighter's own class and colors give way to the block's.
 */
function Pre({
  children,
  "data-language": language,
}: ComponentProps<"pre"> & { "data-language"?: string }): ReactElement {
  return (
    <CodeBlock.Root className="my-ui-5">
      {language === undefined ? null : (
        <CodeBlock.Label>{LANGUAGES[language] ?? language}</CodeBlock.Label>
      )}
      <CodeBlock.Pre>{children}</CodeBlock.Pre>
    </CodeBlock.Root>
  );
}

/** What a page's Markdown draws with, and the components every page can use. */
export const components: MDXComponents = {
  Api,
  Doc,
  Example,
  Screen,
  a: (props) => <Prose.Link {...props} />,
  h1: (props) => <Prose.Heading level={1} {...props} />,
  h2: (props) => <Prose.Heading level={2} {...props} />,
  h3: (props) => <Prose.Heading level={3} {...props} />,
  p: (props) => <Prose.Paragraph {...props} />,
  ul: (props) => <Prose.List {...props} />,
  ol: (props) => <Prose.List ordered {...props} />,
  li: (props) => <Prose.Item {...props} />,
  strong: (props) => <Prose.Strong {...props} />,
  pre: Pre,
  code: (props) => <Prose.Code {...props} />,
};
