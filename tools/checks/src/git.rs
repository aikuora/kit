//! What git answers about the judged repository.

use std::path::Path;
use std::process::Output;

use crate::error::CheckError;
use crate::tools;

pub const GIT: &str = "git";

pub fn git(root: &Path, args: &[&str]) -> Result<Output, CheckError> {
    let output = tools::run(Path::new(GIT), args, root)?;
    if output.status.success() {
        Ok(output)
    } else {
        Err(git_failure(&output))
    }
}

/// What a git command that succeeded printed, without its surrounding whitespace.
pub fn git_line(root: &Path, args: &[&str]) -> Result<String, CheckError> {
    let output = git(root, args)?;
    Ok(String::from_utf8_lossy(&output.stdout).trim().to_owned())
}

pub fn git_failure(output: &Output) -> CheckError {
    CheckError::Tool {
        tool: GIT.to_owned(),
        detail: tools::failure_detail(output),
    }
}
