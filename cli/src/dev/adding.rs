//! What is added to a local run from another terminal while it runs: an app, and a real key.

use std::fmt::Write;
use std::path::{Path, PathBuf};
use std::time::Duration;

use super::domain::Origin;
use super::starting::{Local, Reached};
use crate::govern::Credential;

/// How often the run is asked whether it sends calls to the real system.
const POLL: Duration = Duration::from_millis(300);
/// A run under way ends first, and then `egress` starts again.
const SWITCHED_WITHIN: Duration = Duration::from_secs(180);

/// Lets the app at `address` sign the developer in and talk to the project; the file its settings
/// are in. An app that was added before gets the same ones.
pub async fn add_app(project: &Path, address: &str) -> anyhow::Result<PathBuf> {
    let origin = Origin::parse(address)?;
    let local = Local::join(project)?;
    let reached = local.reached()?;
    let settings = local.add_app(&reached, &origin).await?;
    let mut lines = String::new();
    for (name, value) in &settings {
        let _ = writeln!(lines, "{name}={value}");
    }
    Ok(local.keep_settings(&origin.app_id(), &lines)?)
}

/// Sets the real key of what `name` names: a connector, or a kind of model provider, for each
/// provider of that kind. The run first sends its calls to the real system, so the key is never sent
/// anywhere else; what its calls reach from now on.
pub async fn set_key(
    project: &Path,
    name: &str,
    read: impl FnOnce(&str) -> anyhow::Result<String>,
) -> anyhow::Result<()> {
    let local = Local::join(project)?;
    let reached = local.reached()?;
    let declared = reached.governance().credentials().await?;
    let named: Vec<&Credential> = declared
        .iter()
        .filter(|each| each.keyed_as() == name)
        .collect();
    if named.is_empty() {
        let mut known: Vec<&str> = declared.iter().map(Credential::keyed_as).collect();
        known.sort_unstable();
        known.dedup();
        anyhow::bail!(
            "the version deployed declares no connector and no kind of model provider named {name}; it has: {}",
            known.join(", ")
        );
    }
    let key = read(name)?;
    let key = key.trim();
    anyhow::ensure!(!key.is_empty(), "no key was given");
    let already = local.keyed(name, true)?;
    let entered = enter(&local, &reached, &named, (name, key)).await;
    if entered.is_err() && !already {
        local.keyed(name, false)?;
    }
    entered
}

async fn enter(
    local: &Local,
    reached: &Reached,
    named: &[&Credential],
    (name, key): (&str, &str),
) -> anyhow::Result<()> {
    let switched = async {
        while !local.kept_routes()?.keyed.contains(name) {
            tokio::time::sleep(POLL).await;
        }
        anyhow::Ok(())
    };
    tokio::time::timeout(SWITCHED_WITHIN, switched)
        .await
        .map_err(|_| {
            anyhow::anyhow!("aikuora dev is still busy with a run: set the key again once it ends")
        })??;
    for credential in named {
        reached.governance().enter(credential, key).await?;
    }
    Ok(())
}
