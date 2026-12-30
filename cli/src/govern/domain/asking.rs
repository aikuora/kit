//! A version's waiting changes as a person who decides them needs them: what each tool wants to do
//! where, what it will send, and what was approved until now. Everything comes from the platform,
//! since a bundle could say something else of itself here than it does there.

use std::collections::{BTreeMap, BTreeSet};

use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

use super::Waiting;
use crate::deploy::Change;

/// The governance API's `Grant`: a call a tool was approved to make, with the values shown then.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct Grant {
    pub tool: String,
    pub connector: String,
    pub endpoint: String,
    pub method: String,
    pub path: String,
    pub effect: String,
    pub host: Option<String>,
    pub facts: BTreeMap<String, String>,
    /// Whether the newest version declares exactly this, so nothing of it waits.
    pub applies: bool,
}

/// A tool of the version, and the endpoints it may use, `<connector>.<endpoint>` each.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct Tool {
    pub name: String,
    pub uses: Vec<String>,
}

/// What is asked about: the version's changes, beside every Grant, and the connectors whose real
/// key was set.
pub struct Asking<'a> {
    pub waiting: &'a Waiting,
    /// Oldest first, as the platform lists them. It measures the changes against these, the later
    /// before the earlier, so what no change names is as the last of them says.
    pub grants: &'a [Grant],
    pub keyed: &'a BTreeSet<String>,
}

/// What a person decides about a version: each call a tool wants to make, and each change that no
/// tool that waits uses.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Wants {
    pub tools: Vec<Wanted>,
    pub others: Vec<Change>,
}

/// A name, and whether nobody approved it before. In a first version, where everything is new,
/// nothing is marked.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Marked {
    pub name: String,
    pub new: bool,
}

/// A call a tool wants to make.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Wanted {
    pub tool: Marked,
    pub connector: String,
    /// The host the call goes to in an environment that is not local; absent when the platform did
    /// not say it.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub host: Option<Marked>,
    /// The connector's endpoint, `<connector>.<endpoint>`.
    pub endpoint: Marked,
    /// The call; absent when the platform did not describe it.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub call: Option<Call>,
    /// Whether it goes with a real key set for the connector.
    pub keyed: bool,
    /// What was approved until now for this tool and endpoint.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub before: Option<Approved>,
}

/// One call as a version declares it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Call {
    pub method: String,
    pub path: String,
    /// `write`, or `read` for one that only reads.
    pub effect: String,
    pub sends: Vec<Sent>,
}

/// A value a call sends, by its name.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Sent {
    pub name: String,
    /// Where it travels: `path`, `query` or `body`.
    #[serde(rename = "in")]
    pub travels: String,
    /// Whether what was approved did not send it.
    pub new: bool,
}

/// What was approved before, as it was then.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Approved {
    /// The host, or the connector's name when the platform kept none.
    pub host: String,
    pub call: Call,
}

impl Asking<'_> {
    /// Each call that waits for approval, by the tool that wants to make it, then each change that
    /// no tool uses.
    pub fn wants(&self) -> Wants {
        let mut tools = Vec::new();
        let mut shown = BTreeSet::new();
        for (tool, used) in self.uses() {
            let granted = self.granted(tool, used);
            if !granted.is_some_and(|grant| grant.applies)
                && let Some((connector, _)) = used.split_once('.')
            {
                tools.push(self.wanted(tool, (connector, used), granted));
                shown.extend([connector, used, tool]);
            }
        }
        let others = self.waiting.changes.iter().filter(|change| {
            let named = match change {
                Change::Connector { name, .. } | Change::Tool { name, .. } => name.clone(),
                Change::Endpoint {
                    connector, name, ..
                } => format!("{connector}.{name}"),
                Change::Unknown => String::new(),
            };
            !shown.contains(named.as_str())
        });
        let others = others.cloned().collect();
        Wants { tools, others }
    }

    /// Each tool of the version with each endpoint it uses.
    fn uses(&self) -> impl Iterator<Item = (&str, &str)> {
        self.waiting.tools.iter().flat_map(|tool| {
            let uses = tool.uses.iter();
            uses.map(|used| (tool.name.as_str(), used.as_str()))
        })
    }

    /// What `tool` wants with the endpoint `used` of `connector`, beside what was approved.
    fn wanted(
        &self,
        tool: &str,
        (connector, used): (&str, &str),
        before: Option<&Grant>,
    ) -> Wanted {
        Wanted {
            tool: self.marked(tool, !self.grants.iter().any(|grant| grant.tool == tool)),
            connector: connector.to_owned(),
            host: self.host(connector),
            endpoint: self.marked(used, !self.known(used)),
            call: self.call(used, before),
            keyed: self.keyed.contains(connector),
            before: before.map(Grant::approved),
        }
    }

    /// The Grant of `tool` for the endpoint `used`.
    fn granted(&self, tool: &str, used: &str) -> Option<&Grant> {
        let mut grants = self.grants.iter();
        grants.find(|grant| grant.tool == tool && names(grant, used))
    }

    /// The host `connector` declares now, marked when it waits for approval.
    fn host(&self, connector: &str) -> Option<Marked> {
        let changed = self.waiting.changes.iter().find_map(|change| match change {
            Change::Connector { name, host, .. } if name == connector => Some(host.as_str()),
            _ => None,
        });
        changed.map(|host| self.marked(host, true)).or_else(|| {
            let mut last = self.grants.iter().rev();
            let grant = last.find(|grant| grant.connector == connector)?;
            grant.host.as_deref().map(|host| self.marked(host, false))
        })
    }

    /// The endpoint `used` as the version declares it, with what `before` did not send marked;
    /// `None` when nothing the platform answers says how that is.
    fn call(&self, used: &str, before: Option<&Grant>) -> Option<Call> {
        let new =
            |fact: &str| self.marks(before.is_some_and(|before| !before.facts.contains_key(fact)));
        let changed = self.waiting.changes.iter().find_map(|change| match change {
            Change::Endpoint {
                connector,
                name,
                method,
                path,
                effect,
                facts,
            } if used.split_once('.') == Some((connector, name)) => Some(Call {
                method: method.clone(),
                path: path.clone(),
                effect: effect.clone(),
                sends: sent(facts, new),
            }),
            _ => None,
        });
        changed.or_else(|| {
            let mut last = self.grants.iter().rev();
            last.find(|grant| names(grant, used))
                .map(|grant| grant.call(new))
        })
    }

    /// Whether the endpoint `used` was ever approved for a tool.
    fn known(&self, used: &str) -> bool {
        self.grants.iter().any(|grant| names(grant, used))
    }

    fn marked(&self, name: &str, new: bool) -> Marked {
        Marked {
            name: name.to_owned(),
            new: self.marks(new),
        }
    }

    /// Whether a new thing is marked; none is in a first version, where everything is.
    fn marks(&self, new: bool) -> bool {
        new && !self.grants.is_empty()
    }
}

impl Grant {
    fn call(&self, new: impl Fn(&str) -> bool) -> Call {
        Call {
            method: self.method.clone(),
            path: self.path.clone(),
            effect: self.effect.clone(),
            sends: sent(&self.facts, new),
        }
    }

    /// What it allowed when it was approved.
    fn approved(&self) -> Approved {
        Approved {
            host: self.host.as_ref().unwrap_or(&self.connector).clone(),
            call: self.call(|_| false),
        }
    }
}

fn names(grant: &Grant, used: &str) -> bool {
    used.split_once('.') == Some((&grant.connector, &grant.endpoint))
}

fn sent(facts: &BTreeMap<String, String>, new: impl Fn(&str) -> bool) -> Vec<Sent> {
    let each = facts.iter().map(|(name, travels)| Sent {
        name: name.clone(),
        travels: travels.clone(),
        new: new(name),
    });
    each.collect()
}

#[cfg(test)]
mod tests;
