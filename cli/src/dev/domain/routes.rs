//! Where the calls of a local run go: a connector's to what the developer pointed it at, to its real
//! system once they set its key, to the template's test system, or to the stand-in; a model
//! provider's to the test model until they set its key.

use std::collections::{BTreeMap, BTreeSet};

use protocol::ProviderKind;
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
}

impl Default for Routes {
    /// No connector, and every model call to the test model.
    fn default() -> Self {
        Self::new(&BTreeMap::new(), &BTreeSet::new())
    }
}

impl Routes {
    /// The addresses of `places`, with the official one for each provider kind in `keyed`.
    pub fn new(places: &BTreeMap<String, Place>, keyed: &BTreeSet<String>) -> Self {
        let connectors = places
            .iter()
            .map(|(name, place)| (name.clone(), place.address()));
        let models = MODELS.iter().map(|(kind, test, official)| {
            let address = if keyed.contains(kind.as_str()) {
                official
            } else {
                test
            };
            (kind.as_str().to_owned(), (*address).to_owned())
        });
        Self {
            connectors: connectors.collect(),
            models: models.collect(),
            keyed: keyed.clone(),
        }
    }
}

/// What answers a connector's calls.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Place {
    StandIn,
    /// The test system the project came with, at a port of this machine.
    TestSystem(u16),
    /// A server the developer runs on this machine.
    Given(Origin),
    /// The host the connector declares.
    Declared(String),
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

    /// Where a call goes, in words, for a connector that declares `host`.
    pub fn said(&self, connector: &str, host: &str) -> String {
        match self {
            Self::StandIn => format!("to a stand-in system, never to {host}"),
            Self::TestSystem(_) => format!("to the test system {connector}, never to {host}"),
            Self::Given(origin) => format!("to {origin}, never to {host}"),
            Self::Declared(_) => format!("to {host} itself, with the key you set"),
        }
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
        let routes = Routes::new(&places, &keyed);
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
    }

    #[test]
    fn with_nothing_set_every_model_call_goes_to_the_test_model() {
        let kinds: Vec<_> = Routes::default().models.into_keys().collect();
        assert_eq!(kinds, ["anthropic", "openai"]);
    }
}
