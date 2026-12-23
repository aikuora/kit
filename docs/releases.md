# How are `@aikuora/sdk` and `@aikuora/client` released?

`@aikuora/sdk` (`sdks/typescript/sdk`) and `@aikuora/client` (`sdks/typescript/client`) are released
by release-please and published to npm by the `release` workflow, which each package's release tag
starts on its own: merging the release pull request is the only step. The repository holds no npm
token: npm trusts one job of that workflow, in one GitHub environment, and every version it
publishes carries npm provenance that ties it to the run that built it.

Releases stay off until the repository variable `RELEASES` is `on`, and nothing here is published
before then: neither package exists on npm yet, and npm adds a trusted publisher only to a package
that exists. [Turning releases on](#turning-releases-on) says how they start.

## From a merged change to a published version

| Step | Who | What happens |
|---|---|---|
| A pull request touching a package merges into `main` | A maintainer | The `release-please` job of `main.yml`, acting as a GitHub App, opens or updates the one release pull request, `chore: release main`, with each changed package's next version in its `package.json` and its entry in its `CHANGELOG.md`. The App's token makes the pull request's CI run |
| The release pull request merges | A maintainer | release-please, acting as the same App, tags the commit `sdk-v<version>` or `client-v<version>` for each package that changed and creates its GitHub Release as a draft. Nothing is published yet |
| The `release` workflow runs | The tag push starts it, once for each tag | `suite` runs every check and test, the end-to-end test included, checks that the package's `package.json` holds the tag's version and packs it with `pnpm pack`; only if it passes, `publish`, in the `release` environment, runs `npm publish` on that tarball with npm's trusted publishing and provenance, and publishes the draft Release |

The tags start the workflow because release-please pushes them with the App's token: a tag pushed
with a workflow's own `GITHUB_TOKEN` would start no workflow. Each tag is its own push, so a merge
that tags both packages starts one run for each, and each run releases only the package its tag
names. Runs of the same tag's push never overlap and a run in progress is never cancelled, and npm
refuses a version that is already published, so no version is published twice. `publish` also
checks that the tag's draft Release exists before it publishes anything.

`publish` is the only job that can ask GitHub for the token npm trusts (`id-token: write`), and it
builds nothing: it publishes the tarball `suite` packed. The `release` environment lets only the
packages' release tags use it, so a run started from a branch, even one whose copy of the workflow
was changed, is refused before `publish` starts. A run started by hand, from a branch or a tag, is
only a rehearsal of the suite: only a tag's push names a package, so `publish` is skipped.

If the suite fails, nothing is published and the Release stays a draft; the fix ships as the next
version.

## Versions and the changelog

Only commits that touch a package's folder count for it. Below 1.0, `feat` raises the minor
version; `fix`, `perf` and `revert` raise the patch; a breaking change (`feat!`, or a `BREAKING
CHANGE:` footer) also raises the minor (`bump-minor-pre-major`); `refactor`, `docs`, `test`,
`build`, `ci` and `chore` raise nothing. The changelog lists them under Features, Bug Fixes,
Performance and Reverts.

`release-please-config.json` holds these settings, and `.release-please-manifest.json` the last
released version of each package. Both packages start at `0.0.0` with `initial-version` set to
`0.1.0`: release-please would read any other version that has no tag as an earlier release, and
propose the version after it. The first release proposes 0.1.0 of each.

The examples name those versions: both name `@aikuora/sdk` `^0.1.0`, and the notes example's web
app `@aikuora/client` `^0.1.0`. A fresh copy of either installs once they are published
(`published` in [checks.md](checks.md) says how the next release is worked out).

## What GitHub and npm hold

| Where | Name | What it is |
|---|---|---|
| The repository's Actions variables | `RELEASES` | `on` runs the `release-please` job; unset, or any other value, skips it, and no release pull request, tag or Release appears |
| The repository's Actions variables | `RELEASE_APP_CLIENT_ID` | The client ID of the GitHub App release-please acts as, with Contents, Pull requests and Issues read and write |
| The repository's Actions secrets | `RELEASE_APP_PRIVATE_KEY` | That App's private key, replaced every year |
| The repository's environments | `release` | Deployments allowed only from tags matching `sdk-v*` and `client-v*`; no secrets |
| The repository's rulesets | Release tags | Only that App may create, move or delete a tag matching `sdk-v*` or `client-v*` |
| Each package's settings on npm | Trusted publisher | GitHub Actions, `aikuora/kit`, workflow `release.yml`, environment `release`, allowed to run `npm publish`; renaming the workflow or the environment breaks it, and npm reports that only when a publish fails |

## Checking a published version

```sh
npm view @aikuora/client versions
npm view @aikuora/client@0.1.0 dist.attestations
cd "$(mktemp -d)" && npm init -y >/dev/null && npm install @aikuora/client && npm audit signatures
```

The second command shows the version's provenance attestation, and the third verifies the
signatures and attestations of everything installed. The same commands check `@aikuora/sdk`.

## Turning releases on

These steps happen once, in this order, in the repository's settings, on npmjs.com and from a
maintainer's machine. The release pull request must merge within the two days npm gives a new
trusted publisher, as the steps say.

1. **Give release-please its App.** In this repository's settings, add the Actions variable
   `RELEASE_APP_CLIENT_ID` and the Actions secret `RELEASE_APP_PRIVATE_KEY` of the GitHub App
   release-please acts as, add this repository to that App's repositories, and add the release
   tags' ruleset ([What GitHub and npm hold](#what-github-and-npm-hold)).
2. **Open the release pull request.** Set the repository variable `RELEASES` to `on`. The next
   push to `main` runs the `release-please` job, which opens the release pull request: 0.1.0 of
   `@aikuora/sdk` and of `@aikuora/client`. Leave it open until both packages trust this
   repository.
3. **Create both packages on npm, from a maintainer's machine,** since npm adds a trusted
   publisher only to a package that already exists. For each of `@aikuora/sdk` and
   `@aikuora/client`, in an empty temporary directory, write a throwaway `package.json` for the
   package at version `0.0.1-placeholder.0` and stage it:

   ```sh
   npm stage publish --access public --tag placeholder
   ```

   This needs npm 12 or later, since npm 11 has no `npm stage`, and a valid `npm login` session (an
   expired one fails with E401). Do not approve the staged version. From then on npm lists a public
   `0.0.0-stage` for the package.
4. **Add each package's trusted publisher.** On npmjs.com, in each package's Settings, add a
   Trusted Publisher: GitHub Actions, `aikuora` / `kit`, workflow `release.yml` (exactly `.yml`;
   the fields cannot be changed later), environment `release`, `npm publish` allowed and
   `npm dist-tag` not allowed. Its status stays "Pending validation" until its first publish,
   which must happen before the date npm shows, about two days later.
5. **Release both.** Merge the release pull request before the date npm showed: its two tags start
   `release.yml` once each, as [From a merged change to a published
   version](#from-a-merged-change-to-a-published-version) describes.
6. **Check both published versions** with the commands in
   [Checking a published version](#checking-a-published-version).
7. **Reject the throwaway staged versions:** for each package, `npm stage list @aikuora/<name>`,
   then `npm stage reject <id>`.

A package added later follows steps 3 to 6 and 7, once it is in `release-please-config.json` and
its tag pattern is in the `tags` of `release.yml`, in the `case` of its `tag` step and in the
`release` environment's tag policy.
