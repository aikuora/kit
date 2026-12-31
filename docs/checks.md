# What does each check reject?

`moon run repo:check` runs every check below; `moon ci` runs those a change affects. Each fails
on what its row says.

| Check | What fails it |
|---|---|
| `format-check` | Rust code rustfmt would change |
| `ts-format-check` | TypeScript code, `.ts` and `.tsx`, Oxfmt would change |
| `ts-lint` | any Oxlint warning: a file over 400 lines, a function over 60 lines, nesting over 4, more than 5 parameters, a complexity over 10, `any`, or a React component that sets markup from a string |
| `typecheck` | a TypeScript type error in `@aikuora/sdk` or `@aikuora/client`, their tests and `@aikuora/client`'s orval configuration included, in an example's `aikuora/`, one of its apps or its test system, in the end-to-end test's project `cli/tests/deployed`, or in `tools/engine`, `tools/packages`, `tools/guide`, `tools/release`, `tools/application` or `tools/examples`, with `@aikuora/sdk`'s types generated from `contracts/engine/tool.wit` and `project.schema.json`, and `@aikuora/client`'s from `platform.openapi.json`; the examples and their apps are checked against both packages as built from the same commit |
| `sdk-test` | a failing test of `@aikuora/sdk`, with Vitest, on the types `typecheck` generates |
| `client-test` | a failing test of `@aikuora/client`, with Vitest, on the platform API's client `typecheck` generates |
| `notes-web-test` | a failing test of the notes example's web app, its server's against stand-ins of the provider and the platform, and its pages', with Vitest, on the `@aikuora/client` `typecheck` builds |
| `notes-web-build` | a build of the notes web app's pages that fails |
| `notes-system-test` | a failing test of the notes' or the starter's test system, started with Node alone and asked over HTTP, or of the page of the starter's web app, on the `@aikuora/client` `typecheck` builds, with Vitest. The tests are in `tools/examples`, since a builder's copy of a system has no dependency |
| `ui:typecheck`, `sites:typecheck`, `ui-docs:typecheck` | a TypeScript type error in `@aikuora/ui`, in `@aikuora/sites` or in the documentation of `@aikuora/ui`; the last two are checked against the packages they import as built from the same commit |
| `ui:build` | `@aikuora/ui` that does not build |
| `ui:test` | a failing test of `@aikuora/ui`, which draws its components in Chromium and reads what the browser computes |
| `sites:build`, `sites:test` | `@aikuora/sites` that does not build, or a failing test of it, which draws its shell and its documentation layout in Chromium |
| `sites:pack` | what `npm pack --dry-run` lists for `@aikuora/sites` when it holds a file that is not built output, nothing built, or an export that points to a file it would not ship |
| `ui-docs:build` | the documentation of `@aikuora/ui` that does not build into a static site; TypeScript's compiler reads the props of each component from its types here |
| `ui-docs:test` | a failing test of the documentation, which serves the built site under `/ui/` in Chromium: a page that does not load with every asset, a request outside `/ui/`, a header control that does not set the mode of the whole site, an accessibility violation (axe) in any example, in either theme and either mode, one of the five account pages, shown whole, that does not fit a phone or a desktop or has a class of its own, or an app that carries what it does not draw, the library of a QR code or Aikuora's logo, when Vite builds it with `@aikuora/ui` |
| `clippy` | any Clippy lint of `Cargo.toml` and `clippy.toml`, with every feature of every crate: unsafe code, `unwrap`, a function over 60 lines, nesting over 4, more than 5 parameters, a lint silenced without a reason, a tracing macro, a direct TCP connection, printing to the terminal |
| `deny` | a dependency with a license outside the list, from an unknown source, with an advisory, or a banned crate: an HTTP client or a TLS listener outside `link`, or a model library or OpenTelemetry anywhere |
| `filesize` | a code file over 400 lines without its tests |
| `reasons` | a suppression of a check without its reason, or a lint silenced where it may not be: a direct TCP connection outside `link`, printing outside `cli` and `checks`, and a tracing macro or unsafe code anywhere. In TypeScript, an `oxlint-disable…` or `eslint-disable…` comment, `@ts-expect-error`, `@ts-ignore`, `@ts-nocheck`, `oxfmt-ignore` or `prettier-ignore` needs ` -- <reason>` after it on the same line, since neither Oxlint, the compiler nor Oxfmt asks for one. Oxfmt obeys its comment only when the comment holds nothing else, so the reason goes in a second comment: `/* oxfmt-ignore */ // -- <reason>` |
| `lint-config` | lint configuration below the root, or a crate that does not inherit the workspace's lints |
| `complexity` | a function with a cyclomatic complexity over 10 (lizard) |
| `duplication` | a duplicated block over 50 tokens (jscpd) |
| `layers` | in a module of `cli`, `domain` using another layer or doing I/O, `application` using `adapters`, `ports` using `application` or `adapters`, or a module using another module's layers instead of its `mod.rs` |
| `breaking` | what `aikuora dev --stdio` says or is asked, `contracts/command.schema.json`, when it breaks a program written for it as it was where the branch left `main`, with no new major in its `x-version`: a message, a property or a value that is told no more or is no longer always there, a type that changes, or a request that asks for more. What only grows passes. It reads `main` from git |
| `boundaries` | an import in a package's `src/` under `packages/` that breaks a rule of `.dependency-cruiser.mjs`: a cycle, a package importing `@aikuora/sdk` or `@aikuora/client`, by its bare name or resolved to their folders in `sdks/` (`knows-nothing-about-the-engine`), a component reaching into another component's files instead of its `index.ts`, `@aikuora/sites`' shell importing anything but React, `@aikuora/ui` and its own files (TanStack, another framework or the `docs` entry), or shipped code importing a dev dependency |
| `licenses` | a production dependency of a package published to npm, any in `packages/` or `sdks/` not marked private, whose license is outside the list `deny` holds crates to; the two font packages of Aikuora's theme alone may carry the SIL Open Font License, since fonts are files the package ships, not code it links |
| `colors` | a literal color (a hexadecimal, `oklch(` or another color function, a named color, or a palette class such as `bg-white`) in a file of `packages/ui/src/`, `@aikuora/ui`'s sources, outside `src/themes/` and its tests: every color comes from a theme's token |
| `brand` | the word "engine", in any case, in the path or the text of a file of `packages/ui/src/` outside `src/themes/aikuora/` and its tests: only Aikuora's theme may name the engine |
| `drawing` | a control a site draws itself, in `packages/sites/src/` (`@aikuora/sites`) or `packages/ui/docs/src/` (the documentation of `@aikuora/ui`) outside their tests: a `button`, `input`, `select`, `textarea`, `kbd`, `dialog` or `svg` element, except an `svg` with `role="img"` such as a logo, or a class that paints (fill, edge, shadow, radius, ring, type or motion, except the page's own ground, `bg-bg`) or answers a control's state (`hover:`, `focus:`, `disabled:` and the like). What is left is layout; every control comes from `@aikuora/ui` |
| `skill` | in `skills/`: a header the [Agent Skills format](https://agentskills.io/specification) does not allow, a name other than its folder's, a file besides `SKILL.md`, a block of code that is not shell, a line of a project's code, the name of one coding agent, a page that is not one of the guide's six (`start`, `run`, `application`, `project`, `agents` and `app`), or one of the six it never names: the skill only points to the guide, for every agent |
| `published` | an example in `examples/` without a version of its own in its `aikuora/package.json`, or a range of `@aikuora/sdk` or `@aikuora/client` that its `aikuora/` or one of its apps names which the package's next release does not satisfy, or, when none is coming, no published version, as the registry answers through pnpm. Each next release is worked out from git's history and tags as release-please will, with `release-please-config.json`'s rules: from the commits since the package's last tag, or, before its first tag here, from every commit that touches its folder, counted from the version `.release-please-manifest.json` started with; so both, at 0.0.0, start at their `initial-version`, 0.1.0. It reads `^X.Y.Z`, `^X.Y`, `^X` and an exact version; any other form is judged by the registry alone. A range that stays behind the next release would first fail in the release pull request, where `guide` serves only the version being released. A range may still ask for a version not published yet, and a fresh copy cannot install until that version is published. It cannot run on a shallow clone, and asks the registry only for a range no next release satisfies |
| `osv` | a known vulnerability in a lockfile |
| `secrets` | a secret anywhere in the history (betterleaks, by its own rules) |
| `links`, `diagrams` | a broken link between files, or a Mermaid diagram that does not compile. `links-external`, nightly, also follows every web address, except the one `lychee.toml` excludes: the comparison from `ui-v0.3.0`, a tag of the repository `@aikuora/ui` 0.3.0 was released from, which `packages/ui/CHANGELOG.md`'s next entry links to |
| `workflows` | a workflow file actionlint rejects |
| `test` | a failing unit or contract test of `cli`, `link`, `protocol`, `schema` and `keys`, built with every feature so `link`'s TLS tests run, or a fixture test of the checks: each check judges a passing fixture and one fixture per violation it rejects, with this repository's own configuration. A contract test reads a copy in `contracts/engine/`: `cli`'s wire types against the examples of the APIs it calls, and `protocol`'s `Sealed` against the sealed format's schema. `cli`'s also hold the guide's pages against the command: a command or an option on no page, one a page names that does not exist, or a message `start`, `run` or `application` quotes that the command never writes, and `contracts/command.schema.json` against the types it is made from. The end-to-end test runs apart, in `e2e` ([below](#the-end-to-end-test)) |
| `engine-test` | a failing test of `engine.sh contracts` |
| `release-test` | a failing test of `install.sh` or `agents.sh`, in `tools/release`, with Vitest, in a throwaway home and with `stand-in/curl` answering instead of GitHub |
| `packages-test` | a failing test of the Node checks in `tools/packages`, of what follows the guide in `tools/guide`, or of the example in `tools/application`, on a stand-in of the command, with Vitest |
| `guide` | a page of the guide that does not do what it says: each line of `start` typed on a real engine, ten questions over the starter's 500 sales answered exactly by scripts, a table, a sale and a list of writes drawn by the starter's app, then the files of `project`, `agents` and `app`, each up to an approved write, the last in Chromium, with the command and the packages of the same commit (`tools/guide/follow.ts`). It needs Docker, the network and Chromium (`pnpm exec playwright install chromium`). It runs in pull requests and not in `check` |
| `contracts` | a copy in `contracts/engine/` that differs by one byte from the file of the same name in the engine's `contracts/external/` at the commit `tools/engine/engine.sh` pins, or a copy of a file that commit lacks; `compose.yaml` is compared with its `deploy/dev/compose.yaml`, and `images.json`, which the engine's release publishes and `engine.sh released` copies, with nothing; `engine:fetch` first clones that commit into `target/engine`, from the network the first time |

Every check judges the files git tracks or would track, so it skips what `.gitignore` leaves out:
`target/`, where the engine's checkout lives, `node_modules/`, moon's cache, and what the SDKs and
the React packages build or generate. Only `contracts` reads that checkout, to compare the copies
with it.

`target/tools/bin/checks <check> <root>`, the binary of `tools/checks` that the tasks build, runs
the checks of the repository's own code on any repository root: it prints one `path:line: rule:
message` line per violation and exits 0 when there is none, 1 when there are violations and 2 when
the check cannot run. `filesize`, `complexity` and `duplication` judge code without its tests:
`tests/` folders, Rust's `tests.rs` and `#[cfg(test)]` modules, and TypeScript's and JavaScript's
`*.test.*` files.

`node tools/packages/main.ts <check> <root>` runs the Node checks of the packages in `packages/`
(`licenses`, `colors`, `brand`, `drawing`) and of the skill (`skill`) on any repository root, and
`pack` on one package's folder, with the same output and exit codes. `colors`, `brand` and `drawing` leave tests out:
`*.test.*` files and `tests/` folders. `pack` judges what `npm pack --dry-run` lists for the
package: a file that is not built output, nothing built, or an export that points to a file it
would not ship. `sites:pack` runs it on `packages/sites`.

dependency-cruiser parses TypeScript with its own TypeScript 6 (`packageExtensions` in
`pnpm-workspace.yaml`), since TypeScript 7.0's API lacks what it needs; the type check runs on
TypeScript 7.0.

## When it runs

GitHub Actions runs the same moon tasks, and two workflows of their own scripts, at these moments:

| When | Workflow | What runs | What it holds back |
|---|---|---|---|
| Every push to a pull request | `pull-request.yml` | `moon ci` over what the change affects: every check above. The `checks`, `documents` and `workflows` jobs run only the tasks they name and what they need, never a task that depends on them (`--downstream none`), so the end-to-end test never runs there. When the change affects `guide`, a page, an SDK or the command, the `checks` job also installs Chromium and follows the pages on the engine's published images. The `packages` job runs `boundaries`, `licenses`, `colors`, `brand`, `drawing`, `skill`, `packages-test` and every task of `ui`, `sites` and `ui-docs`, and also the tasks that depend on them, however far, each as changed as the task it depends on (`--downstream deep --include-relations`), so a change to `ui` runs the tests of `sites` and of the documentation; it installs Chromium, with the runner's libraries, only when moon answers, by the same rules, that the change affects `ui:test`, `sites:test` or `ui-docs:test` | The pull request: its four jobs must pass before it enters `main` |
| Every pull request, when opened, pushed to or its title edited | `pull-request-title.yml` | `committed` over the subject the squash will write on `main`: the title followed by ` (#N)` | The pull request, like the four jobs above |
| Every push to `main` | `main.yml` | Saves the build cache that pull requests and the nightly run restore, runs the end-to-end test (`e2e`) only when the push changes one of its inputs in `moon.yml`, what it builds and deploys and the tools `.prototools` pins (`moon ci` comparing the pushed commit with the one `main` held before it), and, only once the repository variable `RELEASES` is `on`, lets release-please update its release pull request and, once that pull request merges, tag each package and draft its Release ([releases.md](releases.md)) | Nothing: the change is already on `main`, and a failure shows on its commit |
| Every night, only if `main` changed since the last successful night, or by hand | `nightly.yml` | Regardless of what changed, once Chromium, which the React packages' tests draw in, is installed with the runner's libraries: `check`, `coverage`, `packages-coverage` and `links-external`, then `e2e`, with `CI` unset, since moon skips a task marked `runInCI: false` whenever `CI` is set | Nothing: a failure shows on the run |
| Every push to `main` that changes the command line, what its local run starts or the examples, or by hand | `no-network.yml` | `cli/tests/e2e_dev.rs` twice, on the engine's images built from its pinned commit: with the network, then with every destination dropped but the machine's own and Docker's networks ([below](#with-no-network)) | Nothing: the change is already on `main`, and a failure shows on its commit |
| By hand, to rehearse a release of the command line, and in each one | `cli-binaries.yml` | Builds `aikuora` for macOS and Linux, arm64 and x86-64, its installer and checksums, and installs it on each ([releases.md](releases.md#the-command-line)) | The publication, in a release; by hand, nothing |
| A release, started by each release tag release-please pushes: `sdk-v*`, `client-v*`, `ui-v*`, `sites-v*` or `cli-v*` | `release.yml` | `check` and `e2e`, with `CI` unset so moon runs `check`, whichever package the tag names: every check and test, the end-to-end test and the React packages' tests in Chromium included; then the tagged package is packed and published, or, for `cli-v*`, what `cli-binaries.yml` built is ([releases.md](releases.md)) | The publication: a failure publishes nothing, and a rehearsal started by hand publishes nothing either |

The pre-commit hook formats the staged Rust and TypeScript files, runs the checks the staged files
affect, and scans them for secrets; the commit-msg hook validates the message with
`committed.toml`. Of the React packages' tasks the hook runs only `ui:typecheck`: their builds, the
type checks of `sites` and `ui-docs`, which wait for a build, and their tests, which draw in
Chromium, are left to `check` and the pull request, like the notes web app's tests and build,
`published` and `drawing`.

## The end-to-end test

`moon run repo:e2e` runs three tests, one after the other. `cli/tests/e2e_application.rs` plays a program
that runs the notes template through `aikuora dev --stdio`. `cli/tests/e2e_dev.rs` plays a developer with
`aikuora dev`: the starter and the notes template, and how long a developer waits for a project (`cli/tests/times.rs`), with the published `@aikuora/sdk`, on the engine's images that `engine:images`
builds from the pinned commit. `cli/tests/e2e_deploy.rs` runs against the engine at the commit
`tools/engine/engine.sh` pins, which `engine:fetch` checks out first, in Docker under a Compose
project of its own, `kit-e2e-<pid>`, removed when the test ends: `aikuora` signs in as the engine's
operator, creates a project that trusts the engine's Dex, deploys the end-to-end project three times
and then every example, built with both packages of the same commit, which `typecheck` builds
first. [`cli`'s README](../cli/README.md#tests) says what it checks. It needs Docker, and its
`aikuora login` uses the system's keychain.

## With no network

`aikuora dev` needs no network once its images and npm packages are downloaded, and starts within 2
minutes. [`tools/no-network.sh`](../tools/no-network.sh) proves it in `no-network.yml`: it runs the
end-to-end test once with the network, which downloads them, and the test removes the engine it
started; then it drops every other destination in the machine's firewall, for the containers too,
checks that the npm registry no longer answers, and runs the test again. The test fails a start
that takes over 2 minutes to reach its first question. Both times are in the run's summary. It
refuses to run anywhere but GitHub's Linux runners, since it changes the firewall.
