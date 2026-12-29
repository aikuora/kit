import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, expect, it } from "vite-plus/test";

import type { Packed } from "./packages.ts";

let folder = "";
let registry: ChildProcess | undefined;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "aikuora-registry-"));
});

afterEach(() => {
  registry?.kill();
  rmSync(folder, { recursive: true });
});

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  await new Promise((done) => server.close(done));
  return port;
}

async function first(address: string): Promise<Response> {
  for (;;) {
    try {
      return await fetch(address);
    } catch {
      await new Promise((again) => setTimeout(again, 20));
    }
  }
}

it("serves a package's document and its file, as npm asks for them, and nothing else", async () => {
  const packed: Packed = {
    name: "@aikuora/sdk",
    version: "0.1.0",
    filename: "aikuora-sdk-0.1.0.tgz",
    integrity: "sha512-abc",
    manifest: { name: "@aikuora/sdk", version: "0.1.0", peerDependencies: { vite: "^8.4.2" } },
  };
  writeFileSync(join(folder, "sdk.json"), JSON.stringify(packed));
  writeFileSync(join(folder, packed.filename), "the package");
  const port = await freePort();
  registry = spawn("node", [join(import.meta.dirname, "registry.ts"), folder, String(port)]);
  const address = `http://127.0.0.1:${port}`;
  const answered = await (await first(`${address}/@aikuora%2fsdk`)).json();
  const tarball = `${address}/-/${packed.filename}`;
  expect(answered).toEqual({
    name: "@aikuora/sdk",
    "dist-tags": { latest: "0.1.0" },
    versions: {
      "0.1.0": { ...packed.manifest, dist: { integrity: "sha512-abc", tarball } },
    },
  });
  expect(await (await fetch(tarball)).text()).toBe("the package");
  expect((await fetch(`${address}/zod`)).status).toBe(404);
  expect((await fetch(`${address}/-/sdk.json`)).status).toBe(404);
});
