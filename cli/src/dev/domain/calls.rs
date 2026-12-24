//! The calls that wait for a person in the terminal's own sessions, each with its session: the
//! terminal may have left it for another agent's.

use crate::talk::Event;

#[derive(Debug, Default)]
pub struct Calls {
    waiting: Vec<(String, Event)>,
}

impl Calls {
    /// The call `event` tells of waits in `session`.
    pub fn wait(&mut self, session: &str, event: &Event) {
        self.waiting.push((session.to_owned(), event.clone()));
    }

    /// Every call that waits, the oldest first.
    pub fn all(&self) -> Vec<Event> {
        self.waiting
            .iter()
            .map(|(_, event)| event.clone())
            .collect()
    }

    /// The call of `approval` was answered; the session whose run goes on.
    pub fn answered(&mut self, approval: &str) -> Option<String> {
        let of = |event: &Event| matches!(event, Event::ToolWaiting { approval_id, .. } if approval_id == approval);
        let at = self.waiting.iter().position(|(_, event)| of(event))?;
        Some(self.waiting.remove(at).0)
    }

    /// The calls of `session` were settled, here or elsewhere; whether any waited.
    pub fn settled(&mut self, session: &str) -> bool {
        let before = self.waiting.len();
        self.waiting.retain(|(waited, _)| waited != session);
        self.waiting.len() < before
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    #[test]
    fn a_calls_answer_or_end_leaves_the_calls_of_another_session() {
        let call = |approval: &str| -> Event {
            serde_json::from_value(json!({
                "type": "tool_waiting", "tool_call_id": "1", "approval_id": approval,
                "tree": {"version": 1, "root": {"kind": "group", "id": "root", "children": []}}
            }))
            .unwrap()
        };
        let mut calls = Calls::default();
        calls.wait("left", &call("a"));
        calls.wait("current", &call("b"));
        assert_eq!(calls.answered("a").as_deref(), Some("left"));
        assert_eq!(calls.answered("a"), None);
        assert_eq!(calls.all(), [call("b")]);
        assert!(!calls.settled("left"));
        assert!(calls.settled("current"));
        assert_eq!(calls.all(), []);
    }
}
