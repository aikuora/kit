import type { Page } from "playwright";

/**
 * Opens `address` and waits until the page is alive. A page is served drawn, and until its scripts
 * run it ignores a click and what its address or an earlier visit asks for; on a slow machine that
 * is long after its last file has arrived. The page's first effect sets the mode on the document,
 * which the served file does not have.
 */
export async function visit(page: Page, address: string): Promise<void> {
  await page.goto(address, { waitUntil: "networkidle" });
  await page.locator("html[data-ui-mode]").waitFor({ state: "attached" });
  // A color a scan reads must have arrived, so none is read in the middle of a transition.
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
}
