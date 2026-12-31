# cli

`aikuora`, the command line a builder starts a project from a template, signs in, creates projects,
deploys them and reads their agent sessions' traces with. It serves flow 2, deploying a project, and
the builder's debugging of an agent, through the engine's operation and deploy APIs, and GitHub's
archive of `main` of `aikuora/kit` for the templates.

## Its guide

What a builder reads is in [`docs/`](docs): [`start`](docs/start.md) installs `aikuora` and goes from
an empty folder to a first approved write, and [`run`](docs/run.md) says what `aikuora dev` shows and
asks, with every other command. [`application`](docs/application.md) says how a program runs it in place
of a terminal. `aikuora docs` prints the three, from inside the program, and the pages of
the packages the project has installed.

## Commands

| Command | What it does |
|---|---|
| `aikuora init [<folder>]` | Creates `aikuora/`, with the template's `apps/` and `systems/` when it has them, in the current folder, or in the folder, which it makes if missing, from the default template, `starter`, which has the three; refuses when any of the folders it would create exists; prints each file created and the next commands |
| `aikuora init --template` (`-T`) | Lists the templates, one line each with its name and the feature its `package.json` `description` names, to pick one with the arrow keys at a terminal; elsewhere it only prints the list and writes nothing |
| `aikuora init -T <name>` | Copies that template without asking |
| `aikuora login --operator <address>` | Keeps the operator credential, from standard input or a hidden prompt at a terminal, in the system's keychain for that platform, and makes that platform the one later commands use |
| `aikuora logout --operator <address>` | Removes that platform's operator credential from the system's keychain |
| `aikuora projects create <name> --oidc <issuer> --client-id <id>...` | Creates the project trusting each `--oidc` issuer with the `--client-id` that follows it (1 to 8 pairs), reads each provider's client secret, seals it so only the platform's `vault` opens it and stores it once, prints the project's id and its first project admin's invitation, and writes the id for that platform to `aikuora/.aikuora/project.json` |
| `aikuora deploy [<folder>]` | Builds `aikuora/`, or the folder, with pnpm and `@aikuora/sdk/vite`, uploads the bundle as a new version and prints what waits for a project admin and which model providers need a key |
| `aikuora dev`, `aikuora apps add`, `aikuora keys set` | Run the project on this machine, let an app of the developer's talk to it, and set a real key: [`run`](docs/run.md) describes them, and **dev** below how they work |
| `aikuora dev --stdio` | The same run for a program, which reads messages and sends requests: [`application`](docs/application.md) |
| `aikuora docs [<page>]` | Lists the guide's pages, each with the version it belongs to, or prints one, with no network and no account |
| `aikuora sessions [--limit <count>]` | Lists the project's newest agent sessions, newest first, 20 or `--limit` (1 to 100): each one's id, agent, state and when it was opened |
| `aikuora trace <session>` | Shows the session's trace: each turn's model steps and tool calls with their session step, kind, state, start, duration, provider name and kind, model, tokens by kind, finish reason, tool, run state and error code, and below a script each tool it called with its state, start and duration, never a prompt, an answer or a tool's input or output |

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
  dev["dev: a project on this machine"]
  docs["docs: the guide's pages"]
  govern["govern: what waits, and each act"]
  talk["talk: an agent's sessions"]
  sign_in["sign_in: a sign-in with no browser"]
  platform["platform: one exchange with a platform"]
  link["link: HTTP to one base URL"]
  protocol["protocol: the sealed format"]
  main -- "a command" --> templates & session & projects & deploy & traces & dev & docs
  dev -- "a version" --> deploy
  dev -- "an approval, a key, an app" --> govern
  dev -- "a message, an answer" --> talk
  govern & talk -- "a sign-in" --> sign_in
  govern -- "a secret to seal" --> projects
  dev & govern & talk -- "a call to the platform" --> platform
  deploy & traces -- "the project's id" --> projects
  projects & deploy & traces -- "a call to the platform" --> platform
  templates & platform -- "a path and a body" --> link
  projects -- "a secret to seal, and its info" --> protocol
```

Each module keeps its rules in `domain` and what reaches the outside in `adapters`; `templates`,
`session`, `projects`, `deploy` and `traces` put their use cases in `application`, behind `ports`,
while `dev`, `docs`, `govern` and `talk` have neither, since what they do is drive real programs and
APIs, or read files.
The others use only a module's `mod.rs`. `moon run repo:layers` checks both. `platform` sends one exchange through `link` and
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

Beside them it writes `AGENTS.md`, `src/templates/agents.md`, which sends a coding agent to `aikuora
docs`; one that is there stays as it is, and the answer says so.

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
is shown as it runs, and a failure adds one line saying what failed. For an install, that line
says that Node is outside the range, or which package answered 404. Any other is pnpm's own error. It reads
`.aikuora/build/project.js`, refuses one over 8 MiB, gets a deploy credential with the operator
credential, uploads the bundle, and reads the version every second, up to 600 times, until it runs
or was refused. The answer is one line per change that waits for a project admin, with host,
credential kind, endpoint, method, path, effect, facts and where each travels, or what a tool may
call; beside them one line per model provider the version declares whose key a project admin has
yet to enter through the governance API, `+ provider <name>, kind <kind> (needs a key)`; and a
warning when the project has 1 project admin. A refused version makes `aikuora` exit 1.
Interface: `deploy`, `answer`, `refusal`, `refused`, `runs`, `Ports`, `Target`, and the adapters `Pnpm`, `PlatformApi`
and `Sleep`.

**traces** reads the operation API's session routes with the operator credential, for the project
`--project` names or `aikuora/.aikuora/project.json` names for the platform, as a deploy finds it. `aikuora
sessions` prints a header and one line per session with aligned columns, or that the project has no
session yet. `aikuora trace` refuses a session id that is not a UUID before asking, then prints the
session, and under each turn one line per step: its session step, kind, state, start and duration
(`not ended` without one), then only what the step has: the provider with its kind, the model, the
tokens by kind (input, output, cache read, cache write and reasoning first, `no tokens` when the
provider reported none), the finish reason, the tool, its run's state and the error code. Below a
script's line comes one for each tool it called, with its state, start and duration. The
operation API answers no content, so none can be printed. A refusal is the platform's own words, as
for every command. Interface: `sessions`, `trace`, `listed`, `traced`, `Ports`, `Target`,
`SessionId`, `MOST_SESSIONS` and the adapter `OperationApi`.

**dev** runs the project in `aikuora/` on an engine of its own. It needs Docker Engine 25 or later, with Compose 2.24.7
or later, and the developer's Node and pnpm. Everything it keeps is in `aikuora/.aikuora/dev/`, which
only its user reads and git ignores: the engine's Compose file, a copy of the engine's own; the
installation's keys, which the engine's key maker writes; `state.json`, with the ports, the
operator's credential, the project's id, the last version deployed, the terminal's secrets as an app
and what was shown last;
and `added.json`, with the apps added, their secrets, and the names, never the values, of the keys
set. A run holds the folder's lock, so a second one in the same project is refused. The images are the
ones the engine's release published, each by its digest in
[`images.json`](../contracts/engine/images.json). To try ones built from the engine's code,
`AIKUORA_DEV_ENGINE_IMAGES` names them, `{name}` standing for each program's.
The Compose project is named after the folder and a digest of its path, so two folders never share
an engine, and every Docker command names it. The ports are free ones from 20,000 to 32,000, picked
once, since the issuer's address is part of the project.

The first start makes a project governed by the local issuer's one person, `developer`, whom it
signs in with no password, and adds the terminal as an app of the project. A start that was cut
short goes on where it stopped. Each start then builds the project and deploys it. The bundle's own manifest, read with
Node before it is sent, names its agents and connectors.

A bundle that did not change makes no version: the run goes on with the last one, in a start as in a save. It must be the bundle that
version was built from, by its SHA-256, on the same engine's images. The engine must also say that the version is active, and that it
has none after it. A person sees no difference, except that it is ready sooner. When a deploy ends with no answer, the last version is
forgotten, so the next deploy makes one, though nothing changed.

When the platform took a version in but did
not say how it stands, the run asks it again until it does: meanwhile no address changes, no version is
offered for approval, and what answers for each agent is told as unknown. What the version may newly do is then shown and asked
about: `y` approves, anything but `y`, `yes`, `n`, `no` or nothing asks again, and `/approve` shows
it again after a no. A few times a second it compares the project's files with those last deployed,
by their size and time, and deploys them once they stop changing; its apps, its test systems, the
lockfile and what starts with a dot are no part of that. What its own install writes in
`pnpm-workspace.yaml`, as when pnpm takes a package of less than a day, deploys nothing; what a
person writes there does. A version that does not build changes nothing.

Nothing leaves this machine until the developer sets a key. A connector's calls go where `--connect`
says; else, once its key is set, to the host it declares; else to the project's own test system for
it, `systems/<connector>/`; else to the engine's stand-in system. A model provider's go to the test
model until the key of its kind is set. One with no key set gets a test key, which only those ever
receive. `egress` learns its addresses only by starting again, so `dev` restarts it when they change,
and never while a run may be calling something, nor while calls approved in a list are still leaving, which
goes on after a no to another list ended their script. It looks once more with `egress` stopped: a call an
app approved meanwhile keeps the addresses as they were. One approved after that look goes to the new
ones, and so may one an app asked for outside a session, with `toolCalls.request`: no trace shows it. `keys set` marks the key's name first, waits until
`egress` has the real address, and only then enters the key, sealed as every credential is, so no
stand-in ever receives it. A `keys set` that fails after that leaves the calls there.

What is shown, what is typed and what a failed build prints also go to `output/dev.log`, new at each
run, so a coding agent that works beside the run reads it there. No key is ever in it: none is typed
there, and a request that holds one is not kept.

The project's test systems and apps, each folder of `systems/` and `apps/` whose package has a `dev`
script, run beside the engine in process groups of their own, listening on this machine only and with
what they print kept in `output/`. A test system gets `HOST`, `PORT` and the test key, as
`<CONNECTOR>_API_KEY`. An app gets `HOST` and the settings `apps add` writes, `AIKUORA_PLATFORM`,
`AIKUORA_PROJECT`, `AIKUORA_ISSUER`, `AIKUORA_CLIENT_ID`, `AIKUORA_CLIENT_SECRET`,
`AIKUORA_APP_SECRET` and `PORT`. The issuer keeps its apps in memory, so every start tells it them again.

Only a person answers what is asked, a version's changes or a call: a line counts only when standard
input and output are a terminal, it was typed once the question was on screen, and the environment
holds no mark of a coding agent, listed in `src/dev/domain/agents.rs`. The marks are a second sign and
no wall, since an agent can take them away. With `--stdio`, a person answers through the program, which
is what sends the answers, and the marks alone refuse them. With a pipe or a
file there, the question is not asked, what waits goes on waiting, and the output says a person must
answer it by running `aikuora dev` in a terminal, which asks again. No option answers for them.

Calls that wait together, which only a script asks for, are one question: every call in full under its
number, and one answer. A number typed takes that call out, or puts it back; what was taken out stays
so when the list is asked about anew. A list with a part this version does not know, with calls to more
than one host, or with another count than the calls it holds, is not offered at all. A program approves a
list only with the calls it takes out, even none, so one that does not know lists never approves them. A
no ends the script, so the other lists of it are no longer asked about.

Each call says where it goes once approved, from the addresses `egress` runs with; one whose host is
not where they lead, or while that is not known, is not offered until it is. A control character in
what a model, an app or an external system wrote is shown as its code, so it cannot hide or redraw
what is asked.

A line typed goes to the agent, in a session of the terminal's own that the next start goes on with;
`/agent` picks another agent. Once a real model answers for the agent in place of the test model,
the next message, if no turn is open, opens a new session and a line says so: in the old one it
would take the test model's answers for its own. An agent's words are shown without the marks of
Markdown's bold; a call and what comes with it, exactly as they are. A write that waits is shown as
it would leave, with its values, and asked about. `dev` reads the engine's feed of events as its
operator to learn which sessions go on, and each session's content as the developer, so a run an app
started is shown too, marked with its session; its writes are approved in the app, and what was
answered there is shown. A line that starts with `/` and is no command of the terminal's goes to the
agent too, since the test model takes `/<tool> {json}` as a call to make. Messages may come from a
pipe, and the end of the input stops the engine as Ctrl-C does. Each start is a whole one: an engine
a killed run left up is stopped first, since preparing its credential store again takes a running
one's access.

A run tells what happens as typed news, `src/dev/domain/news.rs`, to a front, `src/dev/front.rs`. A
terminal shows the words made from each one; with `--stdio`, a program gets the same one as a message, so
neither can be told what the other is not. What a program is told besides is what a person has elsewhere:
what a version declares, what the apps and test systems print, and the output of a failed build with the
file it names first. What it asks for reaches the functions a typed line reaches, and a key the one
`keys set` calls. Its input is read on a thread of its own, so `stop` and the end of the input end the run
whatever it is doing. Up to 256 requests wait while the run is busy; those with no time left are
answered that the run ended. Interface: `dev`, `dev_for_application`, `reset`, `add_app`, `set_key` and
`Origin`.

**docs** gathers the guide. The command's own pages are compiled into it. Those of `@aikuora/sdk` and
`@aikuora/client` are the Markdown files of `docs/` in each installed package, so a project reads the
pages of the version it has. It looks in `node_modules` from the current folder up to the one that
holds `aikuora/`, then in `aikuora/` and in each app, and the nearest copy's pages are the ones shown;
another version elsewhere in the project is named. What is not installed says what brings it.
`src/guide.rs` tests the pages: every command and option is on one, each one they name exists, and
each message the command's own pages quote is in the code. Interface: `guide`.

**govern** is a governance client the engine's Compose file registers: it signs the developer in for
each batch of reads and again for each act, as the governance API asks, and seals a key for the act's
ticket before sending it. What a version waits for is asked in plain words, one block per call a tool
wants to make, from what the platform answers and never from the bundle, which could say something
else of itself here. A thing that is new since the last approval is marked, and what was approved
until then is shown below it:

```text
  The tool save wants to write to records.example.
    It will send: author (new), text
    The call: POST /records, with author and text in the body (records.create)
    It needs no key here.
    Approved until now: POST /records to records.example, with text in the body
```

Interface: `Governance`, `Credential`, `Waiting`, `Asking` and `Wants`.

**talk** uses the platform API as an app does for the person it signed in: it trades their ID token
for a platform token, again whenever the platform refuses the one it has, opens and continues a
session, reads its events and answers an approval with a node of the tree it was shown in. A tree with
a part it does not know is never offered for approval, and the answer to a list of calls says which are taken
out. Interface: `Talking`, `App`, `Event`, `Kept`, `Tree`, `Effect`, `List`, `Reply` and `shown`.

## Contracts

It consumes the engine's [operation API](../contracts/engine/operation.openapi.json) and
[deploy API](../contracts/engine/deploy.openapi.json) and, for the local run, its
[governance API](../contracts/engine/governance.openapi.json),
[platform API](../contracts/engine/platform.openapi.json),
[feed of events](../contracts/engine/events.openapi.json) and
[Compose file](../contracts/engine/compose.yaml), and writes the
[sealed credential](../contracts/engine/sealed.schema.json) format. Each is a copy of
the engine's own, which `moon run repo:contracts` checks byte for byte against the commit
`tools/engine/engine.sh` pins.

It owns one: [what `aikuora dev --stdio` and the program that runs it say](../contracts/command.schema.json),
JSON-RPC 2.0 messages. `moon run repo:command-schema` writes it from the types in `src/dev/domain/news.rs`
and `src/dev/domain/rpc.rs`, and a test fails when it is not what they say. The major of its `x-version` is
the version `initialize` agrees on; [`breaking`](../docs/checks.md) lets it only grow within one.

## Sensitive zones

- **Credentials:** the operator credential it keeps in the system's keychain, and the OIDC client
  secrets it seals on the builder's machine, which reach no file, log, terminal or request in clear.
- **Identity:** each command that reaches a platform acts there as its operator, with the
  credential kept for that platform alone and sent only to its address; `aikuora deploy` trades it
  for a deploy credential of the project it uploads to.
- **The local run:** `aikuora dev` keeps its own engine's operator credential and the terminal app's
  secrets in `state.json`, and each added app's in `added.json` and its settings file, readable only
  by its user: they open that engine alone, whose ports listen on this machine only. A real key is
  in none of them, only sealed in that engine's credential store, and `--reset` deletes it. Its
  issuer asks for no password, so any program of this machine can act there as the developer, a set
  key's use included, as `keys set` says. `dev` itself performs an approval only after a yes a
  person types at its question in a terminal, for the very changes, call or list of calls shown, or that the program
  started with `--stdio` sends for that question's id, which changes with where the call goes. It
  refuses both under a coding agent's mark. That prevents accidents and is no wall: another program
  of this machine that signs in as the developer can approve too. A folder that is moved leaves its engine, and any key in it, behind: run `aikuora dev
  --reset` before moving it.

- **The privileges of the local engine:** of its containers, only `sandbox`'s gets `SYS_ADMIN` and
  `SYS_CHROOT`, and runs without Docker's AppArmor profile where the system has one, to put each
  project's process behind walls of its own. That process keeps no capability. If the walls cannot
  be raised `sandbox` ends, and `dev` shows what it said.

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
engine at the commit `tools/engine/engine.sh` pins, and `tests/e2e_dev.rs`, which plays a developer
with `aikuora dev` in a pseudo-terminal on the engine's images of that commit, as its header says, and
`tests/e2e_application.rs`, which runs it through `--stdio` as a program does. `tests/program.rs` stops
that mode with no engine, while Docker does not answer or nobody reads it. For the first, the engine
is started in Docker by `tests/stack.rs` under a Compose project of its own, removed when the test ends: `aikuora login --operator` with the
credential the engine printed, `aikuora projects create` trusting the engine's Dex with the
platform's client secret there on standard input, which `conductor` marks stored, `vault` holds
sealed and neither database holds in clear, three deploys of the end-to-end project in
`tests/deployed` (first, unchanged, host changed), `aikuora sessions` of that project, which has
none, and `aikuora trace` of a session it does not have, which the platform refuses, then one
project and its first deploy per example in `examples/`, built with this repository's SDK. It points
`XDG_CONFIG_HOME` at a scratch folder, and its `aikuora login` keeps a credential in the system's
keychain under the engine's address, new each run, which `aikuora logout` removes when the test
ends, even when it fails: the binary that made the entry, which the keychain never asks about.
