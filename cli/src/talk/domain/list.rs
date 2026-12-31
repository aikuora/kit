//! Several calls that wait together, answered once: each as it leaves, under its place in the list.

use std::fmt::Write;

use super::{Node, Reply, Tree, action, call, set_in};

/// The calls a list holds, all to one endpoint, with nothing of any left out.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct List {
    /// Which list it is, and of how many.
    pub number: u32,
    pub of: u32,
    /// How many calls every list of them holds together.
    pub total_count: u32,
    /// The tool's own words, which the platform shows once.
    pub description: String,
    pub connector: String,
    pub host: String,
    /// Each call, in the order they leave.
    pub calls: Vec<Listed>,
    version: u32,
    approve: String,
    reject: String,
}

/// One call of a list.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Listed {
    /// The tree's node of it, which an answer names to take it out.
    pub id: String,
    /// The method, the path with its values, and the body when it has one.
    pub call: String,
}

impl Tree {
    /// The calls this tree asks about together; `None` for a tree that is no list, or that this version
    /// of `aikuora` cannot show whole, which must then not be answered here.
    pub fn list(&self) -> Option<List> {
        let Node::List {
            number,
            of,
            count,
            total_count,
            children,
            ..
        } = &self.root
        else {
            return None;
        };
        let mut list = List {
            number: *number,
            of: *of,
            total_count: *total_count,
            description: String::new(),
            connector: String::new(),
            host: String::new(),
            calls: Vec::new(),
            version: self.version,
            approve: action(children, "approve")?,
            reject: action(children, "reject")?,
        };
        for child in children {
            list.take(child)?;
        }
        let whole = !list.calls.is_empty() && u32::try_from(list.calls.len()).ok() == Some(*count);
        whole.then_some(list)
    }
}

impl List {
    /// Takes in one part of the tree; `None` for one that could not be shown.
    fn take(&mut self, child: &Node) -> Option<()> {
        match child {
            Node::Text { text, .. } if self.description.is_empty() => {
                self.description.clone_from(text);
            }
            Node::Action { .. } => {}
            Node::Effect {
                id,
                connector,
                host,
                method,
                path,
                children,
                ..
            } => {
                let facts = children
                    .iter()
                    .all(|child| matches!(child, Node::Fact { .. }));
                let first = self.calls.is_empty();
                let same = self.connector == *connector && self.host == *host;
                if !facts || !(first || same) || self.calls.iter().any(|call| call.id == *id) {
                    return None;
                }
                self.connector.clone_from(connector);
                self.host.clone_from(host);
                self.calls.push(Listed {
                    id: id.clone(),
                    call: call(method, path, children),
                });
            }
            _ => return None,
        }
        Some(())
    }

    /// The lines it is shown as, each call under the number that takes it out.
    pub fn words(&self) -> String {
        let (count, host) = (self.calls.len(), &self.host);
        let mut words = if self.of > 1 {
            let (number, of, total) = (self.number, self.of, self.total_count);
            format!("waits: list {number} of {of}, with {count} of {total} calls (host {host})\n")
        } else {
            format!(
                "waits: one list of {count} call{} (host {host})\n",
                if count == 1 { "" } else { "s" }
            )
        };
        if !self.description.is_empty() {
            let _ = writeln!(words, "       {}", set_in(&self.description));
        }
        for (place, listed) in (1..).zip(&self.calls) {
            let _ = writeln!(words, "{place:>5}. {}", listed.call);
        }
        words
    }

    /// The answer that approves every call but those taken `out`, by their ids, or that rejects them all.
    pub fn reply(&self, out: &[String], approved: bool) -> Reply {
        Reply {
            tree_version: self.version,
            node: if approved {
                &self.approve
            } else {
                &self.reject
            }
            .clone(),
            taken_out: approved.then(|| out.to_vec()),
        }
    }
}

#[cfg(test)]
pub mod tests;
