import { describe, expect, it } from "vite-plus/test";

import { judgeSkill } from "./skill.ts";

const PATH = "skills/aikuora/SKILL.md";
const PAGES = ["start", "run", "application", "project", "agents", "app"].map(
  (page) => `aikuora docs ${page}`,
);
const SOUND = `---
name: aikuora
description: Builds on Aikuora
metadata:
  source: https://example.com
---

Read the page first.

\`\`\`sh
${PAGES.join("\n")}
\`\`\`
`;

const messages = (text: string) => judgeSkill(PATH, text).map(({ message }) => message);

describe("judgeSkill", () => {
  it("passes a skill that follows the format and only points to the guide", () => {
    expect(judgeSkill(PATH, SOUND)).toEqual([]);
  });

  it.each([
    ["no header", SOUND.slice(4), "has no header between two lines of ---"],
    ["a field of its own", SOUND.replace("metadata", "version"), "the format has no field version"],
    [
      "another name than its folder's",
      SOUND.replace("name: aikuora", "name: kit"),
      "its name is not its folder's, aikuora",
    ],
    ["no description", SOUND.replace(/description.*\n/, ""), "has no description"],
    [
      "too long a description",
      SOUND.replace("Builds on", "a".repeat(1025)),
      "description is over 1024 characters",
    ],
    [
      "a page the guide does not have",
      `${SOUND}\nRead \`aikuora docs billing\`.\n`,
      "names the page billing, which the guide does not have",
    ],
    [
      "a page it leaves out",
      SOUND.replace("aikuora docs app\n", ""),
      "never says when to read the page app",
    ],
  ])("reports %s", (_, text, message) => {
    expect(messages(text)).toEqual([message]);
  });

  it("reports a block of another language, at the line that opens it", () => {
    expect(judgeSkill(PATH, `${SOUND}\n\`\`\`ts\n1;\n\`\`\`\n`)).toEqual([
      {
        path: PATH,
        line: 19,
        rule: "skill",
        message: "a block of code that is not shell",
      },
    ]);
  });

  it.each(['import { tool } from "@aikuora/sdk";', "const add = 1;", "tool({ name })"])(
    "reports a project's code in a block of shell: %s",
    (line) => {
      expect(messages(`${SOUND}\n\`\`\`sh\n${line}\n\`\`\`\n`)).toEqual([
        "holds a project's code, which only the guide shows",
      ]);
    },
  );

  it.each(["Claude Code", "Codex", "Cursor"])("reports the name of one agent: %s", (agent) => {
    expect(messages(`${SOUND}\nIn ${agent}, open a terminal.\n`)).toEqual([
      "names one agent, and the skill serves them all",
    ]);
  });
});
