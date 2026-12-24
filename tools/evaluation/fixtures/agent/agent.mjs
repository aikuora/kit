// Does what a coding agent does, with no model: reads the request and the skill, writes a project and
// installs it. It fails when something it was promised is not there.
import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, readdirSync } from "node:fs";

const request = readFileSync(0, "utf8");
if (!request.includes("helpdesk")) throw new Error("there is no request");
if (readdirSync(".").join() !== ".agents") throw new Error("the folder is not empty");
readFileSync(".agents/skills/aikuora/SKILL.md");
cpSync("/finished", ".", { recursive: true });
execFileSync("npm", ["install", "--no-audit", "--no-fund"], { stdio: "inherit" });
readFileSync("node_modules/@aikuora/sdk/docs/project.md");
console.log(JSON.stringify({ cost_usd: 0.01 }));
