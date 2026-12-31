//! Where the calls of a local run go: a connector's to what the developer pointed it at, to its real
//! system once they set its key, to the template's test system, or to the stand-in; a model
//! provider's to the test model until they set its key.

use std::collections::{BTreeMap, BTreeSet};

use protocol::ProviderKind;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

use super::{Connector, Origin};

/// Where `egress` reaches the stand-in system.
const STAND_IN: &str = "http://standin:8080";
/// Where `egress` reaches each kind of model provider: the test model, and its official address.
const MODELS: [(ProviderKind, &str, &str); 2] = [
    (
        ProviderKind::Anthropic,
        "http://model:8080",
        "https://api.anthropic.com",
    ),
    (
        ProviderKind::Openai,
        "http://model:8080/v1",
        "https://api.openai.com/v1",
    ),
];
/// This machine, as a container names it.
const THIS_MACHINE: &str = "host.docker.internal";

/// The addresses `egress` is told: each connector's, and each provider kind's, since a kind it is
/// not told of has none.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Routes {
    pub connectors: BTreeMap<String, String>,
    pub models: BTreeMap<String, String>,
    /// The names whose real key was set when these were made.
    #[serde(default)]
    pub keyed: BTreeSet<String>,
    /// What answers each connector at its address. One that is not here is not known to answer
    /// anything, and none of its calls may be approved.
    #[serde(default)]
    places: BTreeMap<String, Place>,
}

impl Default for Routes {
    /// No connector, and every model call to the test model.
    fn default() -> Self {
        Self::new(BTreeMap::new(), &BTreeSet::new())
    }
}

impl Routes {
    /// The addresses of `places`, with the official one for each provider kind in `keyed`.
    pub fn new(places: BTreeMap<String, Place>, keyed: &BTreeSet<String>) -> Self {
        let connectors = places
            .iter()
            .map(|(name, place)| (name.clone(), place.address()))
            .collect();
        let models = MODELS.iter().map(|(kind, test, official)| {
            let address = if keyed.contains(kind.as_str()) {
                official
            } else {
                test
            };
            (kind.as_str().to_owned(), (*address).to_owned())
        });
        Self {
            connectors,
            models: models.collect(),
            keyed: keyed.clone(),
            places,
        }
    }

    /// The same addresses, with nothing known of what `egress` really reaches: it did not start with
    /// others, and may not run with these.
    pub fn unknown(self) -> Self {
        Self {
            places: BTreeMap::new(),
            ..self
        }
    }

    /// Where a call of `connector` that is shown to go to `host` really goes; `None` when that is not
    /// known or is another system.
    pub fn goes(&self, connector: &str, host: &str) -> Option<Goes> {
        self.places.get(connector)?.goes(connector, host)
    }

    /// Whether the calls to a model provider of this `kind` go to its official address, and not to the
    /// test model.
    pub fn real(&self, kind: &str) -> bool {
        let official = MODELS.iter().find(|(each, ..)| each.as_str() == kind);
        official
            .is_some_and(|(.., address)| self.models.get(kind).is_some_and(|goes| goes == address))
    }

    /// Where the calls of `name`, a connector or a kind of model provider whose key is set, go with
    /// that key, in words.
    pub fn key_goes(&self, name: &str) -> String {
        match self.places.get(name) {
            Some(Place::Given(origin)) => format!("your own server at {origin}"),
            _ => "its real address".to_owned(),
        }
    }
}

/// What answers a connector's calls.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Place {
    StandIn,
    /// The test system the project came with, at a port of this machine.
    TestSystem(u16),
    /// A server the developer runs on this machine.
    Given(Origin),
    /// The host the connector declares.
    Declared(String),
}

/// Where a call really goes from this machine.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Goes {
    pub to: Destination,
    /// The same in words, naming the systems, such as `to a stand-in system, never to crm.example`.
    pub words: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum Destination {
    /// The engine's own system, which answers yes to every call.
    StandIn,
    /// The project's own test system.
    TestSystem,
    /// A server of the developer's, given with `--connect`.
    OwnServer,
    /// The real system, with the key that was set.
    RealSystem,
}

impl Goes {
    /// The id of the question whether the call of `approval` may go there.
    pub fn question(&self, approval: &str) -> String {
        let to = match self.to {
            Destination::StandIn => "stand_in",
            Destination::TestSystem => "test_system",
            Destination::OwnServer => "own_server",
            Destination::RealSystem => "real_system",
        };
        format!("{approval}:{to}")
    }
}

/// What decides where a connector's calls go.
#[derive(Debug, Default)]
pub struct Beside {
    /// The connectors the developer pointed at a server of their own for this run.
    pub given: BTreeMap<String, Origin>,
    /// The port of each connector's own test system.
    pub systems: BTreeMap<String, u16>,
}

impl Beside {
    /// The place of each of `connectors`, with those in `keyed` at their real system.
    pub fn places(
        &self,
        connectors: &[Connector],
        keyed: &BTreeSet<String>,
    ) -> BTreeMap<String, Place> {
        let place = |connector: &Connector| {
            if let Some(origin) = self.given.get(&connector.name) {
                Place::Given(origin.clone())
            } else if keyed.contains(&connector.name) {
                Place::Declared(connector.host.clone())
            } else if let Some(port) = self.systems.get(&connector.name) {
                Place::TestSystem(*port)
            } else {
                Place::StandIn
            }
        };
        connectors
            .iter()
            .map(|connector| (connector.name.clone(), place(connector)))
            .collect()
    }
}

impl Place {
    /// Where `egress` reaches it.
    fn address(&self) -> String {
        match self {
            Self::StandIn => STAND_IN.to_owned(),
            Self::TestSystem(port) => format!("http://{THIS_MACHINE}:{port}"),
            Self::Given(origin) => format!("http://{THIS_MACHINE}:{}", origin.port),
            Self::Declared(host) => format!("https://{host}"),
        }
    }

    /// Where a call that is shown to go to `host` goes; `None` when it is another host.
    fn goes(&self, connector: &str, host: &str) -> Option<Goes> {
        let (to, words) = match self {
            Self::StandIn => (
                Destination::StandIn,
                format!("to a stand-in system, never to {host}"),
            ),
            Self::TestSystem(_) => (
                Destination::TestSystem,
                format!("to the test system {connector}, never to {host}"),
            ),
            Self::Given(origin) => (
                Destination::OwnServer,
                format!("to {origin}, never to {host}"),
            ),
            Self::Declared(reached) if reached != host => return None,
            Self::Declared(_) => (
                Destination::RealSystem,
                format!("to {host} itself, with the key you set"),
            ),
        };
        Some(Goes { to, words })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn connectors() -> Vec<Connector> {
        ["crm", "mail", "notes", "records"]
            .map(|name| Connector {
                name: name.to_owned(),
                host: format!("{name}.example"),
                endpoints: BTreeMap::new(),
            })
            .to_vec()
    }

    #[test]
    fn a_call_reaches_a_real_system_only_with_a_key_set() {
        let beside = Beside {
            given: [(
                "crm".to_owned(),
                Origin::parse("http://localhost:3000").unwrap(),
            )]
            .into(),
            systems: [("notes".to_owned(), 21_000), ("crm".to_owned(), 21_001)].into(),
        };
        let keyed = ["crm", "mail", "openai"].map(str::to_owned).into();
        let places = beside.places(&connectors(), &keyed);
        let routes = Routes::new(places, &keyed);
        let expected = [
            ("crm", "http://host.docker.internal:3000"),
            ("mail", "https://mail.example"),
            ("notes", "http://host.docker.internal:21000"),
            ("records", "http://standin:8080"),
        ];
        let expected = expected.map(|(name, address)| (name.to_owned(), address.to_owned()));
        assert_eq!(routes.connectors, expected.into());
        let models = [
            ("anthropic", "http://model:8080"),
            ("openai", "https://api.openai.com/v1"),
        ];
        let models = models.map(|(kind, address)| (kind.to_owned(), address.to_owned()));
        assert_eq!(routes.models, models.into());
        assert!(routes.real("openai"));
        assert!(!routes.real("anthropic") && !routes.real("crm"));

        let goes = routes.goes("mail", "mail.example").unwrap();
        assert_eq!(goes.to, Destination::RealSystem);
        assert!(goes.words.contains("mail.example itself"), "{goes:?}");
        assert_eq!(routes.goes("mail", "old.example"), None, "another host");
        let to = |name: &str| routes.goes(name, &format!("{name}.example")).unwrap().to;
        assert_eq!(to("crm"), Destination::OwnServer);
        assert_eq!(to("notes"), Destination::TestSystem);
        assert_eq!(to("records"), Destination::StandIn);
        assert_eq!(routes.key_goes("mail"), "its real address");
        assert_eq!(routes.key_goes("openai"), "its real address");
        let own = "your own server at http://localhost:3000";
        assert_eq!(routes.key_goes("crm"), own);
        assert_eq!(routes.goes("gone", "gone.example"), None);
        let kept = serde_json::to_string(&routes).unwrap();
        assert_eq!(serde_json::from_str::<Routes>(&kept).unwrap(), routes);
        assert_eq!(routes.unknown().goes("records", "records.example"), None);
    }

    #[test]
    fn with_nothing_set_every_model_call_goes_to_the_test_model() {
        let kinds: Vec<_> = Routes::default().models.into_keys().collect();
        assert_eq!(kinds, ["anthropic", "openai"]);
        assert!(!kinds.iter().any(|kind| Routes::default().real(kind)));
    }
}
