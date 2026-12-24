// The notes example's test system, started as its `dev` script starts it and asked over HTTP. The
// test lives here because the example must hold no dependency beyond Node, Vitest included.
import { spawn, spawnSync } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vite-plus/test";

const SYSTEM = fileURLToPath(new URL("../../examples/notes/systems/notes/", import.meta.url));
const KEY = "the-key-it-is-given";

const running: ChildProcess[] = [];

afterEach(() => {
  for (const child of running.splice(0)) child.kill();
});

/** The system's environment: this process's, without the settings it reads but for those given. */
function environment(given: Record<string, string>): NodeJS.ProcessEnv {
  const { HOST: _host, PORT: _port, NOTES_API_KEY: _key, ...rest } = process.env;
  return { ...rest, ...given };
}

/** Starts the system on a free port; the address it says it listens on. */
async function started(): Promise<string> {
  const child = spawn(process.execPath, ["server.ts"], {
    cwd: SYSTEM,
    env: environment({ PORT: "0", NOTES_API_KEY: KEY }),
    stdio: ["ignore", "pipe", "inherit"],
  });
  running.push(child);
  for await (const chunk of child.stdout) {
    const address = /listens on (\S+)/.exec(String(chunk))?.[1];
    if (address !== undefined) return address;
  }
  throw new Error("the notes system never listened");
}

function ask(address: string, init: RequestInit = {}, key = KEY): Promise<Response> {
  const headers = { authorization: `Bearer ${key}` };
  return fetch(`http://${address}/notes`, { headers, ...init });
}

function add(address: string, body: string): Promise<Response> {
  return ask(address, { method: "POST", body });
}

describe("the notes example's test system", () => {
  it("starts with Node alone, by its `dev` script", () => {
    const manifest: unknown = JSON.parse(readFileSync(`${SYSTEM}package.json`, "utf8"));
    expect(manifest).toMatchObject({ scripts: { dev: "node server.ts" } });
    expect(manifest).not.toHaveProperty("dependencies");
    expect(manifest).not.toHaveProperty("devDependencies");
  });

  it("listens on this machine only and keeps each note it is sent, in order", async () => {
    const address = await started();
    expect(address).toMatch(/^127\.0\.0\.1:\d+$/);
    expect((await add(address, '{"text": "buy milk"}')).status).toBe(201);
    expect((await add(address, '{"text": "call Ana"}')).status).toBe(201);
    expect(await (await ask(address)).json()).toMatchObject([
      { id: 1, text: "buy milk" },
      { id: 2, text: "call Ana" },
    ]);
  });

  it("answers nothing without its key", async () => {
    const address = await started();
    expect((await ask(address, {}, "another")).status).toBe(401);
    expect((await fetch(`http://${address}/notes`)).status).toBe(401);
  });

  it("keeps nothing from a body that is not a note, or is too large", async () => {
    const address = await started();
    expect((await add(address, "not JSON")).status).toBe(400);
    expect((await add(address, '{"text": 1}')).status).toBe(400);
    expect((await add(address, JSON.stringify({ text: "x".repeat(70_000) }))).status).toBe(413);
    expect(await (await ask(address)).json()).toEqual([]);
  });

  it("does not start without a key to ask for", () => {
    const refused = spawnSync(process.execPath, ["server.ts"], {
      cwd: SYSTEM,
      env: environment({ PORT: "0" }),
      encoding: "utf8",
    });
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain("NOTES_API_KEY is not set");
  });
});
