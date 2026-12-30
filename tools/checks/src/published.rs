//! Every example has a version of its own, and its project and each of its apps name a range of
//! each package it uses, `@aikuora/sdk` or `@aikuora/client`, that the package's next release
//! satisfies, or a published version when none is coming, so a builder's copy installs once that
//! release is published, and with it. A range the next release leaves behind would give a builder
//! old packages beside the new pages, and would first fail in the release pull request.
//! The registry answers through pnpm, so the check may need the network; git answers for the next
//! release.

mod next_release;
mod release;
mod version;

use std::fs;
use std::path::{Path, PathBuf};

use serde_json::Value;

use crate::error::CheckError;
use crate::tools;
use crate::violation::Violation;
use version::Version;

pub const RULE: &str = "published";

const EXAMPLES: &str = "examples";
/// An example's project is `examples/<name>/aikuora/`, the folder a builder gets from it.
const PROJECT: &str = "aikuora";
/// An example's apps are `examples/<name>/apps/<app>/`, each with its own `package.json`.
const APPS: &str = "apps";
const MANIFEST: &str = "package.json";
/// The package a project is written with, which every example's project names.
const SDK: &str = "@aikuora/sdk";
/// The packages an example's project or app may name, each released on its own.
const PACKAGES: [&str; 2] = [SDK, "@aikuora/client"];
const PNPM: &str = "pnpm";

/// pnpm's error codes when no published version satisfies a range: none matches it, the package
/// was never published, or the range names no registry version (such as `workspace:*`).
const UNSATISFIED: [&str; 3] = [
    "ERR_PNPM_PACKAGE_NOT_FOUND",
    "ERR_PNPM_FETCH_404",
    "ERR_PNPM_INVALID_PACKAGE_NAME",
];

/// A `package.json` of an example: its project's, which carries the example's own version, or one
/// of its apps'.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Part {
    Project,
    App,
}

/// Each package with its next release, `None` when none is coming.
type NextReleases = [(&'static str, Option<Version>)];

pub fn run(root: &Path) -> Result<Vec<Violation>, CheckError> {
    let releases = PACKAGES
        .iter()
        .map(|package| Ok((*package, next_release::next_release(root, package)?)))
        .collect::<Result<Vec<_>, CheckError>>()?;
    let mut violations = Vec::new();
    for (manifest, part) in manifests(root)? {
        violations.extend(judge(root, &manifest, part, &releases)?);
    }
    Ok(violations)
}

/// Every `examples/<name>/aikuora/package.json` and `examples/<name>/apps/<app>/package.json`, by path.
fn manifests(root: &Path) -> Result<Vec<(PathBuf, Part)>, CheckError> {
    let examples = root.join(EXAMPLES);
    if !examples.is_dir() {
        return Ok(Vec::new());
    }
    let mut found = Vec::new();
    for example in entries(&examples)? {
        found.push((example.join(PROJECT).join(MANIFEST), Part::Project));
        let apps = example.join(APPS);
        if apps.is_dir() {
            let apps = entries(&apps)?;
            found.extend(apps.iter().map(|app| (app.join(MANIFEST), Part::App)));
        }
    }
    found.retain(|(manifest, _)| manifest.is_file());
    found.sort_by(|(left, _), (right, _)| left.cmp(right));
    Ok(found)
}

fn entries(folder: &Path) -> Result<Vec<PathBuf>, CheckError> {
    fs::read_dir(folder)
        .and_then(|entries| {
            entries
                .map(|entry| entry.map(|entry| entry.path()))
                .collect()
        })
        .map_err(|error| CheckError::file(folder, error))
}

fn judge(
    root: &Path,
    manifest: &Path,
    part: Part,
    releases: &NextReleases,
) -> Result<Vec<Violation>, CheckError> {
    let package = read(manifest)?;
    let path = manifest
        .strip_prefix(root)
        .unwrap_or(manifest)
        .display()
        .to_string();
    let mut violations = Vec::new();
    if part == Part::Project && !package["version"].as_str().is_some_and(is_version) {
        violations.push(Violation::new(
            &path,
            0,
            RULE,
            "has no version of its own: `version` must be MAJOR.MINOR.PATCH",
        ));
    }
    for &(name, next) in releases {
        let range = package["dependencies"][name].as_str();
        violations.extend(judge_range(&path, part, name, range, next)?);
    }
    Ok(violations)
}

/// A project must name a range of the SDK, and every range named must install.
fn judge_range(
    path: &str,
    part: Part,
    name: &str,
    range: Option<&str>,
    next: Option<Version>,
) -> Result<Option<Violation>, CheckError> {
    let message = match range {
        None if part == Part::Project && name == SDK => {
            format!("names no range of {SDK} in `dependencies`")
        }
        Some(range) => match unmet(name, range, next)? {
            Some(message) => message,
            None => return Ok(None),
        },
        None => return Ok(None),
    };
    Ok(Some(Violation::new(path, 0, RULE, message)))
}

fn read(manifest: &Path) -> Result<Value, CheckError> {
    let text = fs::read_to_string(manifest).map_err(|error| CheckError::file(manifest, error))?;
    serde_json::from_str(&text).map_err(|error| CheckError::InvalidConfig {
        path: manifest.display().to_string(),
        detail: error.to_string(),
    })
}

/// `MAJOR.MINOR.PATCH`, with any pre-release or build after it, as npm requires a version.
fn is_version(text: &str) -> bool {
    let core = text.split(['-', '+']).next().unwrap_or_default();
    Version::parse(core).is_some()
}

/// Why `range` will not do, if it will not. The package's next release is judged first, with no
/// network; a range in a form this check does not read is left to the registry, which also says
/// whether one the next release misses installs today.
fn unmet(package: &str, range: &str, next: Option<Version>) -> Result<Option<String>, CheckError> {
    let coming = next.and_then(|next| version::satisfies(range, next).map(|met| (next, met)));
    if matches!(coming, Some((_, true))) {
        return Ok(None);
    }
    let published = is_published(package, range)?;
    Ok(match (published, coming, next) {
        (true, None | Some((_, true)), _) => None,
        (true, Some((next, false)), _) => Some(format!(
            "`{range}` leaves out the next release of {package}, {next}: name a range that takes it too, such as `{}`",
            next.whole_major()
        )),
        (false, _, Some(next)) => Some(format!(
            "no published version of {package} satisfies `{range}`, nor does its next release, {next}"
        )),
        (false, _, None) => Some(format!(
            "no published version of {package} satisfies `{range}`, and no release of it is coming"
        )),
    })
}

fn is_published(package: &str, range: &str) -> Result<bool, CheckError> {
    let spec = format!("{package}@{range}");
    let output = tools::run_on_path(PNPM, ["view", spec.as_str(), "version", "--json"])?;
    satisfied(
        output.status.success(),
        &String::from_utf8_lossy(&output.stdout),
    )
    .ok_or_else(|| CheckError::Tool {
        tool: PNPM.to_owned(),
        detail: tools::failure_detail(&output),
    })
}

/// pnpm's answer to `view <package>@<range> version --json`: the version, or a list of them, that
/// satisfy the range; or an error whose code says none does. Any other answer, such as a registry
/// that cannot be reached, judges nothing.
fn satisfied(success: bool, answer: &str) -> Option<bool> {
    match serde_json::from_str::<Value>(answer).ok()? {
        Value::String(version) if success => Some(!version.is_empty()),
        Value::Array(versions) if success => Some(!versions.is_empty()),
        error @ Value::Object(_) if !success => {
            let code = error["error"]["code"].as_str()?;
            UNSATISFIED.contains(&code).then_some(false)
        }
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::{is_version, satisfied};

    #[test]
    fn a_published_version_satisfies_the_range() {
        assert_eq!(satisfied(true, "\"0.1.0\"\n"), Some(true));
    }

    #[test]
    fn several_published_versions_satisfy_the_range() {
        assert_eq!(satisfied(true, "[\"0.1.0\", \"0.1.1\"]"), Some(true));
    }

    #[test]
    fn an_empty_list_satisfies_nothing() {
        assert_eq!(satisfied(true, "[]"), Some(false));
    }

    #[test]
    fn no_matching_version_is_unsatisfied() {
        let answer = r#"{"error":{"code":"ERR_PNPM_PACKAGE_NOT_FOUND","message":"No matching version found for @aikuora/sdk@^9.0.0"}}"#;
        assert_eq!(satisfied(false, answer), Some(false));
    }

    #[test]
    fn a_range_that_is_no_registry_version_is_unsatisfied() {
        let answer = r#"{"error":{"code":"ERR_PNPM_INVALID_PACKAGE_NAME","message":"This command only supports registry packages."}}"#;
        assert_eq!(satisfied(false, answer), Some(false));
    }

    #[test]
    fn an_unreachable_registry_judges_nothing() {
        let answer = r#"{"error":{"code":"ERR_PNPM_RESOLVING_NPM_RESOLVER_NETWORK_ERROR","message":"Connection refused"}}"#;
        assert_eq!(satisfied(false, answer), None);
    }

    #[test]
    fn an_answer_that_is_not_json_judges_nothing() {
        assert_eq!(satisfied(false, "error: unexpected argument"), None);
        assert_eq!(satisfied(true, ""), None);
    }

    #[test]
    fn a_version_has_three_numbers() {
        assert!(is_version("0.1.0"));
        assert!(is_version("1.2.3-rc.1+build.5"));
        assert!(!is_version(""));
        assert!(!is_version("1.2"));
        assert!(!is_version("1.x.0"));
        assert!(!is_version("v1.2.3"));
    }
}
