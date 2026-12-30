// The starter's test system, started as its `dev` script starts it and asked over HTTP.
import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { SALES } from "../../examples/starter/systems/sales/sales.ts";

const SYSTEM = fileURLToPath(new URL("../../examples/starter/systems/sales/", import.meta.url));
const KEY = "the-key-it-is-given";
/** What a call's answer may hold, at most. */
const ANSWER_MAX_BYTES = 64 * 1024;

let system: ChildProcess;
let address = "";

beforeAll(async () => {
  const env = { ...process.env, HOST: "127.0.0.1", PORT: "0", SALES_API_KEY: KEY };
  const child = spawn(process.execPath, ["server.ts"], {
    cwd: SYSTEM,
    env,
    stdio: ["ignore", "pipe", "inherit"],
  });
  system = child;
  for await (const chunk of child.stdout) {
    const port = /port: (\d+)/.exec(String(chunk))?.[1];
    address = `127.0.0.1:${port}`;
    if (port !== undefined) return;
  }
  throw new Error("the sales system never listened");
});

afterAll(() => {
  system.kill();
});

function ask(path: string, key = KEY, method = "GET"): Promise<Response> {
  return fetch(`http://${address}${path}`, { method, headers: { authorization: `Bearer ${key}` } });
}

describe("the starter's test system", () => {
  it("starts with Node alone, by its `dev` script", () => {
    const manifest: unknown = JSON.parse(readFileSync(`${SYSTEM}package.json`, "utf8"));
    expect(manifest).toMatchObject({ scripts: { dev: "node server.ts" } });
    expect(manifest).not.toHaveProperty("dependencies");
  });

  it("lists its 500 sales, each month with some, in an answer a call can take", async () => {
    const text = await (await ask("/sales")).text();
    expect(Buffer.byteLength(text)).toBeLessThan(ANSWER_MAX_BYTES);
    expect(JSON.parse(text)).toEqual(SALES);
    expect(SALES).toHaveLength(500);
    const months = new Set(SALES.map(({ day }) => day.slice(0, 7)));
    expect([...months]).toEqual([1, 2, 3, 4, 5, 6].map((month) => `2026-0${month}`));
  });

  it("answers nothing without its key, to a write or at another address", async () => {
    expect((await ask("/sales", "another")).status).toBe(401);
    expect((await ask("/sales", KEY, "POST")).status).toBe(404);
    expect((await ask("/")).status).toBe(404);
  });
});
