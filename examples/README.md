# examples

Project codebases a builder copies to start a project, each showing one feature of Aikuora Engine
at its own level, and no two showing the same. `aikuora init` copies them as templates from `main`
of `aikuora/kit`, so a change merged here reaches the next `aikuora init` with no release of
anything.
They serve flow 2, deploying a project.

| Example | The feature it shows |
|---|---|
| [starter](starter/aikuora) | The first write a person approves, many writes answered at once, scripts over many rows, and answers that are screens. `aikuora init` copies it when no template is named. [What it has](#the-starter) |
| [notes](notes/README.md) | An agent that adds and lists notes: its write's text travels as a declared fact, the value an approval shows. Its web app signs an end user in at the project's provider, and its server trades their ID token for a platform token with the app's secret, through `@aikuora/client`, so they talk to the agent as themselves and approve each write it asks for from the exact effect the platform shows, which `@aikuora/client/react` draws. A project admin adds the app through a governance client by its client id at the provider; the secret it shows them then goes in the setting `AIKUORA_APP_SECRET` of the app's server. Its test system is the notes API its connector calls |

### The starter

| Part | What it shows |
|---|---|
| The connector `records` and the tool `save` | A write that waits. Told `save my first record`, the agent asks for `POST /records {"text": "my first record"}`. The system it writes to, `records.example`, does not exist |
| The connector `sales`, its test system and the tool `list_sales` | A script over many rows: the 500 made-up sales of the test system |
| The component `sale` | A part of the app's own, which the agent may show beside its tables and records |
| The app `apps/web` | One server with no build. It signs a person in and draws each answer with `<Screen>` of `@aikuora/client/react`. It draws the writes of a script as one list, with `<Tree>`: a box for each write, and one answer |

## How it works

`examples/<name>/aikuora/` is the `aikuora/` folder a builder gets from that example, and
`examples/<name>/apps/` holds the apps an example talks to its project with, each with its own
`package.json`. `examples/<name>/systems/<connector>/` holds a test system: what the connector of that
name calls while the project is tried, with a `package.json` and no dependency beyond Node. Apps
and test systems start with their `dev` script. `aikuora init` copies the three folders, those the
example has, and nothing else of it. The `aikuora/` folder's `package.json` names its entry file as `main`, the Node range it runs
with, and `@aikuora/sdk` with Vite, which `aikuora deploy` runs, and its `description` says the
feature the example shows, the line `aikuora init --template` lists it with. An example pins no pnpm
version (`packageManager`), so a builder installs it with the pnpm they have: pnpm 10 cannot switch
to a pinned pnpm 12.

An example is never tagged, released or published. Its `aikuora/package.json` carries its own `version`,
raised when the example, one of its apps or its test system gains or loses something. Each `package.json`, the
`aikuora/` folder's and each app's, names the range it is written for of each package it uses:
`@aikuora/sdk` in both, and `@aikuora/client` in both web apps. The notes name `>=0.2.0 <1.0.0`. The starter names
`>=0.3.0 <1.0.0` of the SDK, the first with components, and `>=0.4.0 <1.0.0` of the client, the first with lists of writes. Every later 0.x is taken, so a release never leaves an
example behind. `^0.4.0` would stay on 0.4 once 0.5.0 is out. Raise the first number only once that version is on npm: before, a fresh copy could not install. For a
day after a release pnpm may still give the version before, unless the range leaves it out. A builder's lockfile keeps the
version they started with; without one, an install may take a later 0.x that changes how something is written. `published` in
[docs/checks.md](../docs/checks.md) judges each range. In this
repository, `pnpm-workspace.yaml` overrides both packages with `workspace:*`, so each example and
each app builds with the packages of the same commit while its `package.json` keeps its ranges.

To try an example with packages not published yet, this repository's own, a builder uses the same
kind of override in their own repository, pointing to this repository's packages after `pnpm
--filter @aikuora/sdk --filter @aikuora/client run build`, without editing the copied files: a
`pnpm-workspace.yaml` beside `aikuora/` with

```yaml
packages:
  - "aikuora"
  - "apps/*"
overrides:
  "@aikuora/sdk": "link:<this repository>/sdks/typescript/sdk"
  "@aikuora/client": "link:<this repository>/sdks/typescript/client"
```

## Contracts

Each example writes the engine's project format, `contracts/engine/project.schema.json`, through
`@aikuora/sdk`, and both web apps call the platform API, `contracts/engine/platform.openapi.json`,
through `@aikuora/client`. The examples own no contract.

## Tests

`moon run repo:typecheck` checks every example, its apps and its test system against the packages of the same
commit, `moon run repo:notes-web-test` runs the notes web app's tests, its server's against
stand-ins of the provider and the platform, `moon run repo:notes-web-build` builds its pages,
`moon run repo:notes-system-test` runs the tests of both test systems and of the starter's page, which are in
`tools/examples` since what a builder copies brings none,
`moon run repo:e2e` deploys each example's `aikuora/`, as a project of its own, with the packages of the
same commit, on the engine `tools/engine/engine.sh` pins (`cli/tests/e2e_deploy.rs`), and runs the starter with `aikuora dev` (`cli/tests/e2e_dev.rs`), and
`moon run repo:published` fails on an example without a version of its own, or whose range of
`@aikuora/sdk` or `@aikuora/client`, in its `aikuora/` or one of its apps, neither a published version
nor the package's next release satisfies.
