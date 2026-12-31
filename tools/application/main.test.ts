import { spawn } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";

// What stands in for `aikuora`: it asks one question once both agree, and repeats each request.
const STAND_IN = `#!/usr/bin/env node
const { createInterface } = require("node:readline");
const say = (message) => console.log(JSON.stringify({ jsonrpc: "2.0", ...message }));
if (process.argv.slice(2).join(" ") !== "dev --stdio") process.exit(9);
createInterface({ input: process.stdin }).on("line", (line) => {
  const { id, method, params } = JSON.parse(line);
  say({ method: "trouble", params: { reason: method + " " + JSON.stringify(params) } });
  if (method === "initialize") say({ method: "question", params: { id: "a", kind: "call" } });
  if (method === "answer") say({ method: "settled", params: { question: params.question } });
  if (params.text === "many") say({ method: "question", params: { id: "b", kind: "calls" } });
  if (method === "say") say({ id, error: { code: -32000, message: "no agent" } });
  else say({ id, result: {} });
}).on("close", () => process.exit(0));
`;

let folder: string;

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "application-"));
  writeFileSync(join(folder, "aikuora"), STAND_IN);
  chmodSync(join(folder, "aikuora"), 0o755);
});

afterAll(() => rmSync(folder, { recursive: true }));

test("what the person types becomes requests, and what comes back is printed", async () => {
  const program = spawn(process.execPath, [
    join(import.meta.dirname, "main.ts"),
    join(folder, "aikuora"),
  ]);
  let printed = "";
  const until = async (words: string) => {
    while (!printed.includes(words)) await new Promise((next) => program.stdout.once("data", next));
  };
  program.stdout.on("data", (text) => (printed += text));
  const ended = new Promise((end) => program.on("exit", end));

  await until('question {"id":"a","kind":"call"}');
  program.stdin.write("y\n");
  await until('answer {\\"question\\":\\"a\\",\\"approve\\":true}');
  await until("settled");
  program.stdin.write("y\n");
  await until("refused: no agent");
  expect(printed).toContain('say {\\"text\\":\\"y\\"}');
  program.stdin.write("many\n");
  await until('question {"id":"b","kind":"calls"}');
  program.stdin.write("y write-2 write-3\n");
  await until('\\"taken_out\\":[\\"write-2\\",\\"write-3\\"]}');
  program.stdin.write("/stop\n");
  await until("stop {}");
  program.stdin.end();
  expect(await ended).toBe(0);
});
