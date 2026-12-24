# cli

`aikuora`, the command line a builder starts a project from a template, signs in, creates projects,
deploys them and reads their agent sessions' traces with. It serves flow 2, deploying a project, and
the builder's debugging of an agent, through the engine's operation and deploy APIs, and GitHub's
archive of `main` of `aikuora/kit` for the templates.

| Command | What it does |
|---|---|
| `aikuora init [<folder>]` | Creates `aikuora/`, with the template's `apps/` and `systems/` when it has them, in the current folder, or in the folder, which it makes if missing, from the default template, `starter`, which has only `aikuora/`; refuses when any of the folders it would create exists; prints each file created and the next commands |
| `aikuora init --template` (`-T`) | Lists the templates, one line each with its name and the feature its `package.json` `description` names, to pick one with the arrow keys at a terminal; elsewhere it only prints the list and writes nothing |
| `aikuora init -T <name>` | Copies that template without asking |
| `aikuora login --operator <address>` | Keeps the operator credential, from standard input or a hidden prompt at a terminal, in the system's keychain for that platform, and makes that platform the one later commands use |
| `aikuora logout --operator <address>` | Removes that platform's operator credential from the system's keychain |
| `aikuora projects create <name> --oidc <issuer> --client-id <id>...` | Creates the project trusting each `--oidc` issuer with the `--client-id` that follows it (1 to 8 pairs), reads each provider's client secret, seals it so only the platform's `vault` opens it and stores it once, prints the project's id and its first project admin's invitation, and writes the id for that platform to `aikuora/.aikuora/project.json` |
| `aikuora deploy [<folder>]` | Builds `aikuora/`, or the folder, with pnpm and `@aikuora/sdk/vite`, uploads the bundle as a new version and prints what waits for a project admin and which model providers need a key |
| `aikuora sessions [--limit <count>]` | Lists the project's newest agent sessions, newest first, 20 or `--limit` (1 to 100): each one's id, agent, state and when it was opened |
| `aikuora trace <session>` | Shows the session's trace: each turn's model steps and tool calls with their session step, kind, state, start, duration, provider name and kind, model, tokens by kind, finish reason, tool, run state and error code, never a prompt, an answer or a tool's input or output |

`--platform <address>` picks another platform than the one `aikuora login` chose, and
`--project <id>` of `aikuora deploy`, `aikuora sessions` and `aikuora trace` another project than
`aikuora/.aikuora/project.json`'s, as in CI. `cargo build -p cli` builds it as `target/debug/aikuora`.

## How it works

```mermaid
flowchart LR
  main["main: arguments, one command"]
  templates["templates: init"]
  session["session: login, logout, session"]
  projects["projects: create, project_id"]
  deploy["deploy: deploy, answer"]
  traces["traces: sessions, trace, listed, traced"]
  platform["platform: one exchange with a platform"]
  link["link: HTTP to one base URL"]
  protocol["protocol: the sealed format"]
  main -- "a command" --> templates & session & projects & deploy & traces
  deploy & traces -- "the project's id" --> projects
  projects & deploy & traces -- "a call to the platform" --> platform
  templates & platform -- "a path and a body" --> link
  projects -- "a secret to seal, and its info" --> protocol
```

Each module has its `domain`, `application`, `ports` and `adapters`, and the others use only its
`mod.rs`; `moon run repo:layers` checks both. `platform` sends one exchange through `link` and
gives the status the call expects, or the platform's own words. `link` and `protocol` are crates of
their own that only `cli` uses: [link](../crates/link/README.md) reaches one base URL and nothing
else, and [protocol](../crates/protocol/README.md) holds the sealed credential format.

**templates** copies an example of `examples/` on `main` of `aikuora/kit` into new folders: its project,
`aikuora/`, and, when it has them, its apps, `apps/`, and the test systems its connectors call,
`systems/`. It refuses a folder whose `aikuora/` exists before downloading anything, and one that
holds another of the template's folders before writing anything. It creates each so that one
appearing meanwhile is still refused, removing those it made if a file cannot be written. The archive
adapter gets `https://codeload.github.com/aikuora/kit/tar.gz/refs/heads/main` once per command,
refusing more than 32 MiB downloaded, 128 MiB unpacked or 5,000 entries, and reads it in memory:
each `examples/<name>/` with an `aikuora/package.json` is a template, of which only regular files
below those three folders whose path holds plain names without control characters are kept, so
nothing is ever written outside them and no path printed can draw on the terminal. `-T` asks only when
standard input and standard error are a terminal, with dialoguer's list. Interface: `init`,
`Pick`, `Outcome`, `TemplateName`, `created`, `list`, and the adapters `GitHubArchive`,
`TerminalChoose` and `LocalFolder`.

**session** keeps only secrets in the system's keychain: one entry per platform, of the service
`aikuora:<host[:port]>` and the account `operator`, holding its operator credential, so each
platform shows under its own name. The current platform's address, no secret, is the file `platform`
in `aikuora`'s configuration folder: `$XDG_CONFIG_HOME/aikuora`, else `%APPDATA%\aikuora` on
Windows, else `~/.config/aikuora`. An address is `http` or `https`, a host and maybe a port,
lowercase, so one platform is always kept under one name. Interface: `login`, `logout`, `session`,
`Session`, `Address`, `Credential`, and the adapters `SystemKeychain` (keyring-core with the macOS
Keychain, Linux keyutils or the Windows Credential Manager), `ConfigFolder` and `TerminalPrompt`.

**projects** owns `aikuora/.aikuora/project.json`, `{"projects": {"<address>": "<id>"}}`: creating a
project adds its id for that platform and keeps the others'. Each `--oidc` takes the `--client-id`
that follows it, by their positions among the arguments; an issuer without its client id, or a
client id before any issuer, is refused before anything is asked. An issuer is an `https://` URL,
or an `http://localhost` one, which the platform accepts only where its operator allows local
issuers, such as the local stack; the platform decides. The invitation is the token the first
project admin redeems by signing in with it through a governance client, which passes it to the
platform's `authorize`; an answer that is no such token is refused. Each provider's client secret
is read before the project is made, so a missing or invalid one makes nothing: at a terminal, a
hidden prompt per provider; otherwise one line of standard input per provider, in the order of the
`--oidc` options, without the spaces around it, at most 1 KiB, without control characters. Once
the project is made, for each provider in turn it gets the project's key and a ticket from the
sealing route, seals the secret through the `Sealer` port for that key with the sealed format's
`info` (`protocol`'s `sealed_info` of the project, the purpose `oidc-client`, the issuer and the
ticket), drops it, and stores the sealed bytes through the client-secret route. The secret is
never printed, logged or kept: its type hides it from `Debug` and cannot be copied. When the
platform made the project but a secret was not stored, the error names each such provider and
why, and still shows the id and the invitation, which is shown only once; when the file cannot be
written, it shows them too. Interface: `create`, `project_id`, `pair`, `NewProject`, `Ports`, the
`Files` port and the adapters `OperationApi`, `LocalFiles`, `TerminalSecrets` and `HpkeSealer`
(the `hpke` crate with the suite `vault` opens: base mode, DHKEM(X25519, HKDF-SHA256),
HKDF-SHA256 and AES-128-GCM, no additional data, bytes in unpadded base64url).

**deploy** checks that the folder holds a `package.json`, finds the project's id, checks that pnpm
is installed and runs `pnpm install --config.engine-strict=true`, so pnpm refuses a Node outside
`engines.node`, then `pnpm exec vite build`, with the builder's own pnpm; pnpm's output
is shown as it runs, and a failure adds one line saying what failed. It reads
`.aikuora/build/project.js`, refuses one over 8 MiB, gets a deploy credential with the operator
credential, uploads the bundle, and reads the version every second, up to 600 times, until it runs
or was refused. The answer is one line per change that waits for a project admin, with host,
credential kind, endpoint, method, path, effect, facts and where each travels, or what a tool may
call; beside them one line per model provider the version declares whose key a project admin has
yet to enter through the governance API, `+ provider <name>, kind <kind> (needs a key)`; and a
warning when the project has 1 project admin. A refused version makes `aikuora` exit 1.
Interface: `deploy`, `answer`, `runs`, `Ports`, `Target`, and the adapters `Pnpm`, `PlatformApi`
and `Sleep`.

**traces** reads the operation API's session routes with the operator credential, for the project
`--project` names or `aikuora/.aikuora/project.json` names for the platform, as a deploy finds it. `aikuora
sessions` prints a header and one line per session with aligned columns, or that the project has no
session yet. `aikuora trace` refuses a session id that is not a UUID before asking, then prints the
session, and under each turn one line per step: its session step, kind, state, start and duration
(`not ended` without one), then only what the step has: the provider with its kind, the model, the
tokens by kind (input, output, cache read, cache write and reasoning first, `no tokens` when the
provider reported none), the finish reason, the tool, its run's state and the error code. The
operation API answers no content, so none can be printed. A refusal is the platform's own words, as
for every command. Interface: `sessions`, `trace`, `listed`, `traced`, `Ports`, `Target`,
`SessionId`, `MOST_SESSIONS` and the adapter `OperationApi`.

## Contracts

It consumes the engine's [operation API](../contracts/engine/operation.openapi.json) and
[deploy API](../contracts/engine/deploy.openapi.json), and writes the
[sealed credential](../contracts/engine/sealed.schema.json) format; it owns none. Each is a copy of
the engine's own, which `moon run repo:contracts` checks byte for byte against the commit
`tools/engine/engine.sh` pins.

## Sensitive zones

- **Credentials:** the operator credential it keeps in the system's keychain, and the OIDC client
  secrets it seals on the builder's machine, which reach no file, log, terminal or request in clear.
- **Identity:** each command that reaches a platform acts there as its operator, with the
  credential kept for that platform alone and sent only to its address; `aikuora deploy` trades it
  for a deploy credential of the project it uploads to.

## Use cases

Creating a project seals each client secret before it leaves the machine:

```mermaid
sequenceDiagram
  participant M as main
  participant A as projects: application
  participant S as TerminalSecrets
  participant O as OperationApi
  participant H as HpkeSealer
  M->>A: create(name, issuers and client ids)
  A->>S: each provider's client secret
  A->>O: create the project
  O-->>A: its id and the invitation
  loop each provider
    A->>O: the project's key and a ticket
    A->>H: seal the secret with sealed_info
    A->>O: store the sealed bytes
  end
  A-->>M: the id, the invitation, and any secret not stored
```

Deploying builds the project with the builder's pnpm and waits for the platform's answer:

```mermaid
sequenceDiagram
  participant M as main
  participant A as deploy: application
  participant N as Pnpm
  participant P as PlatformApi
  M->>A: deploy(folder, target)
  A->>N: install, then vite build
  A->>P: a deploy credential, then the bundle
  loop every second, until it runs or is refused
    A->>P: the version
  end
  A-->>M: answer: what waits for a project admin
```

## Tests

`moon run repo:test` runs, with the rest, `cli`'s unit and contract tests: the use cases with
in-memory keychains, choices, files, platforms, templates, folders, secrets and sealers; the pairing
of `--oidc` with `--client-id` through clap's own parsing; the sealer adapter, whose sealed bytes
open with the `hpke` crate and the suite `vault`'s adapter opens with, only with the same `info`
(`a_sealed_secret_opens_as_the_credential_store_opens_it_and_only_with_its_info`), and are of the
published format; the archive adapter against a stand-in serving archives built in the test (unsafe
paths, links, limits, another answer); the folder adapter in a scratch folder; the configuration
folder in a scratch folder; the keychain entries' names, never the system's keychain itself; the
answer's text and `project.json`; the session list's and the trace's text, and `--limit`'s range;
the wire types against the documents' examples; the API adapters against a stand-in platform; and
the pnpm adapter with a stand-in program. `moon run repo:e2e` runs `tests/e2e_deploy.rs` against the
engine at the commit `tools/engine/engine.sh` pins, started in Docker by `tests/stack.rs` under a
Compose project of its own, removed when the test ends: `aikuora login --operator` with the
credential the engine printed, `aikuora projects create` trusting the engine's Dex with the
platform's client secret there on standard input, which `conductor` marks stored, `vault` holds
sealed and neither database holds in clear, three deploys of the end-to-end project in
`tests/deployed` (first, unchanged, host changed), `aikuora sessions` of that project, which has
none, and `aikuora trace` of a session it does not have, which the platform refuses, then one
project and its first deploy per example in `examples/`, built with this repository's SDK. It points
`XDG_CONFIG_HOME` at a scratch folder, and its `aikuora login` keeps a credential in the system's
keychain under the engine's address, new each run, which `aikuora logout` removes when the test
ends, even when it fails: the binary that made the entry, which the keychain never asks about.
