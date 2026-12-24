//! Which sessions a local run reads: every one the engine's feed names, until its turn ends, so a
//! run is shown whole whoever started it.

use std::collections::BTreeMap;

use crate::talk::{Event, Kept};

/// What a session that is read is doing.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Turn {
    /// The feed named it, and nothing of it was read since.
    Named,
    Running,
    /// A call of it waits for a person, so nothing of it is running.
    Waiting,
}

/// The sessions with something left to read.
#[derive(Debug, Default)]
pub struct Following {
    open: BTreeMap<String, Turn>,
}

impl Following {
    /// The feed named this session, or a message was just sent in it: it kept something, or will.
    pub fn wake(&mut self, session: &str) {
        self.open.entry(session.to_owned()).or_insert(Turn::Named);
    }

    pub fn open(&self) -> Vec<String> {
        self.open.keys().cloned().collect()
    }

    pub fn follows(&self, session: &str) -> bool {
        self.open.contains_key(session)
    }

    /// Takes in what `session` kept since it was last read: it is read again until its turn ends.
    /// The feed may name a session after its turn was read whole, which then has nothing new.
    pub fn read(&mut self, session: &str, kept: &[Kept]) {
        let turn = match kept.last().map(|last| &last.event) {
            Some(Event::TurnEnded { .. }) => None,
            Some(Event::ToolWaiting { .. }) => Some(Turn::Waiting),
            Some(_) => Some(Turn::Running),
            None => self.open.get(session).copied(),
        };
        match turn {
            None | Some(Turn::Named) => self.open.remove(session),
            Some(turn) => self.open.insert(session.to_owned(), turn),
        };
    }

    /// The call that waited in `session` was answered, so its run goes on.
    pub fn go_on(&mut self, session: &str) {
        self.open.insert(session.to_owned(), Turn::Running);
    }

    /// Whether a run may be calling something now.
    pub fn running(&self) -> bool {
        self.open.values().any(|turn| *turn != Turn::Waiting)
    }

    /// The session is someone else's, or gone.
    pub fn leave(&mut self, session: &str) {
        self.open.remove(session);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_session_is_followed_until_its_turn_ends() {
        let kept = |event: serde_json::Value| -> Kept {
            serde_json::from_value(serde_json::json!({"seq": 1, "event": event})).unwrap()
        };
        let message = kept(serde_json::json!({"type": "message", "text": "hi"}));
        let waiting = kept(serde_json::json!({
            "type": "tool_waiting", "tool_call_id": "1", "approval_id": "a",
            "tree": {"version": 1, "root": {"kind": "group", "id": "root", "children": []}}
        }));
        let ended = kept(serde_json::json!({"type": "turn_ended", "reason": "answered"}));
        let mut following = Following::default();
        following.wake("one");
        following.read("one", std::slice::from_ref(&message));
        following.read("one", &[]);
        assert!(following.follows("one") && following.running());
        following.read("one", &[waiting]);
        assert!(following.follows("one") && !following.running());
        following.read("one", &[]);
        assert!(following.follows("one"), "its call still waits");
        following.go_on("one");
        following.read("one", &[]);
        assert!(
            following.running(),
            "answered, and nothing new was read yet"
        );
        following.read("one", &[message, ended]);
        assert!(!following.follows("one"));
        following.wake("one");
        following.read("one", &[]);
        assert!(!following.follows("one"), "named late, with nothing new");
    }
}
