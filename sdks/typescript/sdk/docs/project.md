# How do I write a project?

A project is a folder of TypeScript, named `aikuora/`. It says three things:

- which systems your code may call;
- which tools an agent can use;
- which agents there are.

`aikuora init` makes the folder, with everything the build needs. You change the files below.

This page writes a small project. Its tools read and change a team's calendar. The
[next page](agents.md) adds the agent that uses them.

## 1. Say which system you call

A **connector** describes one system, and each call you may make to it.

```ts
// connectors/calendar.ts
import { connector } from "@aikuora/sdk";

export const calendar = connector({
  name: "calendar",
  host: "calendar.example",
  credential: { kind: "bearer" },
  endpoints: {
    list: { method: "GET", path: "/events", effect: "read" },
    add: {
      method: "POST",
      path: "/events",
      effect: "write",
      facts: { title: { in: "body" }, day: { in: "body" } },
    },
  },
});
```

- **`host`** is only a name. Leave out `https://`, the port and the path. Calls always use HTTPS.
- **`credential`** says how the system takes its key. `bearer` is the only kind: the key travels as
  `Authorization: Bearer <key>`. Aikuora adds it to the call. Your code never sees it.
- **`endpoints`** lists the calls, by a name you choose. No other call can be made.
- **`effect`** is `read` or `write`. A read runs at once. A write waits until a person approves it.
- **`facts`** are the values the call sends. The person sees each one before they approve. A value
  that is not a fact cannot be sent.

The call to `add` sends `{"title": …, "day": …}` as its JSON body.

## 2. Write a tool

A **tool** is one thing an agent can do. This one makes the write.

```ts
// tools/add-event.ts
import { tool } from "@aikuora/sdk";
import { z } from "zod/mini";

import { calendar } from "../connectors/calendar.ts";

const CREATED = 201;

export const addEvent = tool({
  name: "add_event",
  description: "Adds an event to the team's calendar",
  input: z.object({ title: z.string().check(z.minLength(1)), day: z.string() }),
  uses: [calendar.add],
  run: ({ title, day }, call) => {
    const answer = call(calendar.add, { body: { title, day } });
    if (answer.status !== CREATED) {
      throw `the calendar answered ${answer.status}`;
    }
    return { added: title, day };
  },
});
```

- **`description`** is what the model reads to choose the tool. The person who approves sees it too.
- **`input`** is what the model must give. Write it with `zod/mini`, not `zod`.
- **`uses`** lists the endpoints the tool may call.
- **`run`** does the work. What it returns goes back to the model, as JSON.
- **To fail, throw a text**, as above. The model reads it. Do not throw an `Error`: its message is
  lost.

This one only reads, so nobody has to approve it.

```ts
// tools/list-events.ts
import { tool } from "@aikuora/sdk";
import { z } from "zod/mini";

import { calendar } from "../connectors/calendar.ts";

const OK = 200;

export const listEvents = tool({
  name: "list_events",
  description: "Lists the events of the team's calendar",
  input: z.object({}),
  uses: [calendar.list],
  run: (_input, call) => {
    const answer = call(calendar.list, {});
    if (answer.status !== OK) {
      throw `the calendar answered ${answer.status}`;
    }
    const events: unknown = JSON.parse(answer.body);
    return { events };
  },
});
```

`call` answers two things: `status`, a number, and `body`, always a text. Read JSON with
`JSON.parse`.

## 3. List what the project has

The entry file is the one `main` names in `package.json`. It exports the project.

```ts
// index.ts
import { project } from "@aikuora/sdk";

import { addEvent } from "./tools/add-event.ts";
import { listEvents } from "./tools/list-events.ts";

export default project({ tools: [addEvent, listEvents] });
```

**`project`** lists the tools. One that is not in the list does not exist for Aikuora. You do not
list connectors: they come with the tools that use them.

## What works differently here

**`call` is not a promise.** It gives the answer directly. Do not write `await call(…)`.

**A tool that writes runs again after the approval.** It stops at the write and waits. Once a person
approves, it starts again from its first line, with the same input. A call that already had its
answer is not sent again: it gives the same answer. So make the same calls, in the same order, every
time.

**A rejected write ends the tool.** The code after that call does not run.

**A tool can only use `call`.** There is no `fetch`, no file, no clock and no random number. If you
need today's date, take it as an input.

**Facts travel only in the body, for now.** `path` and `query` type-check, but the call is refused.
Use a fixed path, and send an id as a fact in the body.

**The code cannot read your computer's variables.** It may read only `process.env.NODE_ENV` and
those that start with `AIKUORA_PUBLIC_`. The build replaces each one with its value. Never put a key
there.

## Limits

| What | Limit |
|---|---|
| A name of a connector, an endpoint, a fact or a tool | Lowercase letters, numbers and `_`; it starts with a letter; up to 64 |
| A tool's description | 1,024 characters |
| Calls one run of a tool makes | 16 |
| Time one run takes | 30 seconds |
| Memory one run uses | 256 MiB |
| What a tool returns | 65,536 characters |

## When something fails

`…` stands for a name or a number of yours.

| What you read | What to do |
|---|---|
| `the component stopped with an error` | Look for two tools, or two connectors, with one name. Give each its own |
| `the host of … is not a host name` | Leave only the name: `calendar.example` |
| `the … name … is not a lowercase name of up to 64 characters` | Use lowercase letters, numbers and `_` |
| `… reads process.env.…` | Rename the variable so it starts with `AIKUORA_PUBLIC_`. If it is a key, take it out of the code: a person enters it |
| `the project's package.json has no main: point it to the entry file` | Add `"main": "index.ts"` |
| `facts in the path or the query cannot be sent yet` | Send them in the body |
| `… does not list … in uses` | Add the endpoint to the tool's `uses` |
| `the input of … is not valid: …` | The model gave a wrong input. Say in `description` what you expect |
| `the tool stopped with an error` | The code failed, or threw an `Error`. Throw a text that says why |
| `the tool ran past its time limit` | Make fewer calls, or do less in one run |
| `the tool ran past its memory limit` | Ask the system for less at once, and return only what the model needs |
| `no_grant` | Nobody approved what this version may do. Ask a person to approve it |
| `rejected` | A person said no. Nothing was sent. Do not try again on your own |
| `expired` | Nobody answered in time. Nothing was sent |

## Every other name in the package

You rarely need these. They are here so you do not have to guess.

| Name | What it is |
|---|---|
| `ConnectorDeclaration`, `EndpointDeclaration`, `ToolDeclaration` | The types of what you pass to `connector`, of each of its endpoints, and to `tool` |
| `Connector`, `Endpoint`, `Tool`, `Project` | The types of what you get back |
| `CredentialKind`, `Effect`, `Method`, `Fact`, `Travel` | The types of the values in a connector |
| `Call`, `CallRequest`, `Answer` | The types of `call`, of what it sends and of what it answers |
| `manifestOf`, `ProjectManifest`, `FORMAT` | What Aikuora reads from a project, its type and its format's number. Use `manifestOf` in a test, to see what your code declares |
| `config`, `OUT_DIR`, `BUNDLE` | In `@aikuora/sdk/vite`: the build's settings, and where it writes. `vite.config.ts` exports that module's default, and needs nothing else |
| `serve`, `Served` | In `@aikuora/sdk/runtime`: the build uses them. Your code never does |
