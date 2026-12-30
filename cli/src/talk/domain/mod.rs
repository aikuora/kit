//! A session's events as the platform API writes them, and the lines each is shown as: everything
//! the run did, with nothing left out.

mod bold;
mod list;
mod reply;

use std::fmt::Write;

use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

use bold::unmarked;
pub use list::List;
#[cfg(test)]
pub use list::tests::listed;
pub use reply::Reply;

/// One event a session kept, and its place among the session's events.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Kept {
    pub seq: u64,
    pub event: Event,
}

/// The platform API's `SessionEventKind`: one thing that happened in a session.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Event {
    /// What the person wrote.
    Message { text: String },
    /// A whole answer of the model, and why it ended. One that is a screen has the tree that draws it
    /// beside its text, which is always all of it.
    Answer {
        text: String,
        finish: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        tree: Option<Shown>,
    },
    /// The model is asked again, since this attempt was lost.
    AttemptDropped { session_step: String },
    /// A tool the model chose, with its whole input.
    ToolCall {
        #[serde(default)]
        #[schemars(required)]
        tool_call_id: String,
        tool: String,
        input: Value,
    },
    /// A write waits for this approval, shown in this tree.
    ToolWaiting {
        #[serde(default)]
        #[schemars(required)]
        tool_call_id: String,
        approval_id: String,
        tree: Tree,
    },
    /// What the tool gave the model: its output, or its error.
    ToolResult(Ended),
    /// A script the model wrote, whole, in place of a tool call.
    Script {
        #[serde(default)]
        #[schemars(required)]
        tool_call_id: String,
        text: String,
    },
    /// How a script ended, in place of a tool's result.
    ScriptEnded(Ended),
    /// A screen of the model's that was refused, and why; no app gets it.
    TreeRefused {
        #[serde(default)]
        #[schemars(required)]
        tool_call_id: String,
        error: Failure,
    },
    /// The turn ended, for this reason, with the provider's code when it failed for one.
    TurnEnded {
        reason: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        code: Option<String>,
    },
    /// An event this version of `aikuora` does not know.
    #[serde(other)]
    Unknown,
}

/// The screen an answer is, as an app draws it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
pub struct Shown {
    pub id: String,
    pub version: u32,
    /// The A2UI 1.0 message that draws it, as the engine wrote it.
    pub message: Map<String, Value>,
    pub tool_call_id: String,
}

/// How a tool's or a script's run ended, with its output or its error.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
pub struct Ended {
    #[serde(default)]
    #[schemars(required)]
    pub tool_call_id: String,
    pub state: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub output: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub error: Option<Failure>,
}

/// Why a tool's or a script's run failed: its code, and what the platform kept of it.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
pub struct Failure {
    pub code: String,
    pub parameters: Value,
}

/// The interface tree an approval is shown in.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
pub struct Tree {
    #[serde(default)]
    #[schemars(required)]
    pub id: String,
    pub version: u32,
    pub root: Node,
}

/// A part of an interface tree.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, JsonSchema)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Node {
    /// Several calls that wait together, each an effect of its children, answered once.
    List {
        #[serde(default)]
        #[schemars(required)]
        id: String,
        /// Which list it is, of how many.
        number: u32,
        of: u32,
        /// How many calls it holds, and how many every list of them holds together.
        count: u32,
        total_count: u32,
        children: Vec<Node>,
    },
    /// The call that waits, with what it sends in its children.
    Effect {
        #[serde(default)]
        #[schemars(required)]
        id: String,
        #[serde(default)]
        #[schemars(required)]
        tool: String,
        connector: String,
        host: String,
        method: String,
        path: String,
        /// Whether it changes something outside, rather than only reading.
        #[serde(default)]
        #[schemars(required)]
        write: bool,
        #[serde(default)]
        #[schemars(required)]
        children: Vec<Node>,
    },
    /// A value the call sends, and where it travels.
    Fact {
        #[serde(default)]
        #[schemars(required)]
        id: String,
        name: String,
        #[serde(rename = "in")]
        travels: String,
        value: Value,
    },
    /// Words shown with it.
    Text {
        #[serde(default)]
        #[schemars(required)]
        id: String,
        text: String,
    },
    /// What a person may answer, `approve` or `reject`.
    Action { action: String, id: String },
    /// A part this version of `aikuora` does not know.
    #[serde(other)]
    Unknown,
}

/// The external call an approval would let leave, with every value it sends.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Effect {
    pub connector: String,
    pub host: String,
    /// The method, the path with its values, and the body when it has one.
    pub call: String,
    /// The tree's node that approves it, and the one that rejects it.
    approve: String,
    reject: String,
}

impl Effect {
    /// The answer to this call as `tree` shows it.
    pub fn reply(&self, tree: &Tree, approved: bool) -> Reply {
        let node = if approved {
            &self.approve
        } else {
            &self.reject
        };
        Reply {
            tree_version: tree.version,
            node: node.clone(),
            taken_out: None,
        }
    }

    /// The line it is shown as.
    pub fn words(&self) -> String {
        format!("waits: {} (host {})\n", self.call, self.host)
    }
}

impl Tree {
    /// The call this tree asks about; `None` for a tree this version of `aikuora` cannot show
    /// whole, which must then not be answered here.
    pub fn effect(&self) -> Option<Effect> {
        let Node::Effect {
            connector,
            host,
            method,
            path,
            children,
            ..
        } = &self.root
        else {
            return None;
        };
        if children.contains(&Node::Unknown) {
            return None;
        }
        Some(Effect {
            connector: connector.clone(),
            host: host.clone(),
            call: call(method, path, children),
            approve: action(children, "approve")?,
            reject: action(children, "reject")?,
        })
    }
}

/// The id of the node of `children` that answers `wanted`.
fn action(children: &[Node], wanted: &str) -> Option<String> {
    children.iter().find_map(|node| match node {
        Node::Action { action, id } if action == wanted => Some(id.clone()),
        _ => None,
    })
}

/// The call as it leaves: each fact in the path, the query or the body, where it travels.
fn call(method: &str, path: &str, children: &[Node]) -> String {
    let mut path = path.to_owned();
    let mut query = Vec::new();
    let mut body = Map::new();
    for node in children {
        let Node::Fact {
            name,
            travels,
            value,
            ..
        } = node
        else {
            continue;
        };
        match travels.as_str() {
            "path" => path = path.replace(&format!("{{{name}}}"), &encoded(value)),
            "query" => query.push(format!("{name}={}", encoded(value))),
            _ => {
                body.insert(name.clone(), value.clone());
            }
        }
    }
    if !query.is_empty() {
        path = format!("{path}?{}", query.join("&"));
    }
    if body.is_empty() {
        format!("{method} {path}")
    } else {
        format!("{method} {path} {}", Value::Object(body))
    }
}

/// A value as it travels in a path or a query: a string without its quotes, anything else as JSON,
/// percent-encoded, so no part of a value reads as another part of the call.
fn encoded(value: &Value) -> String {
    let text = value
        .as_str()
        .map_or_else(|| value.to_string(), str::to_owned);
    let mut encoded = String::new();
    for byte in text.bytes() {
        if byte.is_ascii_alphanumeric() || b"-._~".contains(&byte) {
            encoded.push(char::from(byte));
        } else {
            let _ = write!(encoded, "%{byte:02X}");
        }
    }
    encoded
}

/// `text` with every line after its first one set in, so none of them reads as a line of the run's
/// own, such as a call that waits.
fn set_in(text: &str) -> String {
    text.lines().collect::<Vec<_>>().join("\n       ")
}

/// The lines an event is shown as. Only an agent's words lose their marks: what a call sends, and the
/// words shown with it, stay as they are.
pub fn shown(event: &Event) -> String {
    match event {
        Event::Message { text } => format!("you: {}\n", set_in(text)),
        Event::Answer { text, finish, .. } => answer(text, finish),
        Event::AttemptDropped { session_step } => {
            format!("model: attempt {session_step} was dropped; asking again\n")
        }
        Event::ToolCall { tool, input, .. } => format!("tool: {tool} {input}\n"),
        Event::ToolWaiting { tree, .. } => waiting(tree),
        Event::ToolResult(ended) | Event::ScriptEnded(ended) => result(event, ended),
        Event::Script { text, .. } => format!("script:\n       {}\n", set_in(text)),
        Event::TreeRefused { error, .. } => format!("screen refused{}\n", failure(error)),
        Event::TurnEnded { reason, code } => turn_ended(reason, code.as_deref()),
        Event::Unknown => "an event this version of aikuora cannot show; update aikuora\n".into(),
    }
}

/// Why a turn ended, with the provider's code when it failed for one.
fn turn_ended(reason: &str, code: Option<&str>) -> String {
    match code {
        Some(code) => format!("turn ended: {reason}, {code}\n"),
        None => format!("turn ended: {reason}\n"),
    }
}

/// A model's answer; one that only chose tools says nothing.
fn answer(text: &str, finish: &str) -> String {
    if text.is_empty() {
        format!("agent: (no words; finish: {finish})\n")
    } else {
        format!("agent: {}\n", set_in(&unmarked(text)))
    }
}

/// The exact call a tool waits to make, under the words the platform shows with it.
fn waiting(tree: &Tree) -> String {
    if let Some(list) = tree.list() {
        return list.words();
    }
    let Some(effect) = tree.effect() else {
        return "a call waits that this version of aikuora cannot show; update aikuora\n".into();
    };
    let mut text = effect.words();
    if let Node::Effect { children, .. } = &tree.root {
        for node in children {
            if let Node::Text { text: words, .. } = node {
                let _ = writeln!(text, "       {}", set_in(words));
            }
        }
    }
    text
}

/// How a tool or a script ended, which `event` tells.
fn result(event: &Event, ended: &Ended) -> String {
    let script = matches!(event, Event::ScriptEnded(_));
    let what = if script { "script" } else { "tool" };
    let state = &ended.state;
    match (&ended.output, &ended.error) {
        (_, Some(error)) => format!("{what} {state}{}\n", failure(error)),
        (Some(output), None) => format!("{what} {state}: {output}\n"),
        (None, None) => format!("{what} {state}\n"),
    }
}

/// Why something failed: its code, and what the platform kept of it, if anything.
fn failure(Failure { code, parameters }: &Failure) -> String {
    if is_empty(parameters) {
        format!(": {code}")
    } else {
        format!(": {code} {parameters}")
    }
}

fn is_empty(parameters: &Value) -> bool {
    parameters.is_null() || parameters.as_object().is_some_and(Map::is_empty)
}

#[cfg(test)]
mod tests;
