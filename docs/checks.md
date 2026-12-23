# What does each check reject?

`moon run repo:check` runs every check below; `moon ci` runs those a change affects. Each fails
on what its row says.

| Check | What fails it |
|---|---|
| `format-check` | Rust code rustfmt would change |
| `ts-format-check` | TypeScript code, `.ts` and `.tsx`, Oxfmt would change |
| `ts-lint` | any Oxlint warning: a file over 400 lines, a function over 60 lines, nesting over 4, more than 5 parameters, a complexity over 10, `any`, or a React component that sets markup from a string |
| `clippy` | any Clippy lint of `Cargo.toml` and `clippy.toml`: unsafe code, `unwrap`, a function over 60 lines, nesting over 4, more than 5 parameters, a lint silenced without a reason, a tracing macro outside a `telemetry` crate, a direct TCP connection, printing to the terminal |
| `deny` | a dependency with a license outside the list, from an unknown source, with an advisory, or a banned crate used outside its wrappers: an HTTP client outside `egress`, `link` and `vault-key-provider`, a model library outside `egress`, a TLS listener outside `link`, or OpenTelemetry outside `telemetry` |
| `filesize` | a code file over 400 lines without its tests |
| `reasons` | a suppression of a check without its reason, or a lint silenced where it may not be: a tracing macro outside a `telemetry` crate, a direct TCP connection outside the crates `egress`, `link` and `vault-key-provider`, printing outside `cli` and `checks`, and unsafe code anywhere but `services/sandbox/src/runs/adapters/kept.rs`. Of those crates and that file, this repository has only `checks`. In TypeScript, an `oxlint-disable…` or `eslint-disable…` comment, `@ts-expect-error` or `@ts-ignore` needs ` -- <reason>` after it on the same line, since neither Oxlint nor the compiler asks for one |
| `lint-config` | lint configuration below the root, or a crate that does not inherit the workspace's lints |
| `complexity` | a function with a cyclomatic complexity over 10 (lizard) |
| `duplication` | a duplicated block over 50 tokens (jscpd) |
| `osv` | a known vulnerability in a lockfile |
| `secrets` | a secret anywhere in the history (betterleaks, by its own rules) |
| `links`, `diagrams` | a broken link between files, or a Mermaid diagram that does not compile |
| `workflows` | a workflow file actionlint rejects |
| `test` | a failing unit test, or a fixture test of the checks: each check judges a passing fixture and one fixture per violation it rejects, with this repository's own configuration |

Every check judges the files git tracks or would track, so it skips what `.gitignore` leaves out:
`target/`, `node_modules/` and moon's cache.

`target/tools/bin/checks <check> <root>`, the binary of `tools/checks` that the tasks build, runs
the checks of the repository's own code on any repository root: it prints one `path:line: rule:
message` line per violation and exits 0 when there is none, 1 when there are violations and 2 when
the check cannot run. It also has `layers`, which no task runs: in a module of a unit, `domain`
using another layer or doing I/O, `application` using `adapters`, `ports` using `application` or
`adapters`, or a module using another module's layers instead of its `mod.rs`.

## When it runs

GitHub Actions runs the same moon tasks, at three moments:

| When | Workflow | What runs | What it holds back |
|---|---|---|---|
| Every push to a pull request | `pull-request.yml` | `moon ci` over what the change affects: every check above. Each job runs only the tasks it names and what they need, never a task that depends on them (`--downstream none`) | The pull request: its three jobs must pass before it enters `main` |
| Every pull request, when opened, pushed to or its title edited | `pull-request-title.yml` | `committed` over the subject the squash will write on `main`: the title followed by ` (#N)` | The pull request, like the three jobs above |
| Every push to `main` | `main.yml` | Saves the build cache that pull requests and the nightly run restore | Nothing: the change is already on `main`, and a failure shows on its commit |
| Every night, only if `main` changed since the last successful night, or by hand | `nightly.yml` | Regardless of what changed: `check`, `coverage` and `links-external`, with `CI` unset, since moon skips a task marked `runInCI: false` whenever `CI` is set | Nothing: a failure shows on the run |

The pre-commit hook formats the staged Rust and TypeScript files, runs the checks the staged files
affect and scans them for secrets; the commit-msg hook validates the message with
`committed.toml`.
