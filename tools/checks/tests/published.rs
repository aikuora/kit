//! The examples' published ranges: each example has its own version, and its project and apps
//! name ranges of `@aikuora/sdk` and `@aikuora/client` that a published version, asked of a
//! stand-in registry where 0.0.9 and 0.1.0 of the SDK are published and the client never was, or
//! the package's next release satisfies, and that take that release, worked out from a git history each test writes with the
//! repository's own `release-please-config.json`.

mod common;

use std::fs;
use std::path::Path;
use std::process::Command;

use anyhow::{Context, Result, ensure};
use common::{Expected, assert_fails, assert_fails_after, assert_passes, assert_passes_after};

const CHECK: &str = "published";
/// An example written for `^0.2.0`, with the manifest at 0.1.0, and no git history yet.
const NEXT_RELEASE: &str = "next-release";
const EXAMPLE: &str = "examples/notes/aikuora/package.json";
const RELEASED: &str = "sdk-v0.1.0";
const SDK_FILE: &str = "sdks/typescript/sdk/index.ts";
const MANIFEST: &str = ".release-please-manifest.json";
const RELEASING: &str =
    "{\n  \"sdks/typescript/sdk\": \"0.2.0\",\n  \"sdks/typescript/client\": \"0.0.0\"\n}\n";
/// Both packages as a repository holds them before its first release here: the SDK released
/// elsewhere at 0.1.0, the client never, and no tag of either; its example's project is written
/// for the SDK's `^0.2.0` and its app for the client's `^0.1.0`.
const FIRST_RELEASE: &str = "first-release";
const APP: &str = "examples/notes/apps/web/package.json";
const CLIENT_FILE: &str = "sdks/typescript/client/index.ts";
const FIRST_RELEASING: &str =
    "{\n  \"sdks/typescript/sdk\": \"0.2.0\",\n  \"sdks/typescript/client\": \"0.1.0\"\n}\n";

fn fails_in(case: &str, path: &'static str, mentions: &'static str) -> Result<()> {
    assert_fails(
        CHECK,
        case,
        &Expected {
            rule: CHECK,
            path: Some(path),
            line: None,
            mentions: Some(mentions),
        },
    )
}

#[test]
fn passes_when_a_published_version_satisfies_each_range() -> Result<()> {
    assert_passes(CHECK, "pass")
}

#[test]
fn fails_on_an_example_whose_range_no_published_version_satisfies() -> Result<()> {
    fails_in(
        "fail-unpublished-range",
        "examples/planted/aikuora/package.json",
        "^99.0.0",
    )
}

#[test]
fn fails_on_an_example_that_names_the_workspace_instead_of_a_range() -> Result<()> {
    fails_in(
        "fail-workspace-range",
        "examples/linked/aikuora/package.json",
        "workspace:*",
    )
}

#[test]
fn fails_on_an_example_without_its_own_version() -> Result<()> {
    fails_in(
        "fail-no-version",
        "examples/unversioned/aikuora/package.json",
        "no version",
    )
}

#[test]
fn fails_on_an_example_that_names_no_range_of_the_sdk() -> Result<()> {
    fails_in(
        "fail-no-sdk-range",
        "examples/unnamed/aikuora/package.json",
        "@aikuora/sdk",
    )
}

#[test]
fn passes_when_only_the_next_release_satisfies_the_range() -> Result<()> {
    assert_passes_after(CHECK, NEXT_RELEASE, |root| {
        released(root)?;
        commit(root, SDK_FILE, "feat: a feature of the SDK")?;
        commit(root, "README.md", "docs: a page outside the SDK")
    })
}

#[test]
fn fails_when_no_commit_since_the_release_makes_another() -> Result<()> {
    fails_after_commits(
        &[
            ("docs/guide.md", "feat: a feature outside the SDK"),
            ("sdks/typescript/sdk/README.md", "docs: a page of the SDK"),
            (SDK_FILE, "refactor: the same SDK, arranged again"),
            (SDK_FILE, "Not a conventional commit"),
        ],
        "no release of it is coming",
    )
}

#[test]
fn fails_when_the_next_release_misses_the_range() -> Result<()> {
    fails_after_commits(
        &[(SDK_FILE, "fix: a bug of the SDK")],
        "nor does its next release, 0.1.1",
    )
}

#[test]
fn fails_when_the_next_release_leaves_a_published_range_behind() -> Result<()> {
    assert_fails_after(
        CHECK,
        NEXT_RELEASE,
        &Expected {
            rule: CHECK,
            path: Some(EXAMPLE),
            line: None,
            mentions: Some(
                "`^0.1.0` leaves out the next release of @aikuora/sdk, 0.2.0: name a range that takes it too, such as `^0`",
            ),
        },
        |root| {
            rename_range(root, "^0.1.0")?;
            released(root)?;
            commit(root, SDK_FILE, "feat: a feature of the SDK")
        },
    )
}

#[test]
fn passes_before_and_after_a_release_on_a_range_of_every_zero_version() -> Result<()> {
    assert_passes_after(CHECK, NEXT_RELEASE, |root| {
        rename_range(root, "^0")?;
        released(root)
    })?;
    assert_passes_after(CHECK, NEXT_RELEASE, |root| {
        rename_range(root, "^0")?;
        released(root)?;
        commit(root, SDK_FILE, "feat: a feature of the SDK")
    })
}

#[test]
fn passes_on_the_release_pull_request_before_its_tag_exists() -> Result<()> {
    assert_passes_after(CHECK, NEXT_RELEASE, |root| {
        released(root)?;
        fs::write(root.join(MANIFEST), RELEASING)?;
        commit(
            root,
            "sdks/typescript/sdk/CHANGELOG.md",
            "chore: release main",
        )
    })
}

#[test]
fn passes_at_the_tag_of_the_release_being_published() -> Result<()> {
    assert_passes_after(CHECK, NEXT_RELEASE, |root| {
        released(root)?;
        fs::write(root.join(MANIFEST), RELEASING)?;
        commit(
            root,
            "sdks/typescript/sdk/CHANGELOG.md",
            "chore: release main",
        )?;
        git(root, &["tag", "sdk-v0.2.0"])
    })
}

#[test]
fn cannot_run_on_a_shallow_clone() -> Result<()> {
    cannot_run(
        |root| {
            released(root)?;
            commit(root, SDK_FILE, "feat: a feature of the SDK")?;
            // A clone of depth 1 records its cut-off commit there, and git reads it as shallow.
            let head = git_output(root, &["rev-parse", "HEAD"])?;
            fs::write(root.join(".git/shallow"), head)?;
            Ok(())
        },
        "shallow",
    )
}

#[test]
fn cannot_run_when_no_tag_of_a_release_is_reachable() -> Result<()> {
    cannot_run(
        |root| {
            with_release_configuration(root)?;
            git(root, &["init", "--quiet"])?;
            commit(root, "README.md", "docs: a page")?;
            git(root, &["checkout", "--quiet", "-b", "elsewhere"])?;
            commit(root, SDK_FILE, "chore: release main")?;
            git(root, &["tag", "sdk-v0.0.9"])?;
            git(root, &["checkout", "--quiet", "-"])?;
            commit(root, SDK_FILE, "feat: a feature of the SDK")
        },
        "no tag `sdk-v*` is reachable",
    )
}

#[test]
fn passes_before_any_tag_when_every_commit_makes_each_first_release() -> Result<()> {
    // The SDK's 0.1.0 and a breaking change make 0.2.0; the client's first release is 0.1.0.
    assert_passes_after(CHECK, FIRST_RELEASE, unreleased)
}

#[test]
fn passes_on_the_first_release_pull_request_before_any_tag_exists() -> Result<()> {
    assert_passes_after(CHECK, FIRST_RELEASE, |root| {
        unreleased(root)?;
        fs::write(root.join(MANIFEST), FIRST_RELEASING)?;
        commit(
            root,
            "sdks/typescript/client/CHANGELOG.md",
            "chore: release main",
        )
    })
}

#[test]
fn fails_before_any_tag_on_a_range_past_the_sdk_s_next_release() -> Result<()> {
    fails_before_any_tag(
        EXAMPLE,
        [
            "\"@aikuora/sdk\": \"^0.2.0\"",
            "\"@aikuora/sdk\": \"^0.3.0\"",
        ],
        "nor does its next release, 0.2.0",
    )
}

#[test]
fn fails_before_any_tag_on_a_range_past_the_client_s_first_release() -> Result<()> {
    fails_before_any_tag(
        APP,
        [
            "\"@aikuora/client\": \"^0.1.0\"",
            "\"@aikuora/client\": \"^0.2.0\"",
        ],
        "nor does its next release, 0.1.0",
    )
}

#[test]
fn fails_before_any_tag_when_no_commit_makes_the_client_s_first_release() -> Result<()> {
    assert_fails_after(
        CHECK,
        FIRST_RELEASE,
        &Expected {
            rule: CHECK,
            path: Some(APP),
            line: None,
            mentions: Some("and no release of it is coming"),
        },
        |root| {
            with_release_configuration(root)?;
            git(root, &["init", "--quiet"])?;
            commit(root, CLIENT_FILE, "docs: a page of the client")
        },
    )
}

#[test]
fn cannot_run_when_the_tag_of_the_manifest_s_version_is_not_reachable() -> Result<()> {
    cannot_run(
        |root| {
            with_release_configuration(root)?;
            git(root, &["init", "--quiet"])?;
            commit(root, "README.md", "docs: a page")?;
            git(root, &["checkout", "--quiet", "-b", "elsewhere"])?;
            commit(root, SDK_FILE, "chore: release main")?;
            git(root, &["tag", RELEASED])?;
            git(root, &["checkout", "--quiet", "-"])
        },
        "is not reachable from HEAD",
    )
}

#[test]
fn cannot_run_outside_a_git_repository() -> Result<()> {
    cannot_run(with_release_configuration, "not a git repository")
}

/// The fixture before any release, its `manifest` naming the second range of `replaced` instead of
/// the first.
fn fails_before_any_tag(
    manifest: &'static str,
    replaced: [&str; 2],
    mentions: &'static str,
) -> Result<()> {
    let [named, planted] = replaced;
    assert_fails_after(
        CHECK,
        FIRST_RELEASE,
        &Expected {
            rule: CHECK,
            path: Some(manifest),
            line: None,
            mentions: Some(mentions),
        },
        |root| {
            unreleased(root)?;
            let path = root.join(manifest);
            let text = fs::read_to_string(&path)?;
            ensure!(text.contains(named), "{manifest} names no {named}");
            fs::write(&path, text.replace(named, planted))?;
            Ok(())
        },
    )
}

fn fails_after_commits(commits: &[(&str, &str)], mentions: &'static str) -> Result<()> {
    assert_fails_after(
        CHECK,
        NEXT_RELEASE,
        &Expected {
            rule: CHECK,
            path: Some(EXAMPLE),
            line: None,
            mentions: Some(mentions),
        },
        |root| {
            released(root)?;
            for (path, message) in commits {
                commit(root, path, message)?;
            }
            Ok(())
        },
    )
}

/// The fixture's example, written for `range` instead of `^0.2.0`.
fn rename_range(root: &Path, range: &str) -> Result<()> {
    let path = root.join(EXAMPLE);
    let text = fs::read_to_string(&path)?;
    ensure!(text.contains("^0.2.0"), "{EXAMPLE} names no ^0.2.0");
    fs::write(&path, text.replace("^0.2.0", range))?;
    Ok(())
}

/// The check judges nothing: it exits 2 and says why, as with a registry it cannot reach.
fn cannot_run(prepare: impl FnOnce(&Path) -> Result<()>, mentions: &str) -> Result<()> {
    const EXIT_CANNOT_RUN: i32 = 2;
    let run = common::run_after(CHECK, NEXT_RELEASE, prepare)?;
    ensure!(
        run.exit_code == Some(EXIT_CANNOT_RUN) && run.stderr.contains(mentions),
        "`checks {CHECK}` must exit {EXIT_CANNOT_RUN} mentioning {mentions:?}\n{run}"
    );
    Ok(())
}

/// The repository's own release configuration, so the tests prove its rules.
fn with_release_configuration(root: &Path) -> Result<()> {
    const CONFIG: &str = "release-please-config.json";
    fs::copy(common::repository_root().join(CONFIG), root.join(CONFIG))
        .with_context(|| format!("adding the repository's {CONFIG}"))?;
    Ok(())
}

/// The fixture as the SDK's 0.1.0 release left it: one commit, tagged as release-please tags it.
fn released(root: &Path) -> Result<()> {
    with_release_configuration(root)?;
    git(root, &["init", "--quiet"])?;
    git(root, &["add", "--all"])?;
    git(
        root,
        &["commit", "--quiet", "--message", "chore: release main"],
    )?;
    git(root, &["tag", RELEASED])
}

/// The fixture's history before any release: its start, then a breaking change to each package.
fn unreleased(root: &Path) -> Result<()> {
    with_release_configuration(root)?;
    git(root, &["init", "--quiet"])?;
    commit(root, "README.md", "chore: start the repository")?;
    commit(root, SDK_FILE, "feat!: the SDK no longer holds the client")?;
    commit(root, CLIENT_FILE, "feat!: the client, out of the SDK")
}

/// A commit with `message` that changes `path` and whatever the test wrote before it.
fn commit(root: &Path, path: &str, message: &str) -> Result<()> {
    let file = root.join(path);
    if let Some(folder) = file.parent() {
        fs::create_dir_all(folder)?;
    }
    let before = fs::read_to_string(&file).unwrap_or_default();
    fs::write(&file, format!("{before}{message}\n"))?;
    git(root, &["add", "--all"])?;
    git(root, &["commit", "--quiet", "--message", message])
}

fn git(root: &Path, args: &[&str]) -> Result<()> {
    git_output(root, args).map(drop)
}

/// git isolated from the developer's own configuration, such as commit signing or hooks, and
/// from any repository that started the tests.
fn git_output(root: &Path, args: &[&str]) -> Result<String> {
    let output = Command::new("git")
        .args(args)
        .current_dir(root)
        .env("GIT_CONFIG_GLOBAL", "/dev/null")
        .env("GIT_CONFIG_NOSYSTEM", "1")
        .env("GIT_AUTHOR_NAME", "checks")
        .env("GIT_AUTHOR_EMAIL", "checks@example.invalid")
        .env("GIT_COMMITTER_NAME", "checks")
        .env("GIT_COMMITTER_EMAIL", "checks@example.invalid")
        .env_remove("GIT_DIR")
        .env_remove("GIT_WORK_TREE")
        .env_remove("GIT_INDEX_FILE")
        .output()
        .with_context(|| format!("starting git {args:?}"))?;
    ensure!(
        output.status.success(),
        "git {args:?} failed: {}",
        String::from_utf8_lossy(&output.stderr)
    );
    Ok(String::from_utf8_lossy(&output.stdout).into_owned())
}
