# How do I write an agent?

An **agent** is a model that can use your tools. You write what it is for. The model decides when to
use each tool, and a person approves what it writes.

This page adds an agent to the calendar project of the [page before](project.md).

## 1. Write the agent

```ts
// agents/planner.ts
import { agent, model, provider } from "@aikuora/sdk";

import { addEvent } from "../tools/add-event.ts";
import { listEvents } from "../tools/list-events.ts";

const anthropic = provider({ name: "anthropic", kind: "anthropic" });

const standard = model({ name: "standard", provider: anthropic, id: "claude-sonnet-5-6" });

export const planner = agent({
  name: "planner",
  description: "Keeps the team's calendar",
  instructions: `You keep the team's calendar.
Look at the events before you add one, so none is added twice.
Adding an event waits for a person. If they reject it, say so and stop.`,
  model: standard,
  tools: [addEvent, listEvents],
});
```

- **`provider`** is the company that runs the model. `kind` is `anthropic` or `openai`. The name is
  yours.
- **`model`** is one of that company's models. `id` is the company's own name for it.
- **`instructions`** is what the model reads first. Say what the agent does, and when it must stop.
- **`tools`** is all the agent can do. It can use nothing else.

Pass the objects themselves, not their names: `model: standard`, never `model: "standard"`.

Check the `id` in your provider's list of models. Companies retire old ones, and a retired model
answers with an error.

## 2. Add it to the project

```ts
// index.ts
import { project } from "@aikuora/sdk";

import { planner } from "./agents/planner.ts";
import { addEvent } from "./tools/add-event.ts";
import { listEvents } from "./tools/list-events.ts";

export default project({ tools: [addEvent, listEvents], agents: [planner] });
```

Each tool of the agent must also be in the project's `tools`. You do not list models or providers:
they come with the agent.

## The test model and a real one

You can try an agent with no key and no cost. Without a key, `aikuora dev` answers with a **test
model**. It does not think. It follows fixed rules:

| You type | It does |
|---|---|
| `/add_event {"title": "Demo", "day": "Friday"}` | Calls that tool with that input |
| `list events` | Calls the tool whose name has those words |
| Anything else | Says it is a test model, and how to call each tool |

So use it to test your tools and your approvals. It cannot tell you whether your `instructions` are
good.

For that you need a real model, and its key. **A person enters the key**, in their own terminal, with
`aikuora keys set anthropic`. The code does not change. Never write a key in the code or in a chat.

## Two settings of a model

Both are optional.

```ts
// models/careful.ts
import { model, provider } from "@aikuora/sdk";

const anthropic = provider({ name: "anthropic", kind: "anthropic" });

export const careful = model({
  name: "careful",
  provider: anthropic,
  id: "claude-opus-5-6",
  reasoning: "high",
  output: 16_000,
});
```

- **`reasoning`** is how much the model thinks before it answers: `low`, `medium` or `high`.
- **`output`** is the most tokens it may write in one answer. It is 8,192 if you leave it out.

If two agents use one provider, declare it once, in a file of its own, and import it in both. Two
providers with one name are refused.

## Limits

| What | Limit |
|---|---|
| A name of an agent, a model or a provider | Lowercase letters, numbers and `_`; it starts with a letter; up to 64 |
| Agents in a project | 16 |
| Providers in a project | 16 |
| Tools of one agent | 64 |
| `description` of an agent | 1,024 characters, and never empty |
| `instructions` of an agent | 32 KiB, and never empty |
| `output` of a model | 65,536 tokens |

## When something fails

The first two stop the deploy. `not_offered` goes back to the model. The others end the agent's
turn. `…` stands for a name of yours.

| What you read | What to do |
|---|---|
| `the agent … offers the tool …, which the manifest does not declare` | Add the tool to the project's `tools` |
| `the model provider … is declared twice` | Declare it once, and import it |
| `key_missing` | The provider has no key. Ask a person to enter it |
| `key_revoked` | Someone removed the key. Ask a person to enter a new one |
| `provider_failed` with `key_refused` | The key is wrong. Ask a person to enter it again |
| `provider_failed` with `model_not_found` | The `id` is wrong, or the model was retired. Use a current one |
| `provider_failed` with `rate_limited` | The provider asks you to slow down. Wait, and try again |
| `output_limit` | The answer was cut. Raise `output` |
| `too_many_answers` | The model went on calling tools, 16 answers in a row. Say in `instructions` when to stop |
| `too_many_tool_calls` | One answer asked for more than 16 calls, so none ran. Ask in `instructions` for fewer at a time |
| `not_offered` | The model asked for a tool this agent does not have. Add it to the agent's `tools` |

## Every other name for agents

| Name | What it is |
|---|---|
| `AgentDeclaration`, `ModelDeclaration`, `ProviderDeclaration` | The types of what you pass to `agent`, `model` and `provider` |
| `Agent`, `Model`, `Provider` | The types of what you get back |
| `ProviderKind`, `Reasoning` | The types of `kind` and of `reasoning` |
