//! What waits for a project admin and the acts that settle it, as the governance API writes them.

use protocol::{ProviderKind, Purpose};
use serde::Deserialize;
use serde_json::{Value, json};

use crate::deploy::Change;

mod asking;
mod words;

pub use asking::{Asking, Grant, Tool, Wants};

/// The governance API's `WaitingChanges`: what the newest version may do once approved.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct Waiting {
    pub version_id: String,
    pub version: u32,
    pub manifest_hash: String,
    pub changes: Vec<Change>,
    /// Every tool the version declares.
    pub tools: Vec<Tool>,
}

/// What a credential is for: a connector, or a model provider of a kind.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Credential {
    Connector { name: String },
    Model { name: String, kind: ProviderKind },
}

impl Credential {
    pub fn name(&self) -> &str {
        match self {
            Self::Connector { name } | Self::Model { name, .. } => name,
        }
    }

    /// What a developer calls it by when they set its key: the connector, or the provider's kind.
    pub fn keyed_as(&self) -> &str {
        match self {
            Self::Connector { name } => name,
            Self::Model { kind, .. } => kind.as_str(),
        }
    }

    pub fn purpose(&self) -> Purpose {
        match self {
            Self::Connector { .. } => Purpose::Connector,
            Self::Model { .. } => Purpose::Model,
        }
    }

    pub fn kind(&self) -> Option<ProviderKind> {
        match self {
            Self::Connector { .. } => None,
            Self::Model { kind, .. } => Some(*kind),
        }
    }
}

/// An act a project admin performs, each with a sign-in of its own.
pub enum Act<'a> {
    Approve(&'a Waiting),
    Enter(&'a Credential),
    AddApp { issuer: &'a str, client_id: &'a str },
}

impl Act<'_> {
    /// The governance API's `ActRequest`.
    pub fn asked(&self) -> Value {
        match self {
            Self::Approve(waiting) => json!({
                "kind": "approve_changes",
                "version_id": waiting.version_id,
                "manifest_hash": waiting.manifest_hash,
            }),
            Self::Enter(Credential::Connector { name }) => {
                json!({"kind": "enter_credential", "connector": name})
            }
            Self::Enter(Credential::Model { name, kind }) => json!({
                "kind": "enter_credential",
                "purpose": Purpose::Model.as_str(),
                "provider": {"name": name, "kind": kind.as_str()},
            }),
            Self::AddApp { issuer, client_id } => json!({
                "kind": "add_app",
                "app": {"issuer": issuer, "client_id": client_id},
            }),
        }
    }
}

#[cfg(test)]
mod tests;
