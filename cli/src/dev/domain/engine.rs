//! The local engine: how its Compose project is named, the ports it keeps, and every setting its
//! Compose file reads.

use std::collections::BTreeMap;
use std::path::Path;

use serde::{Deserialize, Serialize};
use serde_json::json;
use sha2::{Digest, Sha256};

use super::{GOVERNANCE_CLIENT, Images, Routes};

/// Where the kept ports are picked from: below the ports systems give to outgoing connections, which
/// would otherwise take one while the project is stopped.
const FIRST_PORT: u16 = 20_000;
const PORTS: u16 = 12_000;
/// How much of a folder's name a Compose project's name keeps.
const NAME_CHARACTERS: usize = 24;

/// What a local run remembers between starts, in a file only its user reads.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct State {
    pub platform_port: u16,
    pub issuer_port: u16,
    /// The operator's credential, which the engine shows only at its first start.
    pub operator: Option<String>,
    pub project: Option<String>,
    /// The terminal app's secret at the platform, shown only when the app was added.
    pub app_secret: Option<String>,
    /// The terminal app's secret at the issuer.
    pub client_secret: String,
    /// Where `egress` sends each call.
    #[serde(default)]
    pub routes: Routes,
    /// The port of each of the project's own programs, by its folder.
    #[serde(default)]
    pub ports: BTreeMap<String, u16>,
    /// The place reached in the project's feed of events.
    #[serde(default)]
    pub feed: u64,
    /// The terminal's own session, and the agent it is with.
    #[serde(default)]
    pub talk: Option<Talk>,
    /// The last event shown of each session.
    #[serde(default)]
    pub shown: BTreeMap<String, u64>,
    /// The approvals each app's session waits for, whose answer was not shown yet.
    #[serde(default)]
    pub waits: BTreeMap<String, Vec<String>>,
}

/// A session of the terminal's own.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Talk {
    pub agent: String,
    pub session: String,
}

/// What a version declares that a local run acts on, from its manifest.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct Declared {
    pub connectors: Vec<Connector>,
    #[serde(default)]
    pub agents: Vec<Agent>,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct Connector {
    pub name: String,
    pub host: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct Agent {
    pub name: String,
}

/// Where an installation keeps its keys, and whose files they are.
pub struct Installation<'a> {
    pub secrets: &'a Path,
    /// The user the keys belong to, `<uid>:<gid>`.
    pub user: &'a str,
    pub images: &'a Images,
}

/// The Compose project of the project in `folder`: its name for whoever reads Docker's lists, and a
/// digest of its whole path, so two folders of one name never share an engine.
pub fn project_name(folder: &Path) -> String {
    let name: String = folder
        .file_name()
        .map_or_default(|name| name.to_string_lossy().to_lowercase())
        .chars()
        .filter(char::is_ascii_alphanumeric)
        .take(NAME_CHARACTERS)
        .collect();
    let digest = Sha256::digest(folder.as_os_str().as_encoded_bytes());
    let digest = u32::from_be_bytes([digest[0], digest[1], digest[2], digest[3]]);
    format!("aikuora-{name}-{digest:08x}")
}

/// The first port to try for the project named `name`, so two projects seldom try the same.
pub fn first_port(name: &str) -> u16 {
    let digest = Sha256::digest(name);
    FIRST_PORT + u16::from_be_bytes([digest[0], digest[1]]) % PORTS
}

/// Every setting the Compose file reads, for `state`.
pub fn environment(state: &State, installation: &Installation<'_>) -> Vec<(String, String)> {
    let clients = json!([
        {"id": GOVERNANCE_CLIENT, "redirect_uris": ["http://127.0.0.1/callback"]}
    ]);
    let settings = [
        (
            "AIKUORA_SECRETS_DIR",
            installation.secrets.display().to_string(),
        ),
        ("AIKUORA_KEYS_USER", installation.user.to_owned()),
        ("AIKUORA_PLATFORM_PORT", state.platform_port.to_string()),
        ("AIKUORA_ISSUER_PORT", state.issuer_port.to_string()),
        (
            "AIKUORA_EGRESS_CONNECTORS",
            json!(state.routes.connectors).to_string(),
        ),
        (
            "AIKUORA_EGRESS_MODEL_PROVIDERS",
            json!(state.routes.models).to_string(),
        ),
        ("AIKUORA_CONDUCTOR_GOVERNANCE_CLIENTS", clients.to_string()),
    ];
    let settings = settings
        .into_iter()
        .map(|(name, value)| (name.to_owned(), value));
    installation.images.settings().chain(settings).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_folders_of_one_name_run_two_engines() {
        let first = project_name(Path::new("/home/ada/My Notes"));
        let second = project_name(Path::new("/home/ada/old/My Notes"));
        assert!(first.starts_with("aikuora-mynotes-"), "{first}");
        assert_ne!(first, second);
        assert_eq!(first, project_name(Path::new("/home/ada/My Notes")));
    }

    #[test]
    fn kept_ports_are_never_ones_systems_give_away() {
        for name in ["a", "b", "aikuora-notes-01020304"] {
            assert!((20_000..32_000).contains(&first_port(name)), "{name}");
        }
    }

    #[test]
    fn a_first_start_reaches_no_connector_and_only_the_test_model() {
        let installation = Installation {
            secrets: Path::new("/p/aikuora/.aikuora/dev/secrets"),
            user: "501:20",
            images: &Images::named("example/{name}:local"),
        };
        let settings: BTreeMap<_, _> = environment(&State::default(), &installation)
            .into_iter()
            .collect();
        assert_eq!(settings["AIKUORA_EGRESS_CONNECTORS"], "{}");
        assert_eq!(
            settings["AIKUORA_EGRESS_MODEL_PROVIDERS"],
            r#"{"anthropic":"http://model:8080","openai":"http://model:8080/v1"}"#
        );
        assert_eq!(settings["AIKUORA_IMAGE_STANDIN"], "example/standin:local");
    }
}
