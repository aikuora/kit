//! The git history a test gives to its copy of a fixture, which a fixture cannot hold.

use std::path::Path;
use std::process::Command;

use anyhow::{Context, Result, ensure};

pub fn git(root: &Path, args: &[&str]) -> Result<()> {
    git_output(root, args).map(drop)
}

/// git isolated from the developer's own configuration, such as commit signing or hooks, and
/// from any repository that started the tests.
pub fn git_output(root: &Path, args: &[&str]) -> Result<String> {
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
