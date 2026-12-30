//! The coding agent that started this run, told by the environment.

use super::super::domain::coding_agent;

/// The mark of a coding agent in this command's environment, if one is there.
pub fn coding_agent_here() -> Option<&'static str> {
    coding_agent(|mark| std::env::var_os(mark).is_some_and(|value| !value.is_empty()))
}
