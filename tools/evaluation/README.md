# The evaluation with a coding agent

It answers one question: can a coding agent that never saw Aikuora build a project with the skill and
the guide alone? It gives an agent an empty folder and a request, and reports how it went.

```sh
node tools/evaluation/main.ts --agent tools/evaluation/fixtures/agent --out target/evaluation/first
```

It needs Docker, and the skill in `skills/`. `target/evaluation/first` then holds:

| File | What it says |
|---|---|
| `report.json` | How the run ended, how long the agent took, what it cost, and what the person was asked and answered |
| `agent.log` | All the agent printed |
| `project/` | The folder as the agent left it |

`--minutes <n>` sets how long the agent may take; without it, 40. The command exits 0 when the agent
ended by itself, 1 when it did not, and 2 when the evaluation could not run.

## What the agent gets

- An empty folder, but for the skill, in `.agents/skills`.
- [request.md](request.md), on its standard input. It asks for a helpdesk that no page or example uses.
- npm, with this commit's own `@aikuora/sdk` and `@aikuora/client`, from a small registry in a
  container beside it. Any other package comes from npm.

## What an agent is

A folder with a `Dockerfile`. Its program reads the request from its standard input, works in the
folder it starts in, and exits 0 when it is done. The last line it prints says what it cost, in US
dollars: `{"cost_usd": 1.48}`. The image needs npm.

`fixtures/agent` is a made-up one, with no model and no key. It copies a minimal project.

## The person

`--person <command>` runs a command in the folder the agent left, once the agent ended. It runs on this
machine, in a terminal of its own, as a person would. The runner plays that person. It answers yes only
when every host, endpoint, tool and field in the question is in the request. It does not compare the
values of a write. A command that says nothing for 5 minutes is closed.

## The guide, followed

`node tools/evaluation/follow.ts --aikuora <program>` needs no agent. It does what the pages say, as
written, on a real engine: it types the lines of `start` and waits for what they show, then writes the
files of `project`, `agents` and `app` and approves a write of each. `moon run repo:guide` builds the
command and runs it. It needs Docker, the network and Chromium (`pnpm exec playwright install
chromium`).

## Tests

`moon run repo:packages-test` runs them: what the person approves and how they answer in a terminal,
the registry, and how a cost is read. They need no Docker. A whole run, with the made-up agent, is
started by hand.
