//! The coding agents that may start a run, told by what they leave in the environment of what they run.

/// The variables coding agents set for the commands they run. Those that a person's own terminal
/// may also hold, such as an editor's, are not here: they would keep a person from answering.
const MARKS: [&str; 12] = [
    "AI_AGENT",
    "ANTIGRAVITY_AGENT",
    "AUGMENT_AGENT",
    "CLAUDECODE",
    "CODEX_CI",
    "CODEX_SANDBOX",
    "CODEX_THREAD_ID",
    "COPILOT_AGENT_SESSION_ID",
    "COPILOT_CLI",
    "CURSOR_AGENT",
    "GEMINI_CLI",
    "OPENCODE",
];

/// The first mark of a coding agent that `set` finds. It is a sign and no wall: an agent can take
/// it away.
pub fn coding_agent(set: impl Fn(&str) -> bool) -> Option<&'static str> {
    MARKS.into_iter().find(|mark| set(mark))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_run_with_an_agents_mark_is_an_agents() {
        assert_eq!(
            coding_agent(|name| name == "GEMINI_CLI"),
            Some("GEMINI_CLI")
        );
        assert_eq!(coding_agent(|name| name == "TERM"), None);
    }
}
