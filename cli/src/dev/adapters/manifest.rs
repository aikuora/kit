//! What a bundle declares, read by asking the bundle itself with the developer's own Node, which
//! just built it: the platform's answers name no agent.

use std::path::Path;
use std::process::Stdio;

use tokio::process::Command;

use super::super::domain::Declared;

/// Imports the bundle with the platform's tool interface left empty, since only `manifest` is
/// called, and writes the manifest on a line of its own after whatever the bundle prints.
const SCRIPT: &str = r#"
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
const empty = { url: "data:text/javascript,export const call = undefined;", shortCircuit: true };
registerHooks({
  resolve: (name, context, next) => (name.startsWith("aikuora:") ? empty : next(name, context)),
});
const bundle = await import(pathToFileURL(process.argv[1]).href);
process.stdout.write("\n" + bundle.manifest());
"#;

#[derive(Debug, thiserror::Error)]
#[error("the build's manifest could not be read with node: {0}")]
pub struct ManifestError(String);

pub async fn declared(bundle: &Path) -> Result<Declared, ManifestError> {
    let output = Command::new("node")
        .args(["--input-type=module", "--eval", SCRIPT])
        .arg(bundle)
        .stdin(Stdio::null())
        .kill_on_drop(true)
        .output()
        .await
        .map_err(|error| ManifestError(error.to_string()))?;
    if !output.status.success() {
        let said = String::from_utf8_lossy(&output.stderr).trim().to_owned();
        return Err(ManifestError(said));
    }
    let printed = String::from_utf8_lossy(&output.stdout);
    let manifest = printed.lines().last().unwrap_or_default();
    serde_json::from_str(manifest).map_err(|error| ManifestError(error.to_string()))
}
