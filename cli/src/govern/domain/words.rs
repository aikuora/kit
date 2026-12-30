//! The words a version's waiting changes are asked in at a terminal.

use std::collections::BTreeMap;
use std::fmt::Write;

use super::asking::{Approved, Call, Marked, Sent, Wanted, Wants};
use crate::deploy;

impl Wants {
    /// One block per call a tool wants to make, then a line per change no tool uses.
    pub fn words(&self) -> String {
        let mut text: String = self.tools.iter().map(wanted).collect();
        for change in &self.others {
            let _ = writeln!(
                text,
                "\n  No tool that waits uses this: {}",
                deploy::line(change)
            );
        }
        text
    }
}

fn wanted(wanted: &Wanted) -> String {
    let does = match wanted.call.as_ref().map(|call| call.effect.as_str()) {
        Some("write") => "write to",
        Some("read") => "read from",
        _ => "call",
    };
    let host = wanted.host.as_ref();
    let mut text = format!(
        "\n  The tool {} wants to {does} {}.\n",
        marked(&wanted.tool),
        host.map_or_else(|| format!("the connector {}", wanted.connector), marked)
    );
    let endpoint = &wanted.endpoint;
    if let Some(call) = &wanted.call {
        let _ = writeln!(text, "    It will send: {}", sent(&call.sends));
        let _ = writeln!(
            text,
            "    The call: {} ({})",
            line(call, ""),
            marked(endpoint)
        );
    } else {
        let _ = writeln!(
            text,
            "    The call: {}, which the platform did not describe",
            endpoint.name
        );
    }
    if wanted.keyed {
        let _ = writeln!(
            text,
            "    It uses the key you set for {}.",
            wanted.connector
        );
    } else {
        text.push_str("    It needs no key here.\n");
    }
    if let Some(before) = &wanted.before {
        let _ = writeln!(text, "    Approved until now: {}", approved(before));
    }
    text
}

fn marked(marked: &Marked) -> String {
    format!("{}{}", marked.name, mark(marked.new))
}

fn mark(new: bool) -> &'static str {
    if new { " (new)" } else { "" }
}

/// The names of what a call sends.
fn sent(sends: &[Sent]) -> String {
    if sends.is_empty() {
        return "nothing but the call itself".to_owned();
    }
    let each = sends
        .iter()
        .map(|sent| format!("{}{}", sent.name, mark(sent.new)));
    each.collect::<Vec<_>>().join(", ")
}

/// A call's method and path, then `to`, and where each thing it sends travels.
fn line(call: &Call, to: &str) -> String {
    let mut places: BTreeMap<&str, Vec<&str>> = BTreeMap::new();
    for sent in &call.sends {
        places.entry(&sent.travels).or_default().push(&sent.name);
    }
    let places = places.iter().map(|(place, facts)| {
        let facts = facts.join(" and ");
        format!("{facts} in the {place}")
    });
    let places: Vec<_> = places.collect();
    let call = format!("{} {}{to}", call.method, call.path);
    if places.is_empty() {
        call
    } else {
        format!("{call}, with {}", places.join(", "))
    }
}

/// What was allowed when it was approved.
fn approved(before: &Approved) -> String {
    let call = line(&before.call, &format!(" to {}", before.host));
    if before.call.effect == "read" {
        format!("{call}, only reading")
    } else {
        call
    }
}
