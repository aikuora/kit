import { createContext, use, useEffect, useId, useRef, useState } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";

import { Hidden } from "../../primitives/hidden/index.ts";
import { usePart } from "../../utils/part.ts";
import type { PartProps } from "../../utils/part.ts";
import { Button } from "../button/index.ts";
import { Tabs } from "../tabs/index.ts";
import { example } from "./example.variants.ts";

const look = example();

/** The code panel of the example around, whose text the copy button writes. */
const CodeContext = createContext<RefObject<HTMLDivElement | null>>({ current: null });

/** How long the copy button says it copied. */
const SAID = 2000;

/** Copies the code's text, and says so to the eye and to a screen reader. */
function useCopy(code: RefObject<HTMLDivElement | null>): [boolean, () => void] {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = () => {
    void navigator.clipboard.writeText(code.current?.textContent ?? "").then(() => {
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), SAID);
    });
  };
  return [copied, copy];
}

export type RootProps = Omit<PartProps<"figure">, "title"> & {
  /** What the example shows, above it; it names the example and its tabs. */
  title?: string;
  /**
   * The tab shown first.
   * @default 'preview'
   */
  defaultTab?: "preview" | "code";
  children?: ReactNode;
};

/**
 * A live example with its source: the preview and the code in two tabs under its title, and, on the
 * code's tab, a button that copies it and says so. It holds an `Example.Preview` and an
 * `Example.Code`.
 */
export function Root({
  title,
  defaultTab = "preview",
  children,
  ...rest
}: RootProps): ReactElement {
  const titleId = useId();
  const code = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<string>(defaultTab);
  const [copied, copy] = useCopy(code);
  const body = (
    <Tabs.Root value={tab} onValueChange={(value: string) => setTab(value)} className={look.tabs()}>
      <div className={look.bar()}>
        {title === undefined ? null : (
          <p id={titleId} className={look.title()}>
            {title}
          </p>
        )}
        <div className={look.controls()}>
          {tab === "code" ? (
            <Button.Root variant="ghost" size="sm" onClick={copy}>
              {copied ? "Copied" : "Copy code"}
            </Button.Root>
          ) : null}
          <Tabs.List aria-label={title === undefined ? "Example" : `${title}: preview or code`}>
            <Tabs.Tab value="preview">Preview</Tabs.Tab>
            <Tabs.Tab value="code">Code</Tabs.Tab>
          </Tabs.List>
        </div>
        <Hidden role="status">{copied ? "Copied" : ""}</Hidden>
      </div>
      <CodeContext value={code}>{children}</CodeContext>
    </Tabs.Root>
  );
  return usePart("figure", look.root(), rest, {
    "aria-labelledby": title === undefined ? undefined : titleId,
    children: body,
  });
}

export type PreviewProps = PartProps<"div">;

/**
 * The live example, on its stage. `render` draws the stage as another element, such as a `Theme`
 * that sets the theme and the accent the example draws in.
 */
export function Preview(props: PreviewProps): ReactElement {
  const stage = usePart("div", look.preview(), props);
  return <Tabs.Panel value="preview">{stage}</Tabs.Panel>;
}

export type CodeProps = PartProps<"div">;

/** The example's source, such as a `CodeBlock.Pre`; it stays in the page while the preview shows. */
export function Code(props: CodeProps): ReactElement {
  const ref = use(CodeContext);
  const panel = usePart("div", look.code(), { ...props, ref });
  return (
    <Tabs.Panel value="code" keepMounted>
      {panel}
    </Tabs.Panel>
  );
}
