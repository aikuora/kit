//! What a program that runs this command and the command say to each other: JSON-RPC 2.0, one message
//! per line. What happens goes out as notifications; what a person does comes in as requests, each
//! with its result or its reason. `contracts/command.schema.json` is generated from these types.

use std::fmt;

use schemars::{JsonSchema, Schema, SchemaGenerator};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use super::News;

/// The versions of the exchange this command speaks. Within one, messages only grow.
const VERSIONS: [u32; 1] = [1];
/// The largest key taken.
const KEY_MAX_BYTES: usize = 4096;
/// The methods a program may ask for.
const METHODS: [&str; 6] = ["initialize", "say", "answer", "key", "offer", "stop"];

/// The version of JSON-RPC every message names.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
pub enum JsonRpc {
    #[serde(rename = "2.0")]
    Two,
}

/// What a request is answered by, which its program chooses.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(untagged)]
pub enum Id {
    Number(i64),
    Text(String),
}

/// What a program asks for.
#[derive(Debug, PartialEq, Eq, Deserialize, JsonSchema)]
#[serde(tag = "method", content = "params", rename_all = "snake_case")]
pub enum Request {
    /// The first request, with every version of these messages the program speaks. Nothing starts, and
    /// nothing else is taken, until it is accepted. Its result is `Welcome`.
    Initialize { versions: Vec<u32> },
    /// A message to the agent messages go to, or to `agent` from now on, in a new session. Its result
    /// is `Said`.
    Say {
        text: String,
        #[serde(default)]
        agent: Option<String>,
    },
    /// A person's answer to the question that waits with this id. Its result is `Answered`.
    Answer { question: String, approve: bool },
    /// The real key of a connector, or of a kind of model provider. Its calls then go to its real
    /// address, and may cost money. Its result is `Keyed`.
    Key {
        name: String,
        #[schemars(with = "String", length(min = 1, max = KEY_MAX_BYTES))]
        key: Key,
    },
    /// Sends every question that waits again. Its result is `Offered`.
    Offer {},
    /// Stops the engine and keeps its data. Its result is `Done`, once it stopped.
    Stop {},
}

/// A key a person entered, which never prints itself.
#[derive(PartialEq, Eq, Deserialize)]
#[serde(try_from = "String")]
pub struct Key(String);

impl Key {
    /// The key, for whoever seals it.
    pub fn expose(self) -> String {
        self.0
    }
}

impl TryFrom<String> for Key {
    type Error = &'static str;

    fn try_from(key: String) -> Result<Self, Self::Error> {
        let trimmed = key.trim();
        let fits = !trimmed.is_empty() && trimmed.len() <= KEY_MAX_BYTES;
        if fits && !trimmed.chars().any(char::is_control) {
            Ok(Self(trimmed.to_owned()))
        } else {
            Err("not a key")
        }
    }
}

impl fmt::Debug for Key {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str("Key(hidden)")
    }
}

/// What a request gives.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(untagged)]
pub enum Answer {
    Welcome(Welcome),
    Said(Said),
    Answered(Answered),
    Keyed(Keyed),
    Offered(Offered),
    Done(Done),
}

/// The exchange both sides speak from now on.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Welcome {
    /// The version of these messages.
    pub version: u32,
    /// The version of `aikuora`.
    pub command: String,
    /// The mark of a coding agent in this command's environment. With one, no answer and no key is
    /// taken: only a person gives them.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub agent: Option<String>,
}

/// The session a message went to.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Said {
    pub session: String,
}

/// What a question was answered.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Answered {
    pub approved: bool,
}

/// Where the calls of what a key was entered for go from now on, in words.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Keyed {
    pub goes: String,
}

/// The ids of the questions that wait, each sent again before this.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Offered {
    pub questions: Vec<String>,
}

/// It was done.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Done {}

/// Why a request was not done.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Refusal {
    /// `-32700`, no JSON; `-32600`, no request; `-32601`, no such method; `-32602`, params that do not
    /// fit; `-32000`, it failed; `-32001`, no version in common; `-32002`, `initialize` comes first,
    /// and once; `-32003`, only a person may do it; `-32004`, that question does not wait.
    pub code: i32,
    pub message: String,
    /// The versions each side speaks, when they have none in common.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub data: Option<Versions>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Versions {
    pub command: Vec<u32>,
    pub program: Vec<u32>,
}

impl Refusal {
    fn new(code: i32, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
            data: None,
        }
    }

    fn not_a_request() -> Self {
        Self::new(
            -32600,
            "this is not a JSON-RPC 2.0 request, one object with jsonrpc, id, method and params",
        )
    }

    /// The line is longer than a message may be.
    pub fn too_long(most: usize) -> Self {
        Self::new(-32600, format!("a message has at most {most} bytes"))
    }

    pub fn failed(reason: impl Into<String>) -> Self {
        Self::new(-32000, reason)
    }

    fn no_common_version(program: Vec<u32>) -> Self {
        let (newest, asked) = (VERSIONS.iter().max(), program.iter().max());
        let which = if asked > newest {
            "newer than this aikuora: update aikuora"
        } else {
            "older than this aikuora: update the program that runs it"
        };
        Self {
            data: Some(Versions {
                command: VERSIONS.to_vec(),
                program,
            }),
            ..Self::new(-32001, format!("this program was made for a mode {which}"))
        }
    }

    /// A coding agent, whose `mark` is in the environment, may not answer nor enter a key.
    pub fn only_a_person(mark: &str) -> Self {
        Self::new(
            -32003,
            format!(
                "only a person answers and enters keys, and a coding agent started this run: {mark} is set in its environment"
            ),
        )
    }

    pub fn not_waiting() -> Self {
        Self::new(-32004, "no question with this id waits for an answer")
    }
}

impl From<anyhow::Error> for Refusal {
    fn from(error: anyhow::Error) -> Self {
        Self::failed(error.to_string())
    }
}

/// Something that happened.
#[derive(Serialize, JsonSchema)]
pub struct Notice<'a> {
    pub jsonrpc: JsonRpc,
    #[serde(flatten)]
    pub news: &'a News,
}

/// The schema of an `id` that is always there and may be null.
fn id_or_none(generator: &mut SchemaGenerator) -> Schema {
    Option::<Id>::json_schema(generator)
}

/// What became of the request `id`.
#[derive(Serialize, JsonSchema)]
pub struct Response {
    pub jsonrpc: JsonRpc,
    /// None when what was received had none that could be read.
    #[schemars(schema_with = "id_or_none")]
    pub id: Option<Id>,
    #[serde(flatten)]
    pub outcome: Outcome,
}

#[derive(Debug, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum Outcome {
    Result(Answer),
    Error(Refusal),
}

impl Response {
    pub fn new(id: Option<Id>, outcome: Result<Answer, Refusal>) -> Self {
        Self {
            jsonrpc: JsonRpc::Two,
            id,
            outcome: outcome.map_or_else(Outcome::Error, Outcome::Result),
        }
    }
}

/// `message` as one line, its end included. Whatever some reader takes for the end of a line is
/// written as its code.
pub fn line(message: &impl Serialize) -> serde_json::Result<String> {
    let mut line = serde_json::to_string(message)?;
    for end in ['\u{85}', '\u{2028}', '\u{2029}'] {
        if line.contains(end) {
            line = line.replace(end, &format!("\\u{:04x}", u32::from(end)));
        }
    }
    line.push('\n');
    Ok(line)
}

/// What a line of the program's meant.
#[derive(Debug, PartialEq, Eq)]
pub enum Heard {
    /// Both sides agreed on a version, which this answers.
    Agreed(Id, Welcome),
    Asked(Id, Request),
    Stop(Id),
    /// It was refused already, and only has to be told so.
    Refused(Option<Id>, Refusal),
    /// It asks for no answer, so it is not obeyed.
    Nothing,
}

/// The exchange with one program, from its first line.
pub struct Exchange {
    command: &'static str,
    agent: Option<&'static str>,
    agreed: bool,
}

/// A message as it comes, before its method is known.
#[derive(Deserialize)]
struct Received {
    #[serde(rename = "jsonrpc")]
    _version: JsonRpc,
    #[serde(default)]
    id: Option<Id>,
    method: String,
    #[serde(default)]
    params: Option<Value>,
}

impl Exchange {
    /// With `command`, this command's version, and the mark of the coding `agent` that runs it.
    pub fn new(command: &'static str, agent: Option<&'static str>) -> Self {
        Self {
            command,
            agent,
            agreed: false,
        }
    }

    /// What `line` means now. No refusal repeats any of it, since it may hold a key.
    pub fn hear(&mut self, line: &[u8]) -> Heard {
        if line.trim_ascii().is_empty() {
            return Heard::Nothing;
        }
        let Ok(value) = serde_json::from_slice::<Value>(line) else {
            return Heard::Refused(None, Refusal::new(-32700, "this is not JSON"));
        };
        let id = value.get("id").cloned();
        let id = id.and_then(|id| serde_json::from_value(id).ok());
        let Ok(received) = serde_json::from_value::<Received>(value) else {
            return Heard::Refused(id, Refusal::not_a_request());
        };
        let Some(id) = received.id else {
            return Heard::Nothing;
        };
        match request(&received.method, received.params) {
            Ok(request) => self.take(id, request),
            Err(refusal) => Heard::Refused(Some(id), refusal),
        }
    }

    fn take(&mut self, id: Id, request: Request) -> Heard {
        match request {
            Request::Initialize { versions } if !self.agreed => self.agree(id, versions),
            Request::Initialize { .. } => {
                let refusal = Refusal::new(-32002, "initialize was accepted already");
                Heard::Refused(Some(id), refusal)
            }
            _ if !self.agreed => {
                let refusal = Refusal::new(-32002, "the first request is initialize");
                Heard::Refused(Some(id), refusal)
            }
            Request::Stop {} => Heard::Stop(id),
            request => Heard::Asked(id, request),
        }
    }

    /// Agrees on the newest version both sides speak.
    fn agree(&mut self, id: Id, program: Vec<u32>) -> Heard {
        let common = VERSIONS.iter().filter(|version| program.contains(version));
        let Some(version) = common.max() else {
            return Heard::Refused(Some(id), Refusal::no_common_version(program));
        };
        self.agreed = true;
        let welcome = Welcome {
            version: *version,
            command: self.command.to_owned(),
            agent: self.agent.map(str::to_owned),
        };
        Heard::Agreed(id, welcome)
    }
}

/// The request `method` with `params`, which may be left out when it takes none.
fn request(method: &str, params: Option<Value>) -> Result<Request, Refusal> {
    if !METHODS.contains(&method) {
        return Err(Refusal::new(-32601, "there is no such method"));
    }
    let unfit = || Refusal::new(-32602, format!("the params do not fit {method}"));
    let params = params.unwrap_or_else(|| json!({}));
    if !params.is_object() {
        return Err(unfit());
    }
    serde_json::from_value(json!({"method": method, "params": params})).map_err(|_| unfit())
}

#[cfg(test)]
mod tests;
