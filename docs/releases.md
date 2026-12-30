# How are the packages and the command line released?

Each package this repository publishes to npm is released by release-please and published by the
`release` workflow, which the package's release tag starts on its own: merging the release pull
request is the only step. The command line `aikuora` is released the same way, to this repository's
GitHub Releases ([below](#the-command-line)). The repository holds no npm token: npm trusts one job
of that workflow, in one GitHub environment, and every version it publishes carries npm provenance
that ties it to the run that built it.

| Package | Folder | Release tag | Versions |
|---|---|---|---|
| `@aikuora/sdk` | `sdks/typescript/sdk` | `sdk-v<version>` | Released from 0.1.0 |
| `@aikuora/client` | `sdks/typescript/client` | `client-v<version>` | Released from 0.1.0 |
| `@aikuora/ui` | `packages/ui` | `ui-v<version>` | Released up to 0.3.0 from `aikuora/packages`; its releases here continue from 0.3.0 ([below](#how-aikuoraui-continues-from-030)) |
| `@aikuora/sites` | `packages/sites` | `sites-v<version>` | Not on npm, and not in release-please's configuration before its [first publication](#publishing-a-package-for-the-first-time) |
| `aikuora`, the command line, on GitHub Releases and not on npm | `cli` | `cli-v<version>` | The first is 0.1.0 |

The repository variable `RELEASES` is `on` since 0.1.0 of both SDKs; with any other value nothing is
released, and a change merged meanwhile ships in the next release. [Turning releases
on](#turning-releases-on) says how they started.

## From a merged change to a published version

| Step | Who | What happens |
|---|---|---|
| A pull request touching a package merges into `main` | A maintainer | The `release-please` job of `main.yml`, acting as a GitHub App, opens or updates the one release pull request, `chore: release main`, with each changed package's next version in its `package.json` and its entry in its `CHANGELOG.md`. The App's token makes the pull request's CI run |
| The release pull request merges | A maintainer | release-please, acting as the same App, tags the commit with the release tag of each package that changed, such as `ui-v0.3.1`, and creates its GitHub Release as a draft. Nothing is published yet |
| The `release` workflow runs | The tag push starts it, once for each tag | `suite` runs every check and test whichever package the tag names, the end-to-end test and the React packages' tests in Chromium included, checks that the package's `package.json` holds the tag's version and packs it with `pnpm pack`; only if it passes, `publish`, in the `release` environment, runs `npm publish` on that tarball with npm's trusted publishing and provenance, and publishes the draft Release |

The tags start the workflow because release-please pushes them with the App's token: a tag pushed
with a workflow's own `GITHUB_TOKEN` would start no workflow. Each tag is its own push, so a merge
that tags several packages starts one run for each, and each run releases only the package its tag
names. Runs of the same tag's push never overlap and a run in progress is never cancelled, and npm
refuses a version that is already published, so no version is published twice. `publish` also
checks that the tag's draft Release exists before it publishes anything.

`publish` is the only job that can ask GitHub for the token npm trusts (`id-token: write`), and it
builds nothing: it publishes the tarball `suite` packed. The `release` environment lets only the
packages' release tags use it, so a run started from a branch, even one whose copy of the workflow
was changed, is refused before `publish` starts. A run started by hand, from a branch or a tag, is
only a rehearsal of the suite: only a tag's push names a package, so `publish` is skipped. npm
refuses a version whose provenance names a repository other than its `package.json`'s
`repository`, so each package's names this one, `git+https://github.com/aikuora/kit.git`, with
the package's folder as its `directory`.

If the suite fails, nothing is published and the Release stays a draft. When the cause is in the
repository, the fix ships as the next version. When it is not, such as a download that failed, no
code changes: `gh run rerun <run> --failed`, once, runs the failed jobs again on the same tag and
commit, and publishes that same version if they pass. More than a day later, run them all, without
`--failed`, since what a run built is kept for one day. A test that fails and then passes with
nothing changed is itself what to fix.

## The command line

A `cli-v<version>` tag runs the same `suite`, and beside it `cli-binaries.yml`, which builds what
the Release holds with cargo-dist, through [`tools/release/build.sh`](../tools/release/build.sh).
Only if both pass, `publish-cli`, in the `release` environment, attests the files, attaches them to
the draft Release and publishes it. `cli-binaries.yml` says why cargo-dist's own workflow is not
used.

| File | What it is |
|---|---|
| `aikuora-<target>.tar.gz` | The program with the license, the README and the changelog, for `aarch64-apple-darwin`, `x86_64-apple-darwin`, `aarch64-unknown-linux-musl` and `x86_64-unknown-linux-musl`. Each is built on a machine of its own kind, and the Linux ones are static, so they run on any distribution |
| `aikuora-installer.sh` | The shell installer. It holds the checksum of each archive, downloads the one for the machine and puts `aikuora` in `~/.aikuora/bin`, which it adds to the PATH of new shells |
| `command.schema.json` | The JSON Schema of what `aikuora dev --stdio` and the program that runs it say to each other, `contracts/command.schema.json` of the tagged commit |
| `aikuora-<target>.tar.gz.sha256`, `sha256.sum` | The archives' checksums, one file each and all together |

The version is the crate's, in `cli/Cargo.toml`, which `aikuora --version` prints. The release pull
request writes it there, in `Cargo.lock`, without which nothing would build, and in the lines of
`cli/docs/start.md` and `skills/aikuora/SKILL.md` between `x-release-please-start-version` and
`x-release-please-end`, and the suite fails when it is not the tag's.

The command starts the images of an engine's release, so it is released only while the pinned
`ENGINE_COMMIT` is that release's commit: the suite of a `cli-v*` tag fails otherwise. An update of
the pin to a later commit of the engine's `main` therefore waits for the command's release, or for
the engine's next one.

The programs carry no Apple signature: macOS may stop one downloaded with a browser, and the
installer is the way to install it.

### Installing the newest version

Two scripts in [`tools/release`](../tools/release) find the newest release of the command and run its
installer. They need only `curl`, and no account:

| Script | What it leaves |
|---|---|
| `install.sh` | The command alone. It writes nothing in the folder |
| `agents.sh`, run in a project's folder | The command, and the skill [`aikuora`](../skills/aikuora/SKILL.md) of `main` in that project, for its coding agents |

```sh
curl --proto '=https' --tlsv1.2 -LsSf https://raw.githubusercontent.com/aikuora/kit/main/tools/release/install.sh | sh
curl --proto '=https' --tlsv1.2 -LsSf https://raw.githubusercontent.com/aikuora/kit/main/tools/release/agents.sh | sh
```

- **The newest release** is the published `cli-v<version>` with the highest version, never a draft or
  a prerelease. This repository's own latest release may be another package's.
- **The skill** is one file, `.agents/skills/aikuora/SKILL.md`, where Codex and Cursor read a
  project's skills. `.claude/skills/aikuora`, where Claude Code does, is a link to its folder.
- **Run again,** each updates what it installed. A skill that differs from the new one is replaced only
  if this repository ever held that file, which the script asks GitHub by the file's git hash. One
  that a person changed stays, and the script says so.
- **In the home folder,** `agents.sh` installs the command and adds no skill, since every project
  would get it. It also writes through no link that leads out of the project.
- **Without an account GitHub answers 60 API requests an hour** to one network address. Past that,
  both scripts say so, change nothing and end with an error. If the limit comes only when `agents.sh`
  asks about a skill that differs, the command is installed, the skill stays as it was, and the script
  says so and ends well.

### Installing a version

```sh
curl --proto '=https' --tlsv1.2 -LsSf https://github.com/aikuora/kit/releases/download/cli-v<version>/aikuora-installer.sh | sh
```

An `aikuora` installed another way may come earlier on the PATH and run instead. The installer then
warns `The following commands are shadowed by other commands in your PATH: aikuora`. A new shell
puts `~/.aikuora/bin` first when it starts; `type -a aikuora` there lists every one, the one that
runs first, and any other can be removed the way it was installed.

`AIKUORA_INSTALL_DIR` picks another folder, and `AIKUORA_NO_MODIFY_PATH=1` leaves the shells'
files alone.

### Checking a downloaded file

```sh
gh attestation verify aikuora-installer.sh --repo aikuora/kit \
  --signer-workflow aikuora/kit/.github/workflows/release.yml
```

It passes only for a file that the `release` workflow of this repository attested, and works for
each file of the Release.

### Rehearsing its release

`gh workflow run cli-binaries.yml --ref <branch>` builds the four programs and the installer at
the version the branch holds, installs them on macOS and Linux, on both architectures, beside an
older `aikuora` and through `install.sh` and `agents.sh`, and publishes nothing: no job of it can
write to the repository. Its files stay on the run for a day, as `cli-release`. On one machine,
`build.sh` and [`try.sh`](../tools/release/try.sh) do the same for that machine's program:

```sh
sh tools/release/build.sh binary aarch64-apple-darwin
sh tools/release/build.sh installer
sh tools/release/try.sh target/distrib "$(sh tools/release/build.sh version)"
```

## Versions and the changelog

Only commits that touch a package's folder count for it. Below 1.0, `feat` raises the minor
version; `fix`, `perf` and `revert` raise the patch; a breaking change (`feat!`, or a `BREAKING
CHANGE:` footer) also raises the minor (`bump-minor-pre-major`); `refactor`, `docs`, `test`,
`build`, `ci` and `chore` raise nothing. The changelog lists `feat`, `fix`, `perf` and `revert`
under Features, Bug Fixes, Performance and Reverts, and every breaking change, and a package whose
changelog would list nothing gets no release.

`release-please-config.json` holds these settings and one entry per package, and
`.release-please-manifest.json` the last released version of each. release-please reads a
manifest version that has no tag here as a release made before, and proposes the version after it
from every commit here that touches the package's folder. A package never released therefore
starts at `0.0.0` with `initial-version` set to `0.1.0`, which release-please gives the first
release of a package at 0.0.0: the command line does, as both SDKs did.

The examples name `>=0.2.0 <1.0.0` of both SDKs, so a release never leaves them behind: a fresh copy
always installs, before a release and after it. pnpm waits a day before it picks a new version on its
own, and gives the one before meanwhile. When an example needs what a release brings, raise its range
once that version is on npm, and not before (`published` in [checks.md](checks.md) judges it).

### How `@aikuora/ui` continues from 0.3.0

`@aikuora/ui` was released up to 0.3.0 from `aikuora/packages`, whose tags, `ui-v0.1.0` to
`ui-v0.3.0`, this repository does not hold. Its manifest version, `0.3.0`, has no tag here, so
release-please reads it as the last release and counts every commit here that touches
`packages/ui`. The commit that brought the package here is a `build:`, which raises nothing, and
the one that points its `repository` here is a `fix:`, so its first release here is 0.3.1, or
0.4.0 if a `feat` touching it merges before that release. Its entry has no `initial-version`,
which release-please reads only for a package at 0.0.0, so nothing proposes 0.1.0. Its
`CHANGELOG.md` keeps its entries up to 0.3.0, which link to `aikuora/packages`, and release-please
writes each new one above them.

## What GitHub and npm hold

| Where | Name | What it is |
|---|---|---|
| The repository's Actions variables | `RELEASES` | `on` runs the `release-please` job; unset, or any other value, skips it, and no release pull request, tag or Release appears |
| The repository's Actions variables | `RELEASE_APP_CLIENT_ID` | The client ID of the GitHub App release-please acts as, with Contents, Pull requests and Issues read and write |
| The repository's Actions secrets | `RELEASE_APP_PRIVATE_KEY` | That App's private key, replaced every year |
| The repository's environments | `release` | Deployments allowed only from tags matching `sdk-v*`, `client-v*`, `ui-v*`, `sites-v*` and `cli-v*`; no secrets |
| The repository's rulesets | Release tags | Only that App may create, move or delete a tag matching `sdk-v*`, `client-v*`, `ui-v*`, `sites-v*` or `cli-v*` |
| Each package's settings on npm | Trusted publisher | GitHub Actions, `aikuora/kit`, workflow `release.yml`, environment `release`, allowed to run `npm publish`; renaming the workflow or the environment breaks it, and npm reports that only when a publish fails. A package released from another repository names that one until a maintainer [moves it](#moving-a-packages-trusted-publisher) |

## Checking a published version

```sh
npm view @aikuora/ui versions
npm view @aikuora/ui@0.3.0 dist.attestations
cd "$(mktemp -d)" && npm init -y >/dev/null && npm install @aikuora/ui && npm audit signatures
```

The second command shows the version's provenance attestation, which npmjs.com shows on the
version's page with the repository and the workflow run that built it: `aikuora/packages` for
0.3.0, and this repository for each version released here. The third verifies the signatures and
attestations of everything installed. The same commands check `@aikuora/sdk` and
`@aikuora/client` once npm has a version of each.

## Turning releases on

These steps happen once, in this order, in one sitting, in the repository's settings, on npmjs.com
and from a maintainer's machine. They give the SDKs their first trusted publishers and move
`@aikuora/ui`'s, so the first release pull request carries all three. It must merge within the two
days npm gives a new trusted publisher, as the steps say.

1. **Give release-please its App, and the release tags their settings.** In this repository's
   settings, add the Actions variable `RELEASE_APP_CLIENT_ID` and the Actions secret
   `RELEASE_APP_PRIVATE_KEY` of the GitHub App release-please acts as, and add this repository to
   that App's repositories. Let the `release` environment take deployments from tags matching
   `sdk-v*`, `client-v*`, `ui-v*`, `sites-v*` and `cli-v*`, and add the release tags' ruleset on
   the same five patterns ([What GitHub and npm hold](#what-github-and-npm-hold)).
2. **Open the release pull request.** Set the repository variable `RELEASES` to `on`. The next
   push to `main` runs the `release-please` job, which opens the release pull request: 0.1.0 of
   `@aikuora/sdk` and of `@aikuora/client`, and `@aikuora/ui`'s next version after 0.3.0 ([How
   `@aikuora/ui` continues from 0.3.0](#how-aikuoraui-continues-from-030)). Leave it open until
   all three packages trust this repository.
3. **Create both SDKs on npm and add their trusted publishers,** as steps 1 and 2 of [Publishing a
   package for the first time](#publishing-a-package-for-the-first-time) say, for each of
   `@aikuora/sdk` and `@aikuora/client`.
4. **Move `@aikuora/ui`'s trusted publisher** to this repository, as [Moving a package's trusted
   publisher](#moving-a-packages-trusted-publisher) says.
5. **Release all three.** Merge the release pull request before the earliest date npm shows for
   the trusted publishers of steps 3 and 4: its three tags start `release.yml` once each, as [From
   a merged change to a published version](#from-a-merged-change-to-a-published-version)
   describes.
6. **Check the three published versions** with the commands in
   [Checking a published version](#checking-a-published-version).
7. **Reject the SDKs' throwaway staged versions,** as step 5 of [Publishing a package for the
   first time](#publishing-a-package-for-the-first-time) says.

## Moving a package's trusted publisher

A package that npm trusts from another repository is published from here only once its trusted
publisher names this repository: until then npm refuses this repository's `publish` for it, and
nothing is published. `@aikuora/ui` is one: npm trusts `aikuora/packages`' `release.yml` for it,
from where it was released up to 0.3.0. A trusted publisher's fields cannot be changed, so it is
replaced:

1. **Remove the old one.** On npmjs.com, in `@aikuora/ui`'s Settings, remove the trusted publisher
   that names `aikuora/packages`.
2. **Add this repository's.** In the same Settings, add a Trusted Publisher: GitHub Actions,
   `aikuora` / `kit`, workflow `release.yml` (exactly `.yml`), environment `release`,
   `npm publish` allowed and `npm dist-tag` not allowed.

Its next release from here is then published with provenance naming this repository, as
[Checking a published version](#checking-a-published-version) shows.

## Publishing a package for the first time

A package reaches npm for the first time with two more steps than a release, because npm adds a
trusted publisher only to a package that already exists. Both SDKs take them in [Turning releases
on](#turning-releases-on). `@aikuora/sites` is the one package here not on npm: it takes them when
a site first needs it, with its release-please entry. Replace `@aikuora/<name>` with the package's
name.

1. **Create the package on npm, from a maintainer's machine.** In an empty temporary directory,
   write a throwaway `package.json` for `@aikuora/<name>` at version `0.0.1-placeholder.0` and stage
   it:

   ```sh
   npm stage publish --access public --tag placeholder
   ```

   This needs npm 12 or later, since npm 11 has no `npm stage`, and a valid `npm login` session (an
   expired one fails with E401). Do not approve the staged version. From then on npm lists a public
   `0.0.0-stage` for the package.
2. **Add its trusted publisher.** On npmjs.com, in the package's Settings, add a Trusted Publisher:
   GitHub Actions, `aikuora` / `kit`, workflow `release.yml` (exactly `.yml`; the fields cannot be
   changed later), environment `release`, `npm publish` allowed and `npm dist-tag` not allowed. Its
   status stays "Pending validation" until its first publish, which must happen before the date npm
   shows, about two days later.
3. **Give it a release.** A package not yet in `release-please-config.json` needs its entry there,
   with `initial-version` `0.1.0`, and `0.0.0` in `.release-please-manifest.json`, merged into
   `main` by a pull request of its own; for `@aikuora/sites`:

   ```json
   "packages/sites": {
     "release-type": "node",
     "component": "sites",
     "package-name": "@aikuora/sites",
     "initial-version": "0.1.0"
   }
   ```

   and `"packages/sites": "0.0.0"` in the manifest. Its tag pattern, `sites-v*`, is already in the
   `tags` of `release.yml`, in the `case` of its `tag` step, in the `release` environment and in
   the release tags' ruleset; a package with a new pattern adds it to all four. The release pull
   request then proposes 0.1.0 of it. Merge it before the date npm showed: its tag starts
   `release.yml`, as [From a merged change to a published
   version](#from-a-merged-change-to-a-published-version) describes.
4. **Check the published version** with the commands in
   [Checking a published version](#checking-a-published-version).
5. **Reject the throwaway staged version:** `npm stage list @aikuora/<name>`, then
   `npm stage reject <id>`.
