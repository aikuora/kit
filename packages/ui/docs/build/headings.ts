import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import type { Plugin } from "vite";

/** A heading of a page, as its index and the search list it. */
export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

/** A heading's id: its words, lower case, joined by hyphens; a second of the same is numbered. */
export function slugger(): (text: string) => string {
  const seen = new Map<string, number>();
  return (text) => {
    const base = text
      .toLowerCase()
      .replaceAll(/[^\p{L}\p{N}\s-]/gu, "")
      .trim()
      .replaceAll(/\s+/g, "-");
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };
}

const HEADING = /^(#{2,3}) (.+)$/;

/** The second and third level headings of a page's Markdown, in order, with their ids. */
export function headingsOf(markdown: string): Heading[] {
  const slug = slugger();
  let fenced = false;
  const found: Heading[] = [];
  for (const line of markdown.split("\n")) {
    fenced = line.startsWith("```") ? !fenced : fenced;
    const match = fenced ? null : HEADING.exec(line);
    if (match?.[1] !== undefined && match[2] !== undefined) {
      const text = match[2].replaceAll(/[`*_]/g, "").trim();
      found.push({ id: slug(text), text, level: match[1].length === 2 ? 2 : 3 });
    }
  }
  return found;
}

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const textOf = (node: HastNode): string => node.value ?? (node.children ?? []).map(textOf).join("");

/** A rehype plugin: gives each second and third level heading of a page its id, as the index has it. */
export function rehypeHeadingIds(): (tree: HastNode) => void {
  return (tree) => {
    const slug = slugger();
    const visit = (node: HastNode): void => {
      for (const child of node.children ?? []) {
        if (child.tagName === "h2" || child.tagName === "h3") {
          child.properties = { ...child.properties, id: slug(textOf(child).trim()) };
        } else {
          visit(child);
        }
      }
    };
    visit(tree);
  };
}

const HEADINGS_MODULE = "virtual:docs-headings";

/**
 * `virtual:docs-headings`: the headings of every page, by the folder of its Markdown, read when Vite
 * builds. The page index and the search are drawn from it, with no index kept anywhere else.
 */
export function headingsPlugin(root: string): Plugin {
  const pages = () =>
    readdirSync(root).filter((name) => {
      const file = join(root, name, "index.mdx");
      return statSync(join(root, name)).isDirectory() && statSync(file, { throwIfNoEntry: false });
    });
  return {
    name: "docs-headings",
    resolveId: (id) => (id === HEADINGS_MODULE ? `\0${HEADINGS_MODULE}` : null),
    load(id) {
      if (id !== `\0${HEADINGS_MODULE}`) {
        return null;
      }
      const headings = Object.fromEntries(
        pages().map((name) => {
          const file = join(root, name, "index.mdx");
          this.addWatchFile(file);
          return [name, headingsOf(readFileSync(file, "utf8"))];
        }),
      );
      return `export default ${JSON.stringify(headings)};`;
    },
  };
}
