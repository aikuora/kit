//! Where this repository is, for the end-to-end tests, each of which includes this file.

use std::path::PathBuf;

/// This repository's root: the nearest folder above the test's crate that holds the engine's
/// script.
pub fn repository() -> PathBuf {
    let mut folder = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    while !folder.join("tools/engine/engine.sh").is_file() && folder.pop() {}
    folder
}
