import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer as createProvider, request as ask } from "node:http";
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

it("is a door to no host but npm", async () => {
  const port = await freePort();
  registry = spawn("node", [join(import.meta.dirname, "registry.ts"), folder, String(port)]);
  await first(`http://127.0.0.1:${port}`);
  const through = (path: string) =>
    new Promise((done) => {
      const asked = ask({ port, host: "127.0.0.1", method: "CONNECT", path });
      asked.on("connect", ({ statusCode }) => done(statusCode)).end();
    });
  expect(await through("elsewhere.example:443")).toBe(403);
  expect(await through("registry.npmjs.org:80")).toBe(403);
});

it("puts the model's key in the agent's calls, and sends it to no one else", async () => {
  const provider = createProvider((request, response) => {
    const { "x-api-key": key, "x-other": other } = request.headers;
    response.writeHead(201).end(JSON.stringify([request.method, request.url, key, other]));
  });
  await new Promise<void>((done) => provider.listen(0, "127.0.0.1", done));
  const address = `http://127.0.0.1:${(provider.address() as AddressInfo).port}`;
  const port = await freePort();
  const model = JSON.stringify({
    address,
    paths: ["/v1/messages"],
    header: "x-api-key",
    key: "A_MODELS_KEY",
  });
  registry = spawn(
    "node",
    [join(import.meta.dirname, "registry.ts"), folder, String(port), model],
    {
      env: { ...process.env, A_MODELS_KEY: "a-made-up-key" },
    },
  );
  const door = `http://127.0.0.1:${port}`;
  await first(door);
  const headers = { "x-api-key": "none", "x-other": "kept" };
  const answered = await fetch(`${door}/model/v1/messages?beta=true`, {
    method: "POST",
    headers,
    body: "{}",
  });
  expect(answered.status).toBe(201);
  expect(await answered.json()).toEqual([
    "POST",
    "/v1/messages?beta=true",
    "a-made-up-key",
    "kept",
  ]);
  const refused = async (path: string, body: string) =>
    (await fetch(`${door}/model/${path}`, { method: "POST", body })).status;
  expect(await refused("http://elsewhere.example/v1/messages", "{}")).toBe(403);
  expect(await refused("v1/files", "{}")).toBe(403);
  expect(await refused("v1/messages", '{"tools":[{"type":"web_search_20260209"}]}')).toBe(403);
  const image = { type: "image", source: { type: "url", url: "https://elsewhere.example" } };
  const asked = JSON.stringify({ messages: [{ role: "user", content: [image] }] });
  expect(await refused("v1/messages", asked)).toBe(403);
  // The same call, written another way.
  expect(await refused("v1/messages", asked.replace('"url"', String.raw`"\u0075rl"`))).toBe(403);
  expect(await refused("v1/messages", "not JSON")).toBe(400);
  provider.close();
});
