# sdk

`@aikuora/sdk`, the package a builder writes a project with: its connectors, its tools, its agents
with the models and model providers they run on, and the build that bundles them into the one
module the platform compiles. It serves flow 2, deploying a
project; what each version holds is the project format, `contracts/engine/project.schema.json`.
The builder's app talks to the project's agents with `@aikuora/client`, a package of its own.

Its guide ships with it, so it always matches the version installed:

| Page | What it answers |
|---|---|
| [docs/project.md](docs/project.md) | How do I write a project: its connectors and its tools? |
| [docs/agents.md](docs/agents.md) | How do I write an agent, and what changes between the test model and a real one? |

The project's `package.json` names its entry file as its `main`, and its `vite.config.ts` is
`export { default } from "@aikuora/sdk/vite";`. `aikuora deploy` runs the build. The project brings
`zod` (`^4.6.7`) and Vite (`^8.4.2`) itself, as peer dependencies: the SDK imports only Vite's
types and `zod/mini`'s `toJSONSchema`, and its build uses Vite 8's Rolldown options, so any Vite 8 from 8.4.2 on builds it. Node 22.12 or
later runs it: Vite 8's range without Node 20, past its end of life.

## How it works

```mermaid
flowchart LR
  code["the project's code: connector, tool, provider, model, agent, project"]
  build["@aikuora/sdk/vite: one bundle, .aikuora/build/project.js"]
  runtime["@aikuora/sdk/runtime: manifest and run"]
  wit["aikuora:tool/connector@0.2.0: call"]
  code --> build
  build -- "serves the default export through" --> runtime
  runtime -- "a listed endpoint's call" --> wit
```

**connector** declares a host, the kind of credential the project admin enters, and each endpoint's
method, path, effect and facts; it returns one reference per endpoint, `<connector>.<endpoint>`.
**tool** takes a name, a description, its input as a `zod/mini` schema, the endpoints it `uses`,
and its `run`, whose `call` accepts only those endpoints and only their declared facts, grouped by
where each travels: calling anything else does not type-check, and the runtime refuses it too.
**provider** names a model provider and its kind, `anthropic` (the Messages API) or `openai` (the
Responses API); its address is the kind's own or the operator's, and a project admin enters its key
through a governance client. **model** takes a name, its provider as the declared object, its `id` at the provider,
and optionally `reasoning` (`low`, `medium` or `high`) and `output`, the most tokens per call
(8,192 when left out). **agent** takes a name, a description, its instructions, its model and the
tools it offers, each as the declared object, and optionally `scripts`, whether its model may write
Python scripts that call those tools (it may not when left out), so a reference to anything
undeclared, or to a name, does not type-check. Its `components` are the parts of the app that it may show.
**component** declares one of those parts. It takes a name, what the part is for, and its data as a
`z.object`. The manifest writes the data as the JSON Schema that the engine checks. The schema describes
the data as the app gets it, so a field with a default is always there. The engine refuses a pattern that
looks ahead. `zod` writes some beside a format that says the same, and the manifest keeps only the format.
**project** lists the tools and the agents; a connector is deployed when a
listed tool uses it, a model or a component when a listed agent has it, and a provider when such a model runs
on it. The manifest writes each tool's input as JSON Schema (Draft 2020-12), with `toJSONSchema`
from `zod/mini`, as the model writes it, so a field with a default may be left out; it refuses two
different declarations of a tool, a connector or a component with one name. Two providers, models or agents with
one name, and an agent offering a tool the project does not list, are written as they are, since a
component's manifest cannot fail with a reason: the platform refuses that version, naming them. The
platform checks every name, count, size and reference again when it keeps the version. Nothing a project declares is read when its module
loads: the manifest is written, and a declaration's fields are read, only when the platform asks,
so the same code always yields the same manifest.

**runtime** is what the bundle's entry exports through the tool interface: `manifest`, the
project's manifest as JSON text, and `run`, which checks the tool's input against its schema, runs
it and returns its output as JSON text. A failure is thrown as a string, the result's error.

**vite** is the build: Vite 8 bundles the `main` file and every dependency into
`.aikuora/build/project.js`, leaving out only `aikuora:tool/*`. In the project's own code, outside
`node_modules`, it replaces each read of `process.env.NODE_ENV` and `process.env.AIKUORA_PUBLIC_*` with
its value at build, and fails on any other read of `process.env`, naming the variable and the file,
so nothing else of the builder's machine reaches the platform. Dependencies are not checked: what
they read stays a read, which finds no `process` in the component.

The types of the project format and of the tool interface are generated from
`contracts/engine/project.schema.json` (json-schema-to-typescript) and `tool.wit` (jco), by `pnpm run
generate`, which `pnpm run build` runs before compiling to `dist/`.

## Contracts

It writes the project format, `contracts/engine/project.schema.json`, and imports the tool
interface, `contracts/engine/tool.wit`; they are owned by `conductor` and `sandbox`.

## Tests

`moon run repo:sdk-test` runs Vitest on the manifest (the project format's own example), agents
(models, providers and components found once through them, a component's data as the JSON Schema the
engine checks, nothing of components when no agent shows one, tools' inputs as JSON Schema, two declarations with
one name, written for the platform to refuse or refused, `scripts` only when an
agent says it, an agent offering a tool the project does not list), dispatch (input checks, endpoints a tool does not list, a call's failure), the
environment check, a real build of the fixture projects in `test/fixtures`, the package's
entries and peers (`.`, `/runtime` and `/vite`, with Vite and zod) and the pages it ships, and the
guide in `docs/` (`test/guide.test.ts`). The guide's blocks of code are complete files, and the only
copy of its examples: the test type-checks them, builds them and runs their tools. It fails too on a
name the package exports that no page has, on a name a page writes that does not exist, and on a
quoted message nobody writes; the engine's messages are listed in the test, copied from its code. `moon run repo:typecheck`
checks that calls to an endpoint a tool does not list, and references to a provider, model or tool
by name or to the wrong kind of declaration, fail to type-check.
