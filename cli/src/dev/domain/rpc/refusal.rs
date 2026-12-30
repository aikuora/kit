//! Why a request of the program that runs the command was not done.

use schemars::JsonSchema;
use serde::Serialize;

use super::VERSIONS;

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
    pub(super) fn new(code: i32, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
            data: None,
        }
    }

    pub(super) fn not_a_request() -> Self {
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

    pub(super) fn no_common_version(program: Vec<u32>) -> Self {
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

    /// The answer does not fit the question, for this `reason`.
    pub fn unfit(reason: &str) -> Self {
        Self::new(-32602, reason)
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
