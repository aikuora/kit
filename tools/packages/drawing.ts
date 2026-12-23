import { isTest, readRepoFile, repoFiles } from "./sources.ts";
import type { Violation } from "./violation.ts";

export const RULE = "drawing";

/**
 * A site's code, which arranges `@aikuora/ui`'s components and draws none of its own, and the
 * prefix its classes carry: the kit for sites writes `sk:`, the kit's documentation none.
 */
const SITES: readonly { path: RegExp; prefix: string }[] = [
  { path: /^packages\/sites\/src\/.*\.tsx?$/, prefix: "sk:" },
  { path: /^packages\/ui\/docs\/src\/.*\.tsx?$/, prefix: "" },
];

/**
 * The elements a control is drawn with; a site takes each from `@aikuora/ui` instead. An `svg` that
 * is an image named for a reader, such as a logo, is artwork, not a control's glyph.
 */
const CONTROL_ELEMENT = /<(button|input|select|textarea|svg|kbd|dialog)\b([^>]*)/g;
const ARTWORK = /\brole="img"/;

/** A utility class of the sites' prefix: `sk:`, its variants, then the utility. */
const UTILITY = /\bsk:[^\s"'`{}]+/g;

/** A string the code writes, between quotes or backticks, in which classes without a prefix sit. */
const LITERAL = /"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g;

/**
 * A class without a prefix: a utility with a dash, a colon or brackets, never a plain word; it may
 * open with an arbitrary variant, such as `[&>h1+p]:`.
 */
const PLAIN_UTILITY = /^[!-]?([a-z][\w-]*(-|:|\[)|\[[^\]]*\]:)\S*$/;

/** The variants that answer a control's state: a class under one styles a control. */
const STATE_VARIANT =
  /^(hover|focus|focus-visible|focus-within|active|disabled|enabled|checked|placeholder|group-.+|peer-.+|aria-.+|data-(highlighted|active|popup-open|checked|disabled|selected|pressed))$/;

/**
 * The utilities that paint: fill, edge, shadow, radius, ring, type and motion. The page's own ground,
 * `bg-bg`, is the one fill a layout may lay under a region.
 */
const PAINT =
  /^-?(bg-(?!bg$).+|shadow(-.+)?|rounded(-.+)?|border(-.+)?|outline(-.+)?|ring(-.+)?|text-.+|font-.+|tracking-.+|leading-.+|underline|no-underline|decoration-.+|cursor-.+|fill-.+|stroke-.+|transition(-.+)?|duration-.+|ease-.+|opacity-.+|animate-.+)$/;

/** How much deeper in brackets `char` goes: one for an opening one, minus one for a closing one. */
const DEPTH: Partial<Record<string, number>> = { "[": 1, "(": 1, "]": -1, ")": -1 };

/** A class split at each colon that sits outside its brackets. */
function splitOutsideBrackets(token: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  [...token].forEach((char, index) => {
    depth += DEPTH[char] ?? 0;
    if (char === ":" && depth === 0) {
      parts.push(token.slice(start, index));
      start = index + 1;
    }
  });
  return [...parts, token.slice(start)];
}

/**
 * `sk:md:hover:bg-x` as its variants and its utility, the colons inside brackets kept; a class
 * without a prefix is read the same way, `md:hover:bg-x`.
 */
export function partsOf(token: string, prefix = "sk:"): { variants: string[]; utility: string } {
  const parts = splitOutsideBrackets(token);
  const rest = prefix === "" ? parts : parts.slice(1);
  return { variants: rest.slice(0, -1), utility: rest.at(-1) ?? "" };
}

/** Why `token` styles a control, or null when it only lays out. */
function drawsWith(token: string, prefix: string): string | null {
  const { variants, utility } = partsOf(token, prefix);
  const state = variants.find((variant) => STATE_VARIANT.test(variant));
  if (state !== undefined) {
    return `a class answers a control's state (${token})`;
  }
  return PAINT.test(utility) ? `a class paints (${token})` : null;
}

/** The classes a line writes: each `sk:` token, or, without a prefix, each utility in its strings. */
function classesOf(line: string, prefix: string): string[] {
  if (prefix !== "") {
    return [...line.matchAll(UTILITY)].map(([token]) => token);
  }
  return [...line.matchAll(LITERAL)]
    .flatMap(([, double, single, tick]) => (double ?? single ?? tick ?? "").split(/\s+/))
    .filter((token) => PLAIN_UTILITY.test(token));
}

/** Each element a control is drawn with, by the line it opens on. */
function elementsOf(path: string, text: string): Violation[] {
  return [...text.matchAll(CONTROL_ELEMENT)]
    .filter(([, name, attributes]) => !(name === "svg" && ARTWORK.test(attributes ?? "")))
    .map((match) => ({
      path,
      line: text.slice(0, match.index).split("\n").length,
      rule: RULE,
      message: `draws a <${match[1]}> itself`,
    }));
}

export function judgeText(path: string, text: string, prefix = "sk:"): Violation[] {
  const classes = text.split("\n").flatMap((line, index) =>
    classesOf(line, prefix).flatMap((token) => {
      const why = drawsWith(token, prefix);
      return why === null ? [] : [{ path, line: index + 1, rule: RULE, message: why }];
    }),
  );
  return [...elementsOf(path, text), ...classes].sort((a, b) => a.line - b.line);
}

/**
 * A site draws no control: every button, field, menu, key, glyph, table, frame or other piece with a
 * look of its own comes from `@aikuora/ui`. In a site's code, outside its tests, the check rejects an
 * element a control is drawn with and a class that paints or answers a control's state; what is left
 * is layout.
 */
export function run(root: string): Violation[] {
  return repoFiles(root).flatMap((path) => {
    const site = SITES.find(({ path: pattern }) => pattern.test(path));
    return site === undefined || isTest(path)
      ? []
      : judgeText(path, readRepoFile(root, path), site.prefix);
  });
}
