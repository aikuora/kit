# Kit

Kit holds everything a builder installs or imports: the `aikuora` CLI, the SDKs, the templates and
examples, and `relay`. It is [Apache-2.0](LICENSE), and reaches Aikuora Engine, the open engine
inside Aikuora, only through its published contracts. Today it holds the CLI, the SDKs
`@aikuora/sdk` and `@aikuora/client`, and the examples, which are also the templates; `relay` is
not here yet. The names and logos stay Aikuora's: [TRADEMARKS.md](TRADEMARKS.md).

## How to run it

Install proto, the C toolchain with git (on a Mac, `xcode-select --install`) and Docker, with a
running engine and the Compose plugin, from any provider. The repository installs everything else,
Rust and Node included. Every command runs from the repository's root and works as written in a
clean clone.

| Task | Command |
|---|---|
| Install every pinned tool, the Node devtools and the git hooks | `proto install && moon run repo:setup` |
| Run every check and test, changed or not | `moon run repo:check` |
| Run the checks a change affects, as the CI does | `moon ci` |
| Build the command line, as `target/debug/aikuora` | `cargo build -p cli` |
| Run the unit and contract tests and the checks' fixture tests | `moon run repo:test` |
| Run the end-to-end test of deploys, the examples included, against the engine in Docker, signing in with the system's keychain | `moon run repo:e2e` |
| Build both SDKs and type-check every TypeScript project | `moon run repo:typecheck` |
| Run the tests of `@aikuora/sdk` and of `@aikuora/client` | `moon run repo:sdk-test repo:client-test` |
| Run the notes example's web app's tests, and build its pages | `moon run repo:notes-web-test repo:notes-web-build` |
| Run the tests of the engine's script | `moon run repo:engine-test` |
| Run the tests of the Node checks in `tools/packages` | `moon run repo:packages-test` |
| Check that the copies in `contracts/engine` equal the engine's contracts | `moon run repo:contracts` |
| Start the engine on this machine, and print how to sign in to it | `moon run engine:up` |
| Print the host ports of the engine's services | `moon run engine:ports` |
| Stop and remove the engine, volumes included | `moon run engine:down` |
| Format the Rust and TypeScript code | `moon run repo:format` |
| Measure the line coverage of the Rust tests, and of the Node checks' tests | `moon run repo:coverage repo:packages-coverage` |
| Check every web address the documents link to | `moon run repo:links-external` |
| Run the pull-request workflow in containers, as GitHub would for a pull request to `main` | `act pull_request` |

proto ignores the plugins of `.prototools` in a folder it does not trust, so the first `proto
install` installs only proto's built-in tools; `moon run repo:setup` trusts the repository with
`proto trust` and installs the rest.

The engine is Aikuora Engine at the commit that `ENGINE_COMMIT` in
[tools/engine/engine.sh](tools/engine/engine.sh) pins. `moon run engine:up` and
`moon run repo:contracts` first clone that commit of `https://github.com/aikuora/engine` into
`target/engine`, or reuse the clone already at it. The engine starts through that checkout's
`deploy/local/run.sh`, as the Compose project `kit-<cksum of the worktree's path>`, so two
worktrees never share one.

## Units

| Unit | Folder | What it does |
|---|---|---|
| [cli](cli/README.md) | `cli` | `aikuora`, the command line a builder starts a project from a template, signs in, creates projects, deploys them and reads their agent sessions' traces with |
| [sdk](sdks/typescript/sdk/README.md) | `sdks/typescript/sdk` | `@aikuora/sdk`: a project's connectors, tools, model providers, models and agents in TypeScript, and the build that bundles them |
| [client](sdks/typescript/client/README.md) | `sdks/typescript/client` | `@aikuora/client`, which trades an app's end user's ID token for a platform token and talks to a project's agents as that person; `@aikuora/client/react` draws, with the app's own components, what the platform shows a person to answer |
| [examples](examples/README.md) | `examples` | The projects a builder starts from, which `aikuora init` copies as templates: `starter`, a tool that reads an external system with a credential it never sees, and `notes`, an agent whose writes wait for a person's approval, with a web app on `@aikuora/client` |
| [link](crates/link/README.md), a module of `cli` | `crates/link` | Not a unit: a crate of its own that only `cli` uses, for HTTP to the one base URL its caller gives, and nowhere else |
| [protocol](crates/protocol/README.md), a module of `cli` | `crates/protocol` | Not a unit: a crate of its own that only `cli` uses, for the engine's sealed credential format, which `cli` writes |

Besides its configuration, the repository holds:

| Folder | What it holds |
|---|---|
| `tools/checks` | The repository's own checks; [docs/checks.md](docs/checks.md) says what each one rejects |
| `tools/packages` | The checks of the packages in `packages/`, run by Node: `licenses`, `colors`, `brand`, `drawing` and `pack` ([docs/checks.md](docs/checks.md)) |
| `tools/schema` | What the contract tests share: checking a value against a schema of `contracts/engine` |
| `tools/keys` | The engine's maker of an installation's authority and certificates, which `link`'s TLS tests make throwaway ones with ([README](tools/keys/README.md)) |
| `tools/engine` | `engine.sh`, which clones the engine at its pinned commit, runs its local run and compares the contract copies with it |
| `contracts/engine` | Byte-for-byte copies of the engine's platform, deploy and operation APIs, its project format, its sealed credential format and its tool interface, at the pinned commit |

## Documentation

| Document | What it answers |
|---|---|
| [docs/checks.md](docs/checks.md) | What does each check reject, when does the CI run it, and how do the hooks run them? |
| [docs/releases.md](docs/releases.md) | How are `@aikuora/sdk` and `@aikuora/client` released? |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How do I propose a change? |
| [TRADEMARKS.md](TRADEMARKS.md) | What may I do with Aikuora's names and logos? |
