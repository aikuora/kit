//! The project's files as they are now: everything in its folder but what its tools write, which is
//! in `node_modules`, in the lockfile and in names that start with a dot, and but its apps and test
//! systems, which are no part of a version.

use std::fs::{DirEntry, Metadata};
use std::path::Path;
use std::time::UNIX_EPOCH;

use super::super::domain::Files;

const WRITTEN: [&str; 2] = ["node_modules", "pnpm-lock.yaml"];
/// The project's folders that are no part of a version.
const BESIDE: [&str; 2] = ["apps", "systems"];

/// The files below `project`. One that disappears while it is read is left out, as it is by the next
/// look.
pub fn files(project: &Path) -> Files {
    let mut found = Files::new();
    let mut folders = vec![project.to_owned()];
    while let Some(folder) = folders.pop() {
        let entries = std::fs::read_dir(&folder).into_iter().flatten().flatten();
        for entry in entries.filter(|entry| in_a_version(entry, folder == project)) {
            // A symbolic link is followed to a file and never into a folder, which may hold it.
            let linked = entry.file_type().is_ok_and(|kind| kind.is_symlink());
            match std::fs::metadata(entry.path()) {
                Ok(file) if file.is_file() => {
                    found.insert(entry.path(), state(&file));
                }
                Ok(_) if !linked => folders.push(entry.path()),
                _ => {}
            }
        }
    }
    found
}

fn in_a_version(entry: &DirEntry, at_the_top: bool) -> bool {
    let name = entry.file_name();
    let name = &*name.to_string_lossy();
    !(name.starts_with('.') || WRITTEN.contains(&name) || at_the_top && BESIDE.contains(&name))
}

/// What tells a file from itself once it changed: when it last did, and its size.
pub fn state(file: &Metadata) -> (u128, u64) {
    (changed(file), file.len())
}

/// When a file last changed, or 1970 where the system does not say.
fn changed(file: &Metadata) -> u128 {
    let since = file.modified().ok().map(|at| at.duration_since(UNIX_EPOCH));
    since.and_then(Result::ok).unwrap_or_default().as_nanos()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn what_no_version_holds_is_not_seen() {
        let project =
            std::env::temp_dir().join(format!("aikuora-dev-files-{}", std::process::id()));
        for path in [
            "tools/save.ts",
            "pnpm-workspace.yaml",
            ".aikuora/build/project.js",
            "node_modules/a/index.js",
            "pnpm-lock.yaml",
            "apps/web/app.ts",
        ] {
            let path = project.join(path);
            std::fs::create_dir_all(path.parent().unwrap()).unwrap();
            std::fs::write(path, "x").unwrap();
        }
        let found: Vec<_> = files(&project).into_keys().collect();
        assert_eq!(
            found,
            [
                project.join("pnpm-workspace.yaml"),
                project.join("tools/save.ts")
            ]
        );
        std::fs::remove_dir_all(project).unwrap();
    }
}
