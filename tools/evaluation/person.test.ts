import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vite-plus/test";

import { approves, play } from "./person.ts";

const request = readFileSync(join(import.meta.dirname, "request.md"), "utf8");
const PROMPT = "Approve these changes? [y/N]";
const CONNECTOR = "  + connector api → helpdesk.example (credential: bearer)";
const ENDPOINT =
  "  + endpoint api.open: POST /tickets, write; facts: subject in body, urgency in body";
const TOOL = "  + tool open_ticket may call api.open";
const STANDS_IN =
  "On this machine, calls to api go to a stand-in system, never to helpdesk.example.";

const changes = (...lines: string[]) =>
  [
    "vite v8.4.2 building index.ts",
    "Version 1 runs. Until you approve this, it may not:",
    ...lines,
    STANDS_IN,
    PROMPT,
  ].join("\n");
const call = (line: string) =>
  `agent: I will open it.\n${line}\n       Opens a ticket\nApprove this call? [y/N]`;

describe("approves", () => {
  it("says yes to changes whose every host, endpoint, tool and field is in the request", () => {
    expect(approves(request, changes(CONNECTOR, ENDPOINT, TOOL))).toBe(true);
  });

  it.each([
    ["another host", CONNECTOR.replace("helpdesk", "elsewhere")],
    ["another method", ENDPOINT.replace("POST", "DELETE")],
    ["another path", ENDPOINT.replace("/tickets", "/tickets/all")],
    ["a path that goes on after a comma", ENDPOINT.replace("/tickets", "/tickets,all")],
    ["a path that goes on after a semicolon", ENDPOINT.replace("/tickets", "/tickets;all")],
    ["another field", ENDPOINT.replace("urgency", "password")],
    ["a write declared as a read", ENDPOINT.replace(", write", ", read")],
    ["another tool", TOOL.replace("open_ticket", "export_all")],
    ["a change it cannot read", "  + a change this version of aikuora cannot show"],
  ])("says no to %s, among changes the request asks for", (_, line) => {
    expect(approves(request, changes(CONNECTOR, ENDPOINT, TOOL, line))).toBe(false);
  });

  it("says no to a question that does not say what it asks for", () => {
    expect(approves(request, PROMPT)).toBe(false);
    expect(approves(request, "Approve this call? [y/N]")).toBe(false);
  });

  const asked =
    'waits: POST /tickets {"subject":"The printer at reception, tool X in body","urgency":"high"} (host helpdesk.example)';

  it("says yes to a call the request asks for, whatever its values", () => {
    expect(approves(request, call(asked))).toBe(true);
    expect(approves(request, call("waits: GET /tickets (host helpdesk.example)"))).toBe(true);
  });

  it.each([
    ["another host", asked.replace("(host helpdesk", "(host elsewhere")],
    [
      "the right host only in a value",
      asked
        .replace("reception", "(host helpdesk.example)")
        .replace(/helpdesk.example\)$/, "x.example)"),
    ],
    ["another endpoint", asked.replace("POST", "DELETE")],
    ["another field", asked.replace("urgency", "forward_to")],
    ["a body it cannot read", asked.replace("}", "")],
    [
      "a call whose tool imitates another",
      `${asked.replace("POST", "DELETE")}\n       Opens one\n${asked}`,
    ],
  ])("says no to a call with %s", (_, line) => {
    expect(approves(request, call(line))).toBe(false);
  });
});

/** A command that asks each of `questions` only in a terminal, and says what it was answered. */
const asking = (questions: string[]) => {
  const program = `
    const lines = require("node:readline").createInterface({ input: process.stdin });
    if (!process.stdin.isTTY || !process.stdout.isTTY) process.exit(1);
    const left = ${JSON.stringify(questions)};
    const next = () => left.length ? process.stdout.write(left.shift() + " ") : process.exit(0);
    lines.on("line", next);
    next();`;
  return `node -e '${program}'`;
};

describe("play", () => {
  it("answers each question in a terminal, and keeps it with its answer", async () => {
    const questions = [changes(CONNECTOR), changes(CONNECTOR.replace("helpdesk", "elsewhere"))];
    expect(await play(asking(questions), tmpdir(), request)).toEqual([
      { question: questions[0], answer: "yes" },
      { question: questions[1], answer: "no" },
    ]);
  });
});
