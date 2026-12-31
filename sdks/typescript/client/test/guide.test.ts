// The package's page, `docs/app.md`, is true: its examples type-check and run as the files they say
// they are, every name the package exports is on it, and every name it writes exists.

import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { createElement } from "react";
import type { FunctionComponent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, test } from "vite-plus/test";

import { client } from "../src/index.ts";
import {
  dottedOf,
  examplesOf,
  exportsOf,
  folderWith,
  holdsWord,
  messagesOf,
  PACKED_WITHIN,
  shipped,
  sourcesOf,
  typeErrors,
  wordsOf,
} from "../../sdk/test/guide.ts";
import { APPROVAL, SCRIPT, SETTINGS, standInPlatform, standInProvider } from "./app.ts";
import { PROJECT, closePlatforms } from "./platform.ts";
import type { InterfaceTree } from "../src/react.ts";
import { addNote, noteList } from "./trees.ts";

const PACKAGE = fileURLToPath(new URL("../", import.meta.url));
const page = readFileSync(join(PACKAGE, "docs/app.md"), "utf8");

/** What the command gives an app, which this package's code does not hold. */
const OTHERS = new Set([
  "dev",
  "HOST",
  "PORT",
  "AIKUORA_PLATFORM",
  "AIKUORA_ISSUER",
  ...Object.keys(SETTINGS),
]);

const folders: string[] = [];
const running: ChildProcess[] = [];

afterEach(async () => {
  for (const child of running.splice(0)) {
    if (child.exitCode === null && child.kill()) await once(child, "exit");
  }
  closePlatforms();
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true });
});

/** The page's files in a folder of their own, where `@aikuora/client` is this package's sources. */
function app(): string {
  const options = {
    target: "es2024",
    module: "nodenext",
    lib: ["es2024", "dom", "dom.iterable"],
    jsx: "react-jsx",
    strict: true,
    noEmit: true,
    allowImportingTsExtensions: true,
    erasableSyntaxOnly: true,
    verbatimModuleSyntax: true,
    skipLibCheck: true,
    types: ["node"],
  };
  const text = JSON.stringify({ compilerOptions: options, include: ["*.ts", "*.tsx"] });
  const folder = folderWith([...examplesOf(page), { path: "tsconfig.json", text }]);
  folders.push(folder);
  const modules = join(folder, "node_modules");
  const client = join(modules, "@aikuora/client");
  mkdirSync(client, { recursive: true });
  symlinkSync(join(PACKAGE, "src"), join(client, "src"));
  const exports = { ".": "./src/index.ts", "./react": "./src/react.ts" };
  writeFileSync(join(client, "package.json"), JSON.stringify({ type: "module", exports }));
  for (const name of ["@types", "oauth4webapi", "react", "react-dom"]) {
    symlinkSync(join(PACKAGE, "node_modules", name), join(modules, name));
  }
  return folder;
}

async function freePort(): Promise<number> {
  const server = createServer().listen(0, "localhost");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  server.close();
  await once(server, "close");
  return port;
}

/** Starts the page's app with its own `dev` script's program; its address, once it says it. */
async function started(settings: Record<string, string>): Promise<string> {
  const folder = app();
  const manifest: { scripts: { dev: string } } = JSON.parse(
    readFileSync(join(folder, "package.json"), "utf8"),
  );
  const [program = "", ...rest] = manifest.scripts.dev.split(" ");
  const env = {
    PATH: process.env["PATH"],
    ...SETTINGS,
    ...settings,
    HOST: "127.0.0.1",
    PORT: String(await freePort()),
  };
  const child = spawn(program, rest, { cwd: folder, env, stdio: ["ignore", "pipe", "pipe"] });
  running.push(child);
  let said = "";
  child.stderr.on("data", (chunk: Buffer) => (said += chunk.toString()));
  for await (const chunk of child.stdout) {
    said += String(chunk);
    const address = /http:\/\/localhost:\d+/.exec(said)?.[0];
    if (address !== undefined) return address;
  }
  throw new Error(`the app stopped: ${said}`);
}

/** A browser as the app sees one: it keeps the cookie, follows each redirect and sends forms. */
function browser(address: string) {
  let cookie = "";
  const visit = async (path: string, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(path, address);
    const own = url.origin === address;
    const headers = { ...(own ? { cookie } : {}), ...init.headers };
    const response = await fetch(url, { ...init, headers, redirect: "manual" });
    cookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    const location = response.headers.get("location");
    return location === null ? response : visit(new URL(location, url).href);
  };
  const send = (path: string, form: Record<string, string> | URLSearchParams, origin = address) =>
    visit(path, { method: "POST", headers: { origin }, body: new URLSearchParams(form) });
  return { visit, send };
}

/** A person signed in to the app, who asked for an event. */
async function asked(lifetime?: number, scripts?: boolean, trees?: InterfaceTree[]) {
  const provider = await standInProvider(lifetime);
  const platform = await standInPlatform(lifetime, scripts, trees);
  const settings = { AIKUORA_ISSUER: provider.issuer, AIKUORA_PLATFORM: platform.address };
  const { visit, send } = browser(await started(settings));
  expect(await (await visit("/")).text()).toContain("Sign in");
  await visit("/sign-in");
  const waiting = await (await send("/say", { text: "Add the demo" })).text();
  return { provider, platform, send, waiting };
}

const answer = (button: string) => ({ approval: APPROVAL, version: "3", button });

test("the package ships its page, and none of its sources", { timeout: PACKED_WITHIN }, () => {
  const paths = shipped(PACKAGE);
  expect(paths).toContain("docs/app.md");
  expect(paths.filter((path) => /^(src|test)\//.test(path))).toEqual([]);
});

describe("the examples", () => {
  test("type-check together", () => {
    expect(typeErrors(app())).toBe("");
  });

  test("the app shows the exact write, and sends the person's approval of that version", async () => {
    const { platform, send, waiting } = await asked();
    expect(waiting).toContain("POST https://api.notes.example/notes");
    expect(waiting).toContain("text:</p><pre>&#34;Demo\\u{202e}&#34;</pre>");
    expect(waiting).toContain(`name="version" value="3"`);
    expect(platform.answers).toEqual([]);
    const ended = await (await send("/answer", answer("approve"))).text();
    expect(platform.answers).toEqual([{ node: "approve", tree_version: 3 }]);
    expect(ended).toContain("Agent: Added &#60;b&#62;it&#60;/b&#62;.");
  });

  test("the app says a rejected write was not done", async () => {
    const { platform, send } = await asked();
    const ended = await (await send("/answer", answer("reject"))).text();
    expect(platform.answers).toEqual([{ node: "reject", tree_version: 3 }]);
    expect(ended).toContain("Not done: rejected");
  });

  test("the app shows the script that asks for a write, and says when it was not done", async () => {
    const { send, waiting } = await asked(undefined, true);
    const [first = "", second = ""] = SCRIPT.replace(/[<>"]/g, (character) => {
      return `&#${character.charCodeAt(0)};`;
    }).split("\n");
    expect(waiting).toContain(`<pre>The agent wrote a script:\n${first}\n${second}</pre>`);
    const ended = await (await send("/answer", answer("reject"))).text();
    expect(ended).toContain("Not done: rejected");
  });

  test("the app shows a list whole, and sends which calls the person took out", async () => {
    const { platform, send, waiting } = await asked(undefined, true, [
      noteList("one", "two", "three"),
    ]);
    expect(waiting).toContain("List 2 of 3: 3 of 120 calls");
    for (const text of ["one", "two", "three"]) {
      expect(waiting).toContain(`<pre>&#34;${text}&#34;</pre>`);
    }
    expect(waiting.match(/type="checkbox" name="leaves" value="write-\d" checked/g)).toHaveLength(
      3,
    );
    const form = new URLSearchParams({ approval: APPROVAL, version: "1", button: "approve" });
    form.append("leaves", "write-1");
    form.append("leaves", "write-3");
    await send("/answer", form);
    expect(platform.answers).toEqual([
      { node: "approve", tree_version: 1, taken_out: ["write-2"] },
    ]);
  });

  test("after a no to one list, the app shows none of those that came with it", async () => {
    const lists = [noteList("one"), noteList("two"), noteList("three")];
    const { platform, send, waiting } = await asked(undefined, true, lists);
    expect(waiting).toContain("&#34;one&#34;");
    const next = { approval: APPROVAL, version: "1", leaves: "write-1" };
    const second = await (await send("/answer", { ...next, button: "approve" })).text();
    expect(second).toContain("&#34;two&#34;");
    const approval = /name="approval" value="([^"]+)"/.exec(second)?.[1] ?? "";
    const ended = await (await send("/answer", { ...next, approval, button: "reject" })).text();
    expect(platform.answers).toHaveLength(2);
    expect(ended).not.toContain("&#34;three&#34;");
    expect(ended).toContain("Not done: rejected");
    expect(ended).toContain('action="/say"');
  });

  test("the app says an answer came late, and takes the next message", async () => {
    const { platform, send } = await asked();
    platform.expired = true;
    const ended = await (await send("/answer", answer("approve"))).text();
    expect(platform.answers).toEqual([]);
    expect(ended).toContain("Your answer came late. The write is expired.");
    expect(ended).toContain('action="/say"');
  });

  test("the app sends a person whose sign-in is over to sign in again", async () => {
    const { provider, platform, send } = await asked(30);
    provider.over = true;
    const again = await (await send("/answer", answer("approve"))).text();
    expect(platform.answers).toEqual([]);
    expect(again).not.toContain("Demo");
    expect(again).toContain('action="/say"');
  });

  test("the app takes no answer from another site's page", async () => {
    const { platform, send } = await asked();
    const refused = await send("/answer", answer("approve"), "https://elsewhere.example");
    expect(refused.status).toBe(500);
    expect(platform.answers).toEqual([]);
  });

  test("the app renews a sign-in that is about to expire", async () => {
    const { provider } = await asked(30);
    expect(provider.renewed).toBeGreaterThan(0);
  });

  test("the React component draws the write, with both buttons", async () => {
    const file = pathToFileURL(join(app(), "approval.tsx")).href;
    const { Approval }: { Approval: FunctionComponent<Record<string, unknown>> } = await import(
      /* @vite-ignore */ file
    );
    const drawn = renderToStaticMarkup(createElement(Approval, { tree: addNote("Demo") }));
    expect(drawn).toContain("<pre>&quot;Demo&quot;</pre>");
    expect(drawn).toContain("Approve</button>");
    expect(drawn).toContain("Reject</button>");
    const list = renderToStaticMarkup(createElement(Approval, { tree: noteList("one", "two") }));
    expect(list).toContain("List 2 of 3: 2 of 120 calls");
    expect(list.match(/type="checkbox" checked=""/g)).toHaveLength(2);
  });
});

describe("the names", () => {
  const sources = sourcesOf(join(PACKAGE, "src"));
  const examples = examplesOf(page).map(({ text }) => text);

  test("every name the package exports is on the page", () => {
    const written = new Set(wordsOf(page));
    const exported = ["index.ts", "react.ts"].flatMap((entry) =>
      exportsOf(join(PACKAGE, "src", entry)),
    );
    expect(exported).toContain("exchange");
    expect(exported.filter((name) => !written.has(name))).toEqual([]);
  });

  test("every name on the page exists", () => {
    const known = [sources, ...examples].join("\n");
    const unknown = wordsOf(page).filter((word) => !OTHERS.has(word) && !holdsWord(known, word));
    expect(unknown).toEqual([]);
  });

  test("every method on the page is one the client has", () => {
    const token = () => "a token";
    const api = new Map(
      Object.entries(client({ platform: "https://a.example", project: PROJECT, token })),
    );
    const methods = dottedOf(page).map((name) => name.split("."));
    const own = methods.filter(([group = ""]) => api.has(group));
    expect(own).toContainEqual(["toolCalls", "request"]);
    for (const [group = "", method = ""] of own) {
      expect(api.get(group), `${group}.${method}`).toHaveProperty(method);
    }
  });

  test("every error the page lists is one the package throws", () => {
    const errors = messagesOf(page);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.flat().filter((name) => !holdsWord(sources, name))).toEqual([]);
  });
});
