//! What is added to a local run from another terminal while it runs: an app, and a real key.

use std::fmt::Write;
use std::path::{Path, PathBuf};
use std::time::Duration;

use super::domain::Origin;
use super::starting::Local;
use crate::govern::Credential;

/// How often the run is asked whether it sends calls to the real system.
const POLL: Duration = Duration::from_millis(300);
/// A run under way ends first, and then `egress` starts again.
const SWITCHED_WITHIN: Duration = Duration::from_secs(180);

/// A key was given for what the version does not declare.
#[derive(Debug, thiserror::Error)]
#[error(
    "the version deployed declares no connector and no kind of model provider named {name}; it has: {known}"
)]
pub struct Undeclared {
    name: String,
    known: String,
}

impl Undeclared {
    /// The same, without the name that was given.
    pub fn unnamed(&self) -> String {
        let known = &self.known;
        format!(
            "the version deployed declares no connector and no kind of model provider of that name; it has: {known}"
        )
    }
}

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
/// provider of that kind. The run first sends its calls to where the key belongs, so it never reaches
/// the stand-in, a test system or the test model; where its calls go from now on, in words.
pub async fn set_key(
    project: &Path,
    name: &str,
    read: impl FnOnce(&str) -> anyhow::Result<String>,
) -> anyhow::Result<String> {
    let local = Local::join(project)?;
    let reached = local.reached()?;
    let declared = reached.governance().credentials().await?;
    let named = named(&declared, name)?;
    let key = read(name)?;
    let key = key.trim();
    anyhow::ensure!(!key.is_empty(), "no key was given");
    prepare(&local, name).await?;
    let goes = local.kept_routes()?.key_goes(name);
    for credential in named {
        // From the first try on, the platform may hold the key even when it answers a failure, so
        // the calls never go back to what answered them before.
        let entered = reached.governance().enter(credential, key).await;
        entered.map_err(|error| {
            anyhow::anyhow!("{error}; the key of {name} may not be set, and calls to it already go to {goes}: run aikuora keys set {name} again")
        })?;
    }
    Ok(goes)
}

/// What `name` names among `declared`, all of it one connector or model providers of one kind.
fn named<'a>(declared: &'a [Credential], name: &str) -> anyhow::Result<Vec<&'a Credential>> {
    let named: Vec<&Credential> = declared
        .iter()
        .filter(|each| each.keyed_as() == name)
        .collect();
    let Some(first) = named.first() else {
        let mut known: Vec<&str> = declared.iter().map(Credential::keyed_as).collect();
        known.sort_unstable();
        known.dedup();
        let (name, known) = (name.to_owned(), known.join(", "));
        return Err(Undeclared { name, known }.into());
    };
    anyhow::ensure!(
        named.iter().all(|each| each.kind() == first.kind()),
        "{name} names both a connector and a kind of model provider, whose keys are not the same: rename the connector"
    );
    Ok(named)
}

/// Marks `name` as set and waits for the run to act on it; the mark is taken back when it does not.
async fn prepare(local: &Local, name: &str) -> anyhow::Result<()> {
    let already = local.keyed(name, true)?;
    let switched = switched(local, name).await;
    if switched.is_err() && !already {
        local.keyed(name, false)?;
    }
    switched
}

/// Waits until the run sends the calls of `name` to where its real key belongs.
async fn switched(local: &Local, name: &str) -> anyhow::Result<()> {
    let switched = async {
        while !local.kept_routes()?.keyed.contains(name) {
            tokio::time::sleep(POLL).await;
        }
        anyhow::Ok(())
    };
    tokio::time::timeout(SWITCHED_WITHIN, switched)
        .await
        .map_err(|_| {
            anyhow::anyhow!("the key of {name} was not set: aikuora dev is still busy with a run, or cannot tell whether one ended. Read what it says, then set the key again")
        })?
}

#[cfg(test)]
mod tests {
    use protocol::ProviderKind;

    use super::*;

    #[test]
    fn a_key_is_never_shared_by_a_connector_and_a_model_provider() {
        let connector = |name: &str| Credential::Connector {
            name: name.to_owned(),
        };
        let model = |name: &str| Credential::Model {
            name: name.to_owned(),
            kind: ProviderKind::Openai,
        };
        let declared = [connector("records"), model("main"), model("spare")];
        assert_eq!(named(&declared, "openai").unwrap().len(), 2);
        assert_eq!(named(&declared, "records").unwrap().len(), 1);
        assert!(named(&declared, "main").is_err());
        assert!(named(&[connector("openai"), model("main")], "openai").is_err());
    }
}
