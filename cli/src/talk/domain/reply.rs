//! What a person answers to a call, or to a list of them.

use serde::Serialize;

/// What answers an approval, as the platform API takes it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Reply {
    pub tree_version: u32,
    /// The tree's node that approves or rejects it.
    pub node: String,
    /// The calls taken out of a list, by their nodes; said only of one that is approved.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub taken_out: Option<Vec<String>>,
}
