//! What the developer adds to a local run from another terminal: the keys they set, by name alone,
//! and the apps that talk to the project, each with the settings it is started with.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt;

use serde::{Deserialize, Serialize};

const HTTP_PORT: u16 = 80;
const HTTPS_PORT: u16 = 443;

/// Kept in a file of its own, which only the acts that add something write.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Added {
    /// The connectors and the kinds of model provider whose real key was set. The key itself is only
    /// in the engine's credential store.
    #[serde(default)]
    pub keyed: BTreeSet<String>,
    /// Each app, by its id at the local issuer.
    #[serde(default)]
    pub apps: BTreeMap<String, App>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct App {
    /// Its address, as a browser reaches it.
    pub address: String,
    /// Its secret at the local issuer.
    pub issuer_secret: String,
    /// Its secret at the platform, shown only when it was added.
    pub platform_secret: String,
}

/// The engine an app talks to.
pub struct Engine<'a> {
    pub platform: &'a str,
    pub project: &'a str,
    pub issuer: &'a str,
}

impl App {
    /// Where the issuer sends a browser back to after a sign-in.
    pub fn callback(&self) -> String {
        format!("{}/callback", self.address)
    }

    /// The settings the app named `id` reads from its environment.
    pub fn settings(&self, id: &str, engine: &Engine<'_>) -> Vec<(&'static str, String)> {
        let port = Origin::parse(&self.address).map_or(HTTP_PORT, |origin| origin.port);
        vec![
            ("AIKUORA_PLATFORM", engine.platform.to_owned()),
            ("AIKUORA_PROJECT", engine.project.to_owned()),
            ("AIKUORA_ISSUER", engine.issuer.to_owned()),
            ("AIKUORA_CLIENT_ID", id.to_owned()),
            ("AIKUORA_CLIENT_SECRET", self.issuer_secret.clone()),
            ("AIKUORA_APP_SECRET", self.platform_secret.clone()),
            ("PORT", port.to_string()),
        ]
    }
}

/// An address of nothing but a scheme, a host and a port.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct Origin {
    scheme: String,
    pub host: String,
    pub port: u16,
}

#[derive(Debug, PartialEq, Eq, thiserror::Error)]
pub enum OriginError {
    #[error("{0} is not an address such as http://localhost:3000, with nothing after the port")]
    Malformed(String),
    #[error("{0} is not on this machine: only an address such as http://localhost:3000 is")]
    Elsewhere(String),
    #[error("{0} is not a connector and its address, such as crm=http://localhost:4000")]
    Unnamed(String),
}

impl TryFrom<String> for Origin {
    type Error = OriginError;

    fn try_from(text: String) -> Result<Self, OriginError> {
        Self::parse(&text)
    }
}

impl From<Origin> for String {
    fn from(origin: Origin) -> Self {
        origin.to_string()
    }
}

impl Origin {
    pub fn parse(text: &str) -> Result<Self, OriginError> {
        let malformed = || OriginError::Malformed(text.to_owned());
        let (scheme, rest, default) = if let Some(rest) = text.strip_prefix("https://") {
            ("https", rest, HTTPS_PORT)
        } else if let Some(rest) = text.strip_prefix("http://") {
            ("http", rest, HTTP_PORT)
        } else {
            return Err(malformed());
        };
        let rest = rest.strip_suffix('/').unwrap_or(rest);
        let (host, port) = match rest.split_once(':') {
            Some((host, port)) => (host, port.parse().map_err(|_| malformed())?),
            None => (rest, default),
        };
        let named = |byte: u8| byte.is_ascii_alphanumeric() || b".-".contains(&byte);
        if host.is_empty() || port == 0 || !host.bytes().all(named) {
            return Err(malformed());
        }
        Ok(Self {
            scheme: scheme.to_owned(),
            host: host.to_lowercase(),
            port,
        })
    }

    /// A server of the developer's own, on this machine, in plain HTTP.
    pub fn local(text: &str) -> Result<Self, OriginError> {
        let origin = Self::parse(text)?;
        let here = ["localhost", "127.0.0.1"].contains(&origin.host.as_str());
        if here && origin.scheme == "http" {
            Ok(origin)
        } else {
            Err(OriginError::Elsewhere(text.to_owned()))
        }
    }

    /// `<connector>=<address>`, as `--connect` takes it.
    pub fn given(text: &str) -> Result<(String, Self), OriginError> {
        match text.split_once('=') {
            Some((name, address)) if !name.is_empty() => {
                Ok((name.to_owned(), Self::local(address)?))
            }
            _ => Err(OriginError::Unnamed(text.to_owned())),
        }
    }

    /// The id at the local issuer of the app at this address.
    pub fn app_id(&self) -> String {
        format!("app-{}-{}", self.host, self.port)
    }
}

impl fmt::Display for Origin {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(formatter, "{}://{}", self.scheme, self.host)?;
        match (self.scheme.as_str(), self.port) {
            ("http", HTTP_PORT) | ("https", HTTPS_PORT) => Ok(()),
            (_, port) => write!(formatter, ":{port}"),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_address_is_a_scheme_a_host_and_a_port_alone() {
        for (text, written) in [
            ("http://localhost:3000", "http://localhost:3000"),
            ("http://LocalHost:3000/", "http://localhost:3000"),
            ("https://notes.acme.example", "https://notes.acme.example"),
            ("http://localhost:80", "http://localhost"),
        ] {
            assert_eq!(Origin::parse(text).unwrap().to_string(), written);
        }
        for text in [
            "localhost:3000",
            "ftp://localhost",
            "http://",
            "http://localhost:3000/app",
            "http://ada@localhost",
            "http://localhost:0",
            "http://localhost:three",
        ] {
            assert!(Origin::parse(text).is_err(), "{text}");
        }
    }

    #[test]
    fn a_connector_is_pointed_only_at_this_machine() {
        let (name, origin) = Origin::given("crm=http://127.0.0.1:4000").unwrap();
        assert_eq!((name.as_str(), origin.port), ("crm", 4000));
        for text in [
            "http://localhost:4000",
            "=http://localhost:4000",
            "crm=http://10.0.0.5:4000",
            "crm=https://localhost:4000",
        ] {
            assert!(Origin::given(text).is_err(), "{text}");
        }
    }

    #[test]
    fn an_app_is_given_every_setting_it_reads() {
        let app = App {
            address: "http://localhost:3000".to_owned(),
            issuer_secret: "one".to_owned(),
            platform_secret: "two".to_owned(),
        };
        let engine = Engine {
            platform: "http://localhost:20001",
            project: "p",
            issuer: "http://localhost:20002",
        };
        let settings: BTreeMap<_, _> = app
            .settings("app-localhost-3000", &engine)
            .into_iter()
            .collect();
        assert_eq!(settings["PORT"], "3000");
        assert_eq!(settings["AIKUORA_CLIENT_ID"], "app-localhost-3000");
        assert_eq!(
            (
                settings["AIKUORA_CLIENT_SECRET"].as_str(),
                settings["AIKUORA_APP_SECRET"].as_str()
            ),
            ("one", "two")
        );
        assert_eq!(settings.len(), 7);
        assert_eq!(app.callback(), "http://localhost:3000/callback");
    }
}
