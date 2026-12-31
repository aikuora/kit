// `node tools/guide/follow.ts --aikuora <program>` does what the guide's pages say, as written, on
// a real engine: `start` from an empty folder to a first approved write, then the files of `project` and
// `agents` up to theirs, then `app`'s, whose page asks for one more. It fails at the first line that
// does not happen.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";

import { examplesOf } from "../../sdks/typescript/sdk/test/guide.ts";
import { Desk, own } from "./host.ts";
import type { Received } from "./host.ts";
import { withPage } from "./page.ts";
import { QUESTIONS } from "./questions.ts";
import type { Session } from "./terminal.ts";

/** The first start downloads the engine and installs the project's packages. */
const STARTED_MS = 10 * 60_000;
/** An app installs its packages. */
const INSTALLED_MS = 2 * 60_000;
const ANSWERED_MS = 60_000;
const BLOCK = /^```(sh|text)\n([\s\S]*?)^```$/gm;
/** What a page types after a question, and after the prompt for a message. */
const ANSWER = /^(.*\[y\/N\] )(\w)$/;
const MESSAGE = /^> (.+)$/;
const RUN = "aikuora dev";
/** The line that says where the app of `apps/web` is. */
const APP = /^apps\/web runs: open (\S+)$/;
const root = resolve(import.meta.dirname, "../..");

/** Types what a transcript types, and waits for each line it shows. */
async function follow(session: Session, transcript: string): Promise<void> {
  for (const line of transcript.split("\n").filter((each) => each.trim() !== "")) {
    const [, question, answer] = ANSWER.exec(line) ?? [];
    const message = MESSAGE.exec(line)?.[1];
    if (question !== undefined && answer !== undefined) {
      await session.until(question, STARTED_MS);
      session.type(answer);
    } else if (message !== undefined) {
      session.type(message);
    } else {
      await session.until(line, STARTED_MS);
    }
  }
}

/** Puts this commit's starter in `cwd`, since `init` copies the one of `main`. */
function copyStarter(cwd: string): void {
  for (const folder of ["aikuora", "apps", "systems"]) {
    cpSync(join(root, "examples/starter", folder), join(cwd, folder), { recursive: true });
  }
}

/** Does each line of `start` but the one that installs the command, which is the one under test. */
async function start(desk: Desk): Promise<{ cwd: string; session: Session }> {
  let cwd = desk.folder;
  let session: Session | undefined;
  for (const [, language, block = ""] of own("cli/docs/start.md").matchAll(BLOCK)) {
    if (language === "text") {
      if (session === undefined) throw new Error("start shows a run before it starts one");
      await follow(session, block);
      continue;
    }
    for (const line of block
      .trim()
      .split("\n")
      .filter((each) => !each.startsWith("curl "))) {
      if (line === RUN) {
        session = desk.terminal(line, cwd);
      } else {
        cwd = desk.shell(line, cwd);
        if (line === "aikuora init") copyStarter(cwd);
      }
    }
  }
  if (session === undefined) throw new Error("start never runs the project");
  return { cwd, session };
}

/** Writes the files a page shows below `folder`. */
function write(page: string, folder: string): void {
  for (const { path, text } of examplesOf(own(page))) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
}

/** What the stand-in was sent to write. */
function writes(received: Received[]): unknown[] {
  return received.filter(({ method }) => method === "POST").map(({ body }) => body);
}

/** Fails unless the writes the stand-in received are exactly `wanted`, once each. */
function expectWrites(received: Received[], wanted: unknown[]): void {
  const bodies = writes(received);
  if (!isDeepStrictEqual(bodies, wanted)) {
    throw new Error(
      `the stand-in received ${JSON.stringify(bodies)}, not ${JSON.stringify(wanted)}`,
    );
  }
}

/** Asks each question over the starter's sales with a script typed for the model, and fails on an answer
 * that is not exact. */
async function count(session: Session): Promise<void> {
  for (const { script, expected } of QUESTIONS) {
    session.type(`/run_script ${JSON.stringify({ script })}`);
    const answer = JSON.stringify({ printed: "", value: expected });
    await session.until(`script succeeded: ${answer}\n`, ANSWERED_MS);
    await session.until("turn ended: answered", ANSWERED_MS);
  }
}

/** Asks for each screen `start` types in the starter's app, which draws it in the place of its text, and
 * then for its list of writes, of which one is taken out. A `txt` block is typed there, and a `text` one is
 * of the terminal. */
async function look(session: Session, sent: () => Promise<Received[]>): Promise<void> {
  const guide = own("cli/docs/start.md");
  const typed = [...guide.matchAll(/^\/show .+$/gm)].map(([line]) => line);
  const [, together = ""] = /^(\/run_script .*together.*)$/m.exec(guide) ?? [];
  const before = writes(await sent());
  const address = await session.line(APP, INSTALLED_MS);
  await withPage(address, async (page) => {
    await page.see(typed[0] ?? "", "table", ["Lamp", "Chair"]);
    await page.see(typed[1] ?? "", "article", ["49.90", "Lima"]);
    await page.ask(together, ["record 1", "record 2", "record 3"]);
    await page.takeOut(0);
    expectWrites(await sent(), before);
    await page.approve();
    await page.settled(async () => writes(await sent()).length > before.length + 1);
  });
}

/** Follows every page, in one project. */
async function guide(desk: Desk): Promise<void> {
  const { cwd, session } = await start(desk);
  const approved = ["my first record", "record 1", "record 3"].map((text) => ({ text }));
  expectWrites(await desk.received(cwd), approved);
  process.stdout.write("start: followed\n");
  await count(session);
  process.stdout.write(`scripts: ${QUESTIONS.length} exact answers\n`);
  await look(session, () => desk.received(cwd));
  const last = ["record 2", "record 3"].map((text) => ({ text }));
  expectWrites(await desk.received(cwd), [...approved, ...last]);
  process.stdout.write("the starter's app: drew a table, a sale and a list of writes\n");

  // The stand-in forgets what it received when it stops. A run stops before its project changes whole, so no save is deployed with half of the files.
  await session.stop();
  for (const page of ["project", "agents"]) {
    write(`sdks/typescript/sdk/docs/${page}.md`, join(cwd, "aikuora"));
  }
  write("sdks/typescript/client/docs/app.md", join(cwd, "apps/web"));
  const again = desk.terminal(RUN, cwd);
  try {
    await again.until("The tool add_event (new) wants to write to calendar.example", STARTED_MS);
    await again.until("[y/N] ", ANSWERED_MS);
    again.type("y");
    await again.until("Approved: version", ANSWERED_MS);
    const agents = own("sdks/typescript/sdk/docs/agents.md");
    const typed = /`(\/add_event (\{.*?\}))`/.exec(agents);
    const [, message = "", event = "{}"] = typed ?? [];
    again.type(message);
    await again.until("Approve this call? [y/N] ", ANSWERED_MS);
    again.type("y");
    await again.until("turn ended: answered", ANSWERED_MS);
    const second: unknown = JSON.parse(event);
    expectWrites(await desk.received(cwd), [second]);
    // The page's own transcript, once its agent may write scripts: it counts the event just added.
    const [, script = ""] = /^```text\n(> \/run_script [\s\S]*?)^```$/m.exec(agents) ?? [];
    await follow(again, script);
    process.stdout.write("project and agents: followed\n");

    const third = { title: "Review", day: "Monday" };
    const address = await again.line(APP, INSTALLED_MS);
    await withPage(address, async (page) => {
      await page.ask(`/add_event ${JSON.stringify(third)}`, Object.values(third));
      expectWrites(await desk.received(cwd), [second]);
      await page.approve();
      await page.settled(async () => (await desk.received(cwd)).length > 1);
    });
    expectWrites(await desk.received(cwd), [second, third]);
    process.stdout.write("app: followed\n");
  } finally {
    await again.stop();
  }
}

const { values } = parseArgs({ options: { aikuora: { type: "string" } } });
if (values.aikuora === undefined) throw new Error("usage: follow.ts --aikuora <program>");
const desk = await Desk.open(resolve(values.aikuora));
const project = join(desk.folder, "records");
process.once("SIGINT", () => {
  void desk.close(project).finally(() => process.exit(1));
});
try {
  await guide(desk);
} finally {
  await desk.close(project);
}
