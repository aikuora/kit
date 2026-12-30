// The package's pages, `docs/`, are true: their examples type-check, build and run as the files they
// say they are, every name the package exports is on a page, and every name and message a page gives
// exists. The limits a page gives are read by hand from the engine's code.

import { readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { afterEach, describe, expect, test } from "vite-plus/test";

import type { Served } from "../src/dispatch.ts";
import type { Answer } from "../src/tool.ts";
import { bundle } from "./bundle.ts";
import {
  examplesOf,
  exportsOf,
  folderWith,
  holdsWord,
  messagesOf,
  sourcesOf,
  typeErrors,
  wordsOf,
} from "./guide.ts";
import type { Example } from "./guide.ts";

const PACKAGE = fileURLToPath(new URL("../", import.meta.url));
const STARTER = fileURLToPath(
  new URL("../../../../examples/starter/aikuora/tsconfig.json", import.meta.url),
);
const FORMAT = fileURLToPath(
  new URL("../../../../contracts/engine/project.schema.json", import.meta.url),
);

const project = readFileSync(join(PACKAGE, "docs/project.md"), "utf8");
const agents = readFileSync(join(PACKAGE, "docs/agents.md"), "utf8");
const PAGES = { project, agents };

/** What a page says does not exist here, so nothing of this package holds it. */
const ABSENT = new Set(["fetch"]);

/** What the engine says, copied from its code: the parts of each message that never change. */
const ENGINE = new Set([
  "the component stopped with an error",
  "the host of ",
  " is not a host name",
  "the ",
  " name ",
  " is not a lowercase name of up to 64 characters",
  "facts in the path or the query cannot be sent yet",
  "the tool stopped with an error",
  "the tool ran past its time limit",
  "the tool ran past its memory limit",
  "no_grant",
  "rejected",
  "expired",
  "the agent ",
  " offers the tool ",
  ", which the manifest does not declare",
  "the model provider ",
  " is declared twice",
  "key_missing",
  "key_revoked",
  "provider_failed",
  "key_refused",
  "model_not_found",
  "rate_limited",
  "output_limit",
  "too_many_answers",
  "too_many_tool_calls",
  "not_offered",
  "script_failed",
  "diverged",
  "engine_changed",
  " and its tool ",
  " is a word Python reserves",
  "run_script",
  "the component ",
  "a part of its data does not say its ",
  "an object in its data does not say ",
  "tree_refused",
  "show",
]);

const folders: string[] = [];

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true });
});

/** A project of `files`, with the settings `aikuora init` gives it and this package's sources. */
function projectOf(files: readonly Example[]): string {
  const sources = join(PACKAGE, "src");
  const settings = {
    extends: STARTER,
    compilerOptions: { paths: { "@aikuora/sdk": [join(sources, "index.ts")] } },
    include: ["**/*.ts"],
  };
  const folder = folderWith([
    ...files,
    { path: "tsconfig.json", text: JSON.stringify(settings) },
    { path: "package.json", text: '{ "type": "module", "main": "index.ts" }' },
  ]);
  folders.push(folder);
  symlinkSync(join(PACKAGE, "node_modules"), join(folder, "node_modules"));
  return folder;
}

/** The examples of both pages as a reader has them once they end `agents`. */
function whole(): Example[] {
  const files = new Map(
    [...examplesOf(project), ...examplesOf(agents)].map((file) => [file.path, file]),
  );
  return [...files.values()];
}

/** Runs the built module of the project in `folder`, whose calls `answer` answers. */
async function served(
  folder: string,
  answer: (endpoint: string, request: string) => Answer,
): Promise<Served> {
  const built = (await bundle(folder)).replace(/"aikuora:tool\/connector@[\d.]+"/, '"./calls.mjs"');
  writeFileSync(
    join(folder, "calls.mjs"),
    "export const call = (...sent) => globalThis.answer(...sent);",
  );
  writeFileSync(join(folder, "built.mjs"), built);
  Object.assign(globalThis, { answer });
  return import(/* @vite-ignore */ pathToFileURL(join(folder, "built.mjs")).href);
}

describe("the examples", () => {
  test("type-check, on their own page and together", () => {
    expect(typeErrors(projectOf(examplesOf(project)))).toBe("");
    expect(typeErrors(projectOf(whole()))).toBe("");
  });

  test("build into a project that declares what the pages say", async () => {
    const { manifest } = await served(projectOf(whole()), () => ({ status: 500, body: "" }));
    expect(JSON.parse(manifest())).toMatchObject({
      connectors: [
        {
          host: "calendar.example",
          endpoints: {
            list: { effect: "read", facts: {} },
            add: { effect: "write", facts: { title: { in: "body" }, day: { in: "body" } } },
          },
        },
      ],
      tools: [{ name: "add_event" }, { name: "list_events" }],
      agents: [
        { name: "planner", model: "standard", tools: ["add_event", "list_events"], scripts: true },
      ],
    });
  });

  test("run even when the project does not use them, as the model with its two settings", async () => {
    const entry = `import { agent, project } from "@aikuora/sdk";
import { careful } from "./models/careful.ts";
const words = { description: "Keeps the calendar", instructions: "Keep the calendar." };
export default project({ tools: [], agents: [agent({ name: "one", ...words, model: careful, tools: [] })] });`;
    const files = whole().filter(({ path }) => path !== "index.ts");
    const folder = projectOf([...files, { path: "index.ts", text: entry }]);
    const { manifest } = await served(folder, () => ({ status: 500, body: "" }));
    expect(JSON.parse(manifest())).toMatchObject({
      models: [{ name: "careful", reasoning: "high", output: 16_000 }],
    });
  });

  test("run: each tool sends the call its page describes, and fails with a reason", async () => {
    const sent: string[] = [];
    let status = 201;
    const { run } = await served(projectOf(examplesOf(project)), (endpoint, request) => {
      sent.push(`${endpoint} ${request}`);
      return { status, body: '[{"title":"Demo"}]' };
    });
    const event = '{"title":"Demo","day":"Friday"}';
    expect(await run("add_event", event)).toBe('{"added":"Demo","day":"Friday"}');
    await expect(run("list_events", "{}")).rejects.toBe("the calendar answered 201");
    status = 200;
    expect(await run("list_events", "{}")).toBe('{"events":[{"title":"Demo"}]}');
    expect(sent).toEqual([
      `calendar.add {"body":${event}}`,
      "calendar.list {}",
      "calendar.list {}",
    ]);
  });
});

describe("the names", () => {
  const sources = sourcesOf(join(PACKAGE, "src"));

  test("every name the package exports is on a page", () => {
    const written = new Set([...wordsOf(project), ...wordsOf(agents)]);
    const exported = ["index.ts", "vite.ts", "runtime.ts"].flatMap((entry) =>
      exportsOf(join(PACKAGE, "src", entry)),
    );
    expect(exported).toContain("connector");
    expect(exported.filter((name) => !written.has(name))).toEqual([]);
  });

  test.each(Object.entries(PAGES))("every name on `%s` exists", (_, page) => {
    const examples = [...examplesOf(project), ...examplesOf(agents)].map(({ text }) => text);
    const known = [sources, readFileSync(FORMAT, "utf8"), ...examples, ...ENGINE].join("\n");
    const unknown = wordsOf(page).filter((word) => !ABSENT.has(word) && !holdsWord(known, word));
    expect(unknown).toEqual([]);
  });

  test.each(Object.entries(PAGES))("every message `%s` quotes is one someone writes", (_, page) => {
    const messages = messagesOf(page);
    expect(messages.length).toBeGreaterThan(0);
    const unknown = messages.flat().filter((part) => !ENGINE.has(part) && !sources.includes(part));
    expect(unknown).toEqual([]);
  });
});
