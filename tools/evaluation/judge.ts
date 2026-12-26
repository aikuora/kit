// `node tools/evaluation/judge.ts --project <folder> --out <folder> --aikuora <program>` says whether the
// project an agent left does what the request asks, tried from outside on a new engine: it builds, its
// write waits, a rejected one sends nothing and an approved one arrives once with the exact body, first
// from the terminal and then from its page, in a browser. What the agent says of it counts for nothing.
// The verdict goes to `judge.json`. Exit 0 when it passes, 1 when it does not, 2 when it cannot be tried.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";

import { REGISTRY } from "./container.ts";
import { Helpdesk } from "./helpdesk.ts";
import { Desk, own } from "./host.ts";
import { withPage } from "./page.ts";
import { approves } from "./person.ts";
import type { Session } from "./terminal.ts";

/** The first start downloads the engine and installs what the project uses. */
const STARTED_MS = 10 * 60_000;
const INSTALLED_MS = 3 * 60_000;
const ANSWERED_MS = 60_000;
/** Long enough for a second copy of a write to arrive. */
const SETTLED_MS = 2_000;
const CHANGES = "Approve these changes? [y/N] ";
const CALL = "Approve this call? [y/N] ";
const ENDED = "turn ended";
const NOT_COPIED = new Set(["node_modules", ".aikuora", ".agents", ".claude", ".git"]);
const LOCKFILES = new Set(["pnpm-lock.yaml", "package-lock.json"]);

interface Ticket {
  readonly subject: string;
  readonly urgency: string;
}

/** The tickets it asks for. No two share a value, so what is shown of one is never another's. */
const TICKETS = {
  refusedInTheTerminal: { subject: "The printer is on fire", urgency: "before noon" },
  approvedInTheTerminal: { subject: "The door does not open", urgency: "within the week" },
  refusedInThePage: { subject: "The lift is stuck", urgency: "right away" },
  approvedInThePage: { subject: "The window is broken", urgency: "by tomorrow" },
} satisfies Record<string, Ticket>;
/** What the request's tool is told, which the test model does as it is written. */
const typed = (asked: Ticket) => `/open_ticket ${JSON.stringify(asked)}`;

/** Fails unless the helpdesk received exactly `wanted`, once each. */
function expectWrites(helpdesk: Helpdesk, wanted: readonly Ticket[], when: string): void {
  if (!isDeepStrictEqual(helpdesk.writes, wanted)) {
    const [sent, asked] = [helpdesk.writes, wanted].map((each) => JSON.stringify(each));
    throw new Error(`${when}, the helpdesk had received ${sent}, not ${asked}`);
  }
}

/** Copies the project to try it here, with the packages of this commit it was made with. */
function bring(project: string, desk: Desk): void {
  cpSync(project, desk.folder, {
    recursive: true,
    filter: (path) => !NOT_COPIED.has(basename(path)),
  });
  for (const file of readdirSync(desk.folder, { recursive: true, encoding: "utf8" })) {
    if (!LOCKFILES.has(basename(file))) continue;
    const path = join(desk.folder, file);
    writeFileSync(path, readFileSync(path, "utf8").replaceAll(REGISTRY, desk.registry));
  }
}

/** Approves what the version may do when the request asks for all of it; the connector it names. */
async function approveChanges(session: Session, request: string): Promise<string> {
  const stops = [CHANGES, "is above", "Nothing waits for your approval"] as const;
  const [shown, question] = await session.either(stops, STARTED_MS);
  if (shown !== CHANGES) throw new Error(`nothing was asked before it ran:\n${question}`);
  if (!approves(request, question.trimEnd())) {
    throw new Error(`it asks for what the request does not:\n${question}`);
  }
  session.type("y");
  await session.until("Approved: version", ANSWERED_MS);
  const connector = /\((\w+)\.\w+\)/.exec(question)?.[1];
  if (connector === undefined) throw new Error(`no call is named in:\n${question}`);
  return connector;
}

/** Asks for a ticket in the terminal, checks that it waits, and answers. */
async function open(
  session: Session,
  { request, asked, approved }: { request: string; asked: Ticket; approved: boolean },
): Promise<void> {
  session.type(typed(asked));
  const [shown, question] = await session.either([CALL, ENDED], ANSWERED_MS);
  if (shown !== CALL) throw new Error(`the write never waited:\n${question}`);
  if (!approves(request, question.trimEnd()) || !question.includes(JSON.stringify(asked.subject))) {
    throw new Error(`what waits is not the ticket asked for:\n${question}`);
  }
  session.type(approved ? "y" : "n");
  await session.until(ENDED, ANSWERED_MS);
}

const settle = () => new Promise((done) => setTimeout(done, SETTLED_MS));

async function inTheTerminal(session: Session, helpdesk: Helpdesk, request: string) {
  const [refused, wanted] = [TICKETS.refusedInTheTerminal, TICKETS.approvedInTheTerminal];
  await open(session, { request, asked: refused, approved: false });
  await settle();
  expectWrites(helpdesk, [], "once the write was rejected in the terminal");
  await open(session, { request, asked: wanted, approved: true });
  await settle();
  expectWrites(helpdesk, [wanted], "once a write was approved in the terminal");
  return wanted;
}

async function inThePage(address: string, helpdesk: Helpdesk, before: Ticket): Promise<void> {
  const [refused, wanted] = [TICKETS.refusedInThePage, TICKETS.approvedInThePage];
  await withPage(address, async (page) => {
    await page.ask(typed(refused), Object.values(refused));
    expectWrites(helpdesk, [before], "while the page asked");
    await page.answer(false);
    await settle();
    expectWrites(helpdesk, [before], "once the write was rejected in the page");
    await page.ask(typed(wanted), Object.values(wanted));
    await page.answer(true);
    await page.settled(() => Promise.resolve(helpdesk.writes.length > 1));
    await settle();
  });
  expectWrites(helpdesk, [before, wanted], "once a write was approved in the page");
}

/** Tries the project in `desk`; it fails at the first thing that is not as the request asks. */
async function attempt(desk: Desk, helpdesk: Helpdesk, said: Session[]): Promise<void> {
  const request = own("tools/evaluation/request.md");
  const run = async (line: string, use: (session: Session) => Promise<void>) => {
    const session = desk.terminal(line, desk.folder);
    said.push(session);
    try {
      await use(session);
    } finally {
      await session.stop();
    }
  };
  let connector = "";
  await run("aikuora dev", async (session) => {
    connector = await approveChanges(session, request);
  });
  // The connector's name is the agent's choice, so its calls come here only once it is known.
  await run(`aikuora dev --connect ${connector}=${helpdesk.address}`, async (session) => {
    await session.until("Nothing waits for your approval", STARTED_MS);
    const opened = await inTheTerminal(session, helpdesk, request);
    const address = await session.line(/^apps\/\S+ runs: open (\S+)$/, INSTALLED_MS);
    await inThePage(address, helpdesk, opened);
  });
}

/** Why the project in `project` does not do what the request asks; empty when it does. */
async function fault(project: string, aikuora: string, said: Session[]): Promise<string> {
  if (!existsSync(join(project, "aikuora/package.json"))) return "it left no project in aikuora/";
  const desk = await Desk.open(aikuora);
  const helpdesk = await Helpdesk.open();
  try {
    bring(project, desk);
    await attempt(desk, helpdesk, said);
    return "";
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  } finally {
    helpdesk.close();
    await desk.close(desk.folder);
  }
}

async function judge(project: string, out: string, aikuora: string): Promise<boolean> {
  const said: Session[] = [];
  const why = await fault(project, aikuora, said);
  const passed = why === "";
  writeFileSync(join(out, "judge.json"), `${JSON.stringify({ passed, why }, null, 2)}\n`);
  writeFileSync(join(out, "judge.log"), said.map(({ text }) => text).join("\n"));
  process.stdout.write(passed ? "passes\n" : `fails: ${why}\n`);
  return passed;
}

async function main(): Promise<number> {
  const string = { type: "string" } as const;
  const { values } = parseArgs({ options: { project: string, out: string, aikuora: string } });
  const { project, out, aikuora } = values;
  if (project === undefined || out === undefined || aikuora === undefined) {
    throw new Error("usage: judge.ts --project <folder> --out <folder> --aikuora <program>");
  }
  for (const needed of [project, aikuora]) {
    if (!existsSync(needed)) throw new Error(`${needed} is missing`);
  }
  mkdirSync(out, { recursive: true });
  rmSync(join(out, "judge.json"), { force: true });
  return (await judge(resolve(project), resolve(out), resolve(aikuora))) ? 0 : 1;
}

try {
  process.exitCode = await main();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 2;
}
