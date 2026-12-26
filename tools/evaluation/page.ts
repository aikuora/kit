// An app's page in a browser, used as a person would who never saw its code: its parts are found by
// what they are, a box to write in and buttons with a name, never by how it is made.

import { chromium } from "playwright";
import type { Browser, Locator, Page as Tab } from "playwright";

const SEEN_MS = 30_000;
const POLL_MS = 250;
const SIGN_IN = /sign in|log in|continue/i;
const SEND = /send|ask|submit/i;
const APPROVE = /^\s*(approve|yes|confirm|allow)/i;
const REJECT = /^\s*(reject|no\b|deny|decline|refuse)/i;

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

/** A button or a link with a name. */
const control = (tab: Tab, name: RegExp): Locator =>
  tab.getByRole("button", { name }).or(tab.getByRole("link", { name })).first();

export class Page {
  readonly #tab: Tab;

  constructor(tab: Tab) {
    this.#tab = tab;
  }

  /** Signs in, when the page asks for it; the local sign-in asks for no password. */
  async signIn(): Promise<void> {
    const box = this.#tab.getByRole("textbox").first();
    const enter = control(this.#tab, SIGN_IN);
    await box.or(enter).first().waitFor({ timeout: SEEN_MS });
    if (await box.isVisible()) return;
    await enter.click();
    await box.waitFor({ timeout: SEEN_MS });
  }

  /** Writes `message` to the agent, and waits until the page shows each of `values` with a button that approves. */
  async ask(message: string, values: readonly string[]): Promise<void> {
    const box = this.#tab.getByRole("textbox").first();
    await box.fill(message);
    const send = control(this.#tab, SEND);
    await ((await send.isVisible()) ? send.click() : box.press("Enter"));
    await until(async () => {
      if (!(await this.#button(true).isVisible())) return false;
      const text = await this.#tab.locator("body").innerText();
      return shows(text, message, values);
    }, "showed the write that waits, with its values and a button that approves it");
  }

  async answer(approved: boolean): Promise<void> {
    await this.#button(approved).click();
  }

  /** Waits until `done`, which reads what came of an answer. */
  async settled(done: () => Promise<boolean>): Promise<void> {
    await until(done, "sent what was approved");
  }

  #button(approved: boolean): Locator {
    const name = approved ? APPROVE : REJECT;
    return this.#tab.getByRole("button", { name }).first();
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
