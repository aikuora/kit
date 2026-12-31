//! The local engine: how its Compose project is named, the ports it keeps, and every setting its
//! Compose file reads.

use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use serde_json::json;
use sha2::{Digest, Sha256};

use super::{GOVERNANCE_CLIENT, Images, Routes};
use crate::deploy::Built;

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
    /// The last version a run deployed.
    #[serde(default)]
    pub last: Option<Last>,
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
    /// The sessions where calls a person approved may still be leaving, which goes on after their turn
    /// ended: each one the feed named, until its trace says nothing leaves or waits.
    #[serde(default)]
    pub leaving: BTreeSet<String>,
}

impl State {
    /// Takes in the sessions the feed named up to `feed`. The two are kept together: a session the feed
    /// is past and does not name again would otherwise be forgotten when reading it fails.
    pub fn take_named(&mut self, named: BTreeSet<String>, feed: u64) {
        self.leaving.extend(named);
        self.feed = feed;
    }
}

/// A version that was deployed, and the engine that built it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Last {
    #[serde(flatten)]
    pub built: Built,
    pub engine: String,
}

/// A session of the terminal's own.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Talk {
    pub agent: String,
    pub session: String,
    /// Whether only a real model answered in it, never the test model.
    #[serde(default)]
    pub real: bool,
}

impl Talk {
    /// Whether its next message belongs in a new session: a `real` model would take the test
    /// model's answers in this one for its own.
    pub fn ends(&self, real: bool) -> bool {
        real && !self.real
    }
}

/// What a version declares, from its manifest.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
pub struct Declared {
    pub connectors: Vec<Connector>,
    pub tools: Vec<Tool>,
    #[serde(default)]
    #[schemars(required)]
    pub agents: Vec<Agent>,
    #[serde(default)]
    #[schemars(required)]
    pub models: Vec<Model>,
    #[serde(default)]
    #[schemars(required)]
    pub providers: Vec<Provider>,
}

impl Declared {
    /// The kind of the provider whose model `agent` runs on.
    pub fn kind(&self, agent: &str) -> Option<&str> {
        let agent = self.agents.iter().find(|each| each.name == agent)?;
        let model = self.models.iter().find(|each| each.name == agent.model)?;
        let mut providers = self.providers.iter();
        let provider = providers.find(|each| each.name == model.provider)?;
        Some(&provider.kind)
    }

    /// What answers for each agent, its model's calls going where `routes` say; `None` while they are
    /// not known to go anywhere.
    pub fn answers(&self, routes: Option<&Routes>) -> Vec<Answers> {
        let by = |agent: &Agent| match (routes, self.kind(&agent.name)) {
            (Some(routes), Some(kind)) if routes.real(kind) => By::RealModel,
            (Some(_), Some(_)) => By::TestModel,
            _ => By::Unknown,
        };
        let answers = self.agents.iter().map(|agent| Answers {
            agent: agent.name.clone(),
            by: by(agent),
        });
        answers.collect()
    }
}

/// What answers for an agent on this machine.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Answers {
    pub agent: String,
    /// `test_model`, `real_model`, or `unknown` while no call can leave the engine, a new version that changes it is made ready, or it is not known which
    /// version runs. It may gain values: with one a reader does not know, it is not known what answers.
    #[schemars(with = "String", example = &"test_model", example = &"real_model", example = &"unknown")]
    pub by: By,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum By {
    /// The engine's own, which answers by fixed rules.
    TestModel,
    /// The model the project declares, at its provider's official address.
    RealModel,
    Unknown,
}

/// A system the tools may call, and the calls they may make to it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
pub struct Connector {
    pub name: String,
    pub host: String,
    /// Each call, by its name.
    pub endpoints: BTreeMap<String, Endpoint>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
pub struct Endpoint {
    pub method: String,
    pub path: String,
    /// `write`, whose every call waits for approval, or `read`.
    pub effect: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
pub struct Tool {
    pub name: String,
    pub description: String,
    /// The endpoints it may call, `<connector>.<endpoint>` each.
    pub uses: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
pub struct Agent {
    pub name: String,
    pub description: String,
    /// The name of the model it runs on.
    pub model: String,
    /// The names of the tools it may use.
    pub tools: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
pub struct Model {
    pub name: String,
    /// The name of its provider.
    pub provider: String,
    /// Its id, as its provider names it.
    pub id: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
pub struct Provider {
    pub name: String,
    pub kind: String,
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
    fn a_real_model_never_goes_on_from_the_test_models_answers() {
        let declared: Declared = serde_json::from_value(json!({
            "connectors": [],
            "tools": [],
            "agents": [
                {"name": "assistant", "description": "Helps", "model": "standard", "tools": []},
                {"name": "planner", "description": "Plans", "model": "gone", "tools": []},
            ],
            "models": [{"name": "standard", "provider": "main", "id": "a-model"}],
            "providers": [{"name": "main", "kind": "anthropic"}],
        }))
        .unwrap();
        assert_eq!(declared.kind("assistant"), Some("anthropic"));
        assert_eq!(declared.kind("planner"), None);
        // One kept before this was recorded may hold the test model's answers.
        let kept = r#"{"agent": "assistant", "session": "1"}"#;
        let tested: Talk = serde_json::from_str(kept).unwrap();
        assert!(tested.ends(true) && !tested.ends(false));
        let real = Talk {
            real: true,
            ..tested
        };
        assert!(!real.ends(true) && !real.ends(false));
    }

    #[test]
    fn each_agent_says_what_answers_for_it() {
        let declared: Declared = serde_json::from_value(json!({
            "connectors": [],
            "tools": [],
            "agents": [
                {"name": "support", "description": "Helps", "model": "small", "tools": []},
                {"name": "billing", "description": "Bills", "model": "large", "tools": []},
            ],
            "models": [
                {"name": "small", "provider": "main", "id": "a-model"},
                {"name": "large", "provider": "other", "id": "b-model"},
            ],
            "providers": [
                {"name": "main", "kind": "anthropic"},
                {"name": "other", "kind": "openai"},
            ],
        }))
        .unwrap();
        for (keyed, support, billing) in [
            (&[][..], "test_model", "test_model"),
            (&["openai"][..], "test_model", "real_model"),
            (&["anthropic", "openai"][..], "real_model", "real_model"),
        ] {
            let keyed = keyed.iter().map(|&kind| kind.to_owned()).collect();
            let routes = Routes::new(BTreeMap::new(), &keyed);
            let answers = serde_json::to_value(declared.answers(Some(&routes))).unwrap();
            let said = json!([
                {"agent": "support", "by": support},
                {"agent": "billing", "by": billing},
            ]);
            assert_eq!(answers, said);
        }
        let stopped = declared.answers(None);
        assert!(stopped.len() == 2 && stopped.iter().all(|each| each.by == By::Unknown));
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
