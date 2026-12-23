import { codeToHast, codeToHtml, createCssVariablesTheme } from "shiki";

/**
 * Code as System v2 draws it: ink for keywords, grey for the rest, no colors. Each token carries a
 * `--code-` property, which the site's stylesheet sets from the theme's tokens, so the code follows
 * the site's mode with nothing else to choose.
 */
const theme = createCssVariablesTheme({
  name: "aikuora",
  variablePrefix: "--code-",
  fontStyle: true,
});

/**
 * Source code as highlighted HTML, drawn at build time so the page ships no highlighter: the `code`
 * element alone, which a `CodeBlock.Pre` holds, without the `pre` Shiki draws around it.
 */
export async function highlight(code: string, lang: string): Promise<string> {
  const html = await codeToHtml(code, { lang, theme });
  return html.replace(/^<pre[^>]*>/, "").replace(/<\/pre>$/, "");
}

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: { className?: string[]; dataLanguage?: string };
  children?: HastNode[];
}

const LANGUAGE = /^language-(.+)$/;

function codeOf(pre: HastNode): { lang: string; text: string } | null {
  const code = pre.children?.find((child) => child.tagName === "code");
  const lang = code?.properties?.className?.map((name) => LANGUAGE.exec(name)?.[1]).find(Boolean);
  const text = code?.children?.map((child) => child.value ?? "").join("");
  return lang === undefined || text === undefined ? null : { lang, text: text.replace(/\n$/, "") };
}

async function visit(node: HastNode): Promise<void> {
  for (const child of node.children ?? []) {
    const code = child.tagName === "pre" ? codeOf(child) : null;
    if (code === null) {
      await visit(child);
    } else {
      const hast = await codeToHast(code.text, { lang: code.lang, theme });
      const pre = hast.children[0] as HastNode;
      pre.properties = { ...pre.properties, dataLanguage: code.lang };
      Object.assign(child, pre);
    }
  }
}

/** A rehype plugin: turns each fenced code block of a page into its highlighted `pre`. */
export function rehypeHighlight(): (tree: HastNode) => Promise<void> {
  return visit;
}
