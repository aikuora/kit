# Kit

Kit holds everything a builder installs or imports: the `aikuora` CLI, the SDKs, the templates and
examples, and `relay`. It is [Apache-2.0](LICENSE), and reaches Aikuora Engine, the open engine
inside Aikuora, only through its published contracts. Today it holds the devtools, checks, git
hooks and workflows that judge every change. The names and logos stay Aikuora's:
[TRADEMARKS.md](TRADEMARKS.md).

## How to run it

Install proto and the C toolchain with git (on a Mac, `xcode-select --install`). The repository
installs everything else, Rust and Node included. Every command runs from the repository's root
and works as written in a clean clone.

| Task | Command |
|---|---|
| Install every pinned tool, the Node devtools and the git hooks | `proto install && moon run repo:setup` |
| Run every check and test, changed or not | `moon run repo:check` |
| Run the checks a change affects, as the CI does | `moon ci` |
| Run the unit tests and the checks' fixture tests | `moon run repo:test` |
| Format the Rust and TypeScript code | `moon run repo:format` |
| Measure the tests' line coverage | `moon run repo:coverage` |
| Check every web address the documents link to | `moon run repo:links-external` |
| Run the pull-request workflow in containers, as GitHub would for a pull request to `main`; it needs Docker | `act pull_request` |

proto ignores the plugins of `.prototools` in a folder it does not trust, so the first `proto
install` installs only proto's built-in tools; `moon run repo:setup` trusts the repository with
`proto trust` and installs the rest.

## Units

There is no unit yet. `tools/checks` holds the repository's own checks, and
[docs/checks.md](docs/checks.md) says what each one rejects.

## Documentation

| Document | What it answers |
|---|---|
| [docs/checks.md](docs/checks.md) | What does each check reject, when does the CI run it, and how do the hooks run them? |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How do I propose a change? |
| [TRADEMARKS.md](TRADEMARKS.md) | What may I do with Aikuora's names and logos? |
