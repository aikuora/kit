# The evaluation with a coding agent

It answers one question: can a coding agent that never saw Aikuora build a project with the skill and
the guide alone? It gives an agent an empty folder and a request, and reports how it went.

```sh
node tools/evaluation/main.ts --agent tools/evaluation/fixtures/agent --out target/evaluation/first
```

It needs Docker, and the skill in `skills/`. `target/evaluation/first` then holds:

| File          | What it says                                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `report.json` | How the run ended, how long the agent took, what it cost, whether it had the skill, and what the person was asked and answered |
| `agent.log`   | All the agent printed                                                                                                          |
| `project/`    | The folder as the agent left it                                                                                                |

| Option                | What it does                                                         |
| --------------------- | -------------------------------------------------------------------- |
| `--minutes <n>`       | How long the agent may take; without it, 40                          |
| `--aikuora <program>` | The command the agent gets, built for Linux; without it, it has none |
| `--without-skill`     | The agent does not get the skill                                     |

The command exits 0 when the agent ended by itself, 1 when it did not, and 2 when the
evaluation could not run or the model's provider broke the run.

## What the agent gets

- An empty folder, but for the skill, in `.agents/skills`.
- [request.md](request.md), on its standard input. It asks for a helpdesk that no page or example uses.
- npm, with this commit's own `@aikuora/sdk` and `@aikuora/client`, from a small registry in a
  container beside it. Any other package comes from npm.
- No web. Its network reaches that registry, npm and its model's provider, and nothing else.

## What an agent is

A folder with a `Dockerfile`. Its program reads the request from its standard input, works in the
folder it starts in, and exits 0 when it is done. The last line it prints says what it cost, in US
dollars: `{"cost_usd": 1.48}`. The image needs npm.

One with a model says so in `agent.json`: its provider's `address`, the only `paths` it may call, the
`header` its key goes in, and `key`, the variable that holds it. The agent never has the key, so nothing it leaves can hold it. It sends
its calls to `http://registry:4873/model`, and the registry passes them on with the key, but none that asks
the provider to read the web. An agent that exits 3 says that its provider broke the run.

`agents/claude-code` is Claude Code. Its `Dockerfile` fixes its version, its model and the most one run
may spend, US$4. Its key goes in `ANTHROPIC_API_KEY`.

`fixtures/agent` is a made-up one, with no model and no key. It copies a minimal project.

## The person

`--person <command>` runs a command in the folder the agent left, once the agent ended. It runs on this
machine, in a terminal of its own, as a person would. The runner plays that person. It answers yes only
when every host, endpoint, tool and field in the question is in the request. It does not compare the
values of a write. A command that says nothing for 5 minutes is closed.

## The judge

```sh
node tools/evaluation/judge.ts --project target/evaluation/first/project \
  --out target/evaluation/first --aikuora target/debug/aikuora
```

It tries the project an agent left, on a new engine, and believes nothing the agent says. It puts a
helpdesk of its own in the place of the request's, and reads there what arrived. The project passes when:

1. It starts, and asks for no more than the request does.
2. A ticket asked for in the terminal waits. Rejected, it sends nothing. Approved, it arrives once, with
   the exact body.
3. The same happens in the web page, in a browser, which shows what waits and not only the message sent. The page is found by what it is: a box to write in,
   and buttons that approve and reject.

`judge.json` says whether it `passed`, and `why` not. `judge.log` holds what the terminal showed. It
exits 0 when the project passes, 1 when it does not and 2 when it could not try it. It needs Docker, the
network and Chromium.

## Before a release

The workflow [agent.yml](../../.github/workflows/agent.yml) makes 5 runs of `agents/claude-code`, judges
each, and `verdict.ts` counts them: 4 must pass. [docs/releases.md](../../docs/releases.md#the-agents-test)
says when.

By hand it only measures, on any branch: `gh workflow run agent.yml --ref <branch> -f runs=5 -f
skill=false`.

## The guide, followed

`node tools/evaluation/follow.ts --aikuora <program>` needs no agent. It does what the pages say, as
written, on a real engine: it types the lines of `start` and waits for what they show, then writes the
files of `project`, `agents` and `app` and approves a write of each. `moon run repo:guide` builds the
command and runs it. It needs Docker, the network and Chromium (`pnpm exec playwright install
chromium`).

## Tests

`moon run repo:packages-test` runs them: what the person approves and how they answer in a terminal,
the registry, how a cost is read, how the model's calls get their key and how runs are counted. They
need no Docker. A whole run, with the made-up agent, is started by hand.
