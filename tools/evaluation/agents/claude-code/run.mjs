// Gives Claude Code the request on its standard input, prints its whole transcript, and then what it
// cost. Exit 0 when it finished, 1 when it gave up or spent its limit, 3 when its provider failed it.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, symlinkSync } from "node:fs";

const BROKEN = 3;
const SKILLS = ".agents/skills";

// It looks for skills in a folder of its own; the installers of skills link it to the standard's.
if (existsSync(SKILLS)) {
  mkdirSync(".claude/skills", { recursive: true });
  for (const skill of readdirSync(SKILLS)) {
    symlinkSync(`../../${SKILLS}/${skill}`, `.claude/skills/${skill}`);
  }
}

const claude = spawn(
  "claude",
  [
    "--print",
    `--model=${process.env.AGENT_MODEL}`,
    `--max-budget-usd=${process.env.AGENT_MAX_USD}`,
    "--output-format=stream-json",
    "--verbose",
    "--permission-mode=bypassPermissions",
    // The guide is all it reads.
    "--disallowedTools=WebFetch,WebSearch",
    "--strict-mcp-config",
    "--no-session-persistence",
  ],
  { stdio: ["inherit", "pipe", "inherit"] },
);
let printed = "";
claude.stdout.setEncoding("utf8").on("data", (chunk) => {
  printed += chunk;
  process.stdout.write(chunk);
});
await new Promise((ended) => claude.on("close", ended));

const messages = printed.split("\n").flatMap((line) => {
  try {
    return [JSON.parse(line)];
  } catch {
    return [];
  }
});
const result = messages.findLast(({ type }) => type === "result");
console.log(JSON.stringify({ cost_usd: result?.total_cost_usd ?? 0 }));
// A run that ends in an error of a call to the model says `success` with `is_error`.
if (result === undefined || (result.is_error && result.subtype === "success")) {
  process.exitCode = BROKEN;
} else {
  process.exitCode = result.is_error ? 1 : 0;
}
