// The page of the guide's app in a browser, used as a person would: its parts are found by what they
// are, a box to write in and a link and buttons with a name, never by how it is made.

import { chromium } from "playwright";
import type { Browser, Locator, Page as Tab } from "playwright";

const SEEN_MS = 30_000;
const POLL_MS = 250;

/** Waits until `done` says so. */
async function until(done: () => Promise<boolean>, what: string): Promise<void> {
  const late = performance.now() + SEEN_MS;
  while (!(await done())) {
    if (performance.now() > late) throw new Error(`the page never ${what}`);
    await new Promise((next) => setTimeout(next, POLL_MS));
  }
}

/** Whether `shown`, a page's text, holds each of `values` besides in `message`, which a chat repeats. */
export function shows(shown: string, message: string, values: readonly string[]): boolean {
  // Where a line breaks depends on the page's width.
  const [page, repeated] = [shown, message].map((text) => text.replaceAll(/\s+/g, " "));
  const rest = (page ?? "").replaceAll(repeated ?? "", "");
  return values.every((value) => rest.includes(value));
}

export class Page {
  readonly #tab: Tab;

  constructor(tab: Tab) {
    this.#tab = tab;
  }

  /** Signs in; the local sign-in asks for no password. */
  async signIn(): Promise<void> {
    await this.#tab.getByRole("link", { name: "Sign in" }).click({ timeout: SEEN_MS });
    await this.#tab.getByRole("textbox").waitFor({ timeout: SEEN_MS });
  }

  /** Writes `message` to the agent, and waits until the page shows each of `values` with a button that approves. */
  async ask(message: string, values: readonly string[]): Promise<void> {
    await this.#tab.getByRole("textbox").fill(message);
    await this.#tab.getByRole("button", { name: "Send" }).click();
    await until(async () => {
      if (!(await this.#approval.isVisible())) return false;
      const text = await this.#tab.locator("body").innerText();
      return shows(text, message, values);
    }, "showed the write that waits, with its values and a button that approves it");
  }

  /** Writes `message` to the agent, and waits until the page has one `kind` of element more, which shows
   * each of `values`. */
  async see(message: string, kind: string, values: readonly string[]): Promise<void> {
    const drawn = this.#tab.locator(kind);
    const before = await drawn.count();
    await this.#tab.getByRole("textbox").fill(message);
    await this.#tab.getByRole("button", { name: "Send" }).click();
    await until(async () => {
      if ((await drawn.count()) !== before + 1) return false;
      return shows(await drawn.last().innerText(), message, values);
    }, `drew ${kind} with its values`);
  }

  /** Takes off the mark of the box number `at` of the list that waits. */
  async takeOut(at: number): Promise<void> {
    await this.#tab.getByRole("checkbox").nth(at).uncheck();
  }

  async approve(): Promise<void> {
    await this.#approval.click();
  }

  /** Waits until `done`, which reads what came of an approval. */
  async settled(done: () => Promise<boolean>): Promise<void> {
    await until(done, "sent what was approved");
  }

  get #approval(): Locator {
    return this.#tab.getByRole("button", { name: "Approve" });
  }
}

/** Opens `address` in a browser of its own, signs in, and closes it after `use`. */
export async function withPage(address: string, use: (page: Page) => Promise<void>): Promise<void> {
  const browser: Browser = await chromium.launch();
  try {
    const tab = await browser.newPage();
    await tab.goto(address);
    const page = new Page(tab);
    await page.signIn();
    await use(page);
  } finally {
    await browser.close();
  }
}
