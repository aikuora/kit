import { toRgba } from "./colors.ts";

/** What a custom property computes to at `element`. */
export function tokenAt(element: Element, name: string): string {
  return getComputedStyle(element).getPropertyValue(name).trim();
}

/** The color a custom property computes to at `element`, as red, green, blue and alpha. */
export function colorTokenAt(element: Element, name: string) {
  return toRgba(tokenAt(element, name));
}

/** The one element matching `selector` in `host`; the test fails if there is none. */
export function find(host: Element, selector: string): HTMLElement {
  const found = host.querySelector<HTMLElement>(selector);
  if (found === null) {
    throw new Error(`nothing matches ${selector}`);
  }
  return found;
}

/**
 * What the last style rule matching `element` gives `name` outside every `@supports` rule: what a
 * browser that fails each condition gives it there. The test fails if no such rule gives it. It
 * goes by the rules' order alone, not by specificity nor by `@media` conditions, so it holds only
 * while the themes give these tokens in rules of equal or rising specificity and in no `@media`.
 */
export function unconditionalAt(element: Element, name: string): string {
  let value = "";
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSSupportsRule) {
        continue;
      }
      if (rule instanceof CSSStyleRule && element.matches(rule.selectorText)) {
        value = rule.style.getPropertyValue(name).trim() || value;
      }
      if (rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule) {
        visit(rule.cssRules);
      }
    }
  };
  for (const sheet of document.styleSheets) {
    visit(sheet.cssRules);
  }
  if (value === "") {
    throw new Error(`no rule outside @supports gives ${name}`);
  }
  return value;
}
