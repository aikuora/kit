import { tmpdir } from "node:os";

import { expect, it } from "vite-plus/test";

import { Session } from "./terminal.ts";

const SHOWN_MS = 10_000;

/** A command that asks once, only in a terminal, says what it was answered and never ends by itself. */
const ASKING = `node -e '
  if (!process.stdin.isTTY || !process.stdout.isTTY) process.exit(1);
  process.stdout.write("Go on? [y/N] ");
  process.stdin.on("data", (text) => console.log("answered: " + String(text).trim() + "."));
'`;

it("types to a command in a terminal, reads what it shows, and stops it", async () => {
  const session = new Session(ASKING, tmpdir(), {});
  try {
    await session.until("Go on? [y/N] ", SHOWN_MS);
    session.type("y");
    expect(await session.line(/^answered: (.*)\.$/, SHOWN_MS)).toBe("y");
  } finally {
    await session.stop();
  }
  await expect(session.until("more", SHOWN_MS)).rejects.toThrow('never showed "more"');
});
