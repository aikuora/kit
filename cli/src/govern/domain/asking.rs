//! A version's waiting changes as a person who decides them reads them: what each tool wants to do
//! where, what it will send, and what was approved until now. Everything comes from the platform,
//! since a bundle could say something else of itself here than it does there.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write;

use serde::Deserialize;

use super::Waiting;
use crate::deploy::{self, Change};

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

/// One call as the version declares it.
struct Call<'a> {
    method: &'a str,
    path: &'a str,
    effect: &'a str,
    facts: &'a BTreeMap<String, String>,
}

impl Asking<'_> {
    /// Each call that waits for approval, by the tool that wants to make it, then each change that
    /// no tool uses.
    pub fn text(&self) -> String {
        let mut text = String::new();
        let mut shown = BTreeSet::new();
        for (tool, used) in self.uses() {
            let granted = self.granted(tool, used);
            if !granted.is_some_and(|grant| grant.applies)
                && let Some((connector, _)) = used.split_once('.')
            {
                text.push_str(&self.wanted(tool, (connector, used), granted));
                shown.extend([connector, used, tool]);
            }
        }
        for change in &self.waiting.changes {
            let named = match change {
                Change::Connector { name, .. } | Change::Tool { name, .. } => name.clone(),
                Change::Endpoint {
                    connector, name, ..
                } => format!("{connector}.{name}"),
                Change::Unknown => String::new(),
            };
            if !shown.contains(named.as_str()) {
                let _ = writeln!(
                    text,
                    "\n  No tool that waits uses this: {}",
                    deploy::line(change)
                );
            }
        }
        text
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
    ) -> String {
        let host = self.host(connector);
        let call = self.call(used);
        let does = match call.as_ref().map(|call| call.effect) {
            Some("write") => "write to",
            Some("read") => "read from",
            _ => "call",
        };
        let mut text = format!(
            "\n  The tool {tool}{} wants to {does} {}.\n",
            self.mark(!self.grants.iter().any(|grant| grant.tool == tool)),
            match host {
                Some((host, changed)) => format!("{host}{}", self.mark(changed)),
                None => format!("the connector {connector}"),
            }
        );
        if let Some(call) = &call {
            let _ = writeln!(text, "    It will send: {}", self.sent(call, before));
            let _ = writeln!(
                text,
                "    The call: {} ({used}{})",
                line((call.method, call.path), call.facts),
                self.mark(!self.known(used))
            );
        } else {
            let _ = writeln!(
                text,
                "    The call: {used}, which the platform did not describe"
            );
        }
        if self.keyed.contains(connector) {
            let _ = writeln!(text, "    It uses the key you set for {connector}.");
        } else {
            text.push_str("    It needs no key here.\n");
        }
        if let Some(before) = before {
            let _ = writeln!(text, "    Approved until now: {}", approved(before));
        }
        text
    }

    /// The Grant of `tool` for the endpoint `used`.
    fn granted(&self, tool: &str, used: &str) -> Option<&Grant> {
        let mut grants = self.grants.iter();
        grants.find(|grant| grant.tool == tool && names(grant, used))
    }

    /// The host `connector` declares now, and whether it waits for approval.
    fn host(&self, connector: &str) -> Option<(&str, bool)> {
        let changed = self.waiting.changes.iter().find_map(|change| match change {
            Change::Connector { name, host, .. } if name == connector => Some(host.as_str()),
            _ => None,
        });
        changed.map(|host| (host, true)).or_else(|| {
            let mut last = self.grants.iter().rev();
            let grant = last.find(|grant| grant.connector == connector)?;
            grant.host.as_deref().map(|host| (host, false))
        })
    }

    /// The endpoint `used` as the version declares it; `None` when nothing the platform answers says
    /// how that is.
    fn call(&self, used: &str) -> Option<Call<'_>> {
        let changed = self.waiting.changes.iter().find_map(|change| match change {
            Change::Endpoint {
                connector,
                name,
                method,
                path,
                effect,
                facts,
            } if used.split_once('.') == Some((connector, name)) => Some(Call {
                method,
                path,
                effect,
                facts,
            }),
            _ => None,
        });
        changed.or_else(|| {
            let mut last = self.grants.iter().rev();
            last.find(|grant| names(grant, used)).map(|grant| Call {
                method: &grant.method,
                path: &grant.path,
                effect: &grant.effect,
                facts: &grant.facts,
            })
        })
    }

    /// Whether the endpoint `used` was ever approved for a tool.
    fn known(&self, used: &str) -> bool {
        self.grants.iter().any(|grant| names(grant, used))
    }

    /// The names of what `call` sends, those `before` did not marked.
    fn sent(&self, call: &Call<'_>, before: Option<&Grant>) -> String {
        if call.facts.is_empty() {
            return "nothing but the call itself".to_owned();
        }
        let each = call.facts.keys().map(|fact| {
            let new = before.is_some_and(|before| !before.facts.contains_key(fact));
            format!("{fact}{}", self.mark(new))
        });
        each.collect::<Vec<_>>().join(", ")
    }

    /// The mark of a new thing; none in a first version, where everything is.
    fn mark(&self, new: bool) -> &'static str {
        if new && !self.grants.is_empty() {
            " (new)"
        } else {
            ""
        }
    }
}

fn names(grant: &Grant, used: &str) -> bool {
    used.split_once('.') == Some((&grant.connector, &grant.endpoint))
}

/// A call's method and path, and where each thing it sends travels.
fn line((method, path): (&str, &str), facts: &BTreeMap<String, String>) -> String {
    let mut places: BTreeMap<&str, Vec<&str>> = BTreeMap::new();
    for (fact, place) in facts {
        places.entry(place).or_default().push(fact);
    }
    let places = places.iter().map(|(place, facts)| {
        let facts = facts.join(" and ");
        format!("{facts} in the {place}")
    });
    let places: Vec<_> = places.collect();
    if places.is_empty() {
        format!("{method} {path}")
    } else {
        format!("{method} {path}, with {}", places.join(", "))
    }
}

/// What `grant` allowed when it was approved.
fn approved(grant: &Grant) -> String {
    let host = grant.host.as_deref().unwrap_or(&grant.connector);
    let call = line(
        (&grant.method, &format!("{} to {host}", grant.path)),
        &grant.facts,
    );
    if grant.effect == "read" {
        format!("{call}, only reading")
    } else {
        call
    }
}

#[cfg(test)]
mod tests;
