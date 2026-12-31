//! The calls that wait for a person in the terminal's own sessions, each with its session: the
//! terminal may have left it for another agent's.

use crate::talk::{Event, Kept};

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

    /// The session `approval` waits in.
    pub fn session(&self, approval: &str) -> Option<String> {
        self.of(approval).map(|(session, _)| session)
    }

    /// The call or the list of `approval` was approved; the session whose run goes on, once no other list
    /// of the same script waits.
    pub fn approved(&mut self, approval: &str) -> Option<String> {
        let (session, call) = self.of(approval)?;
        self.waiting
            .retain(|(_, event)| names(event).is_none_or(|(_, id)| id != approval));
        let mut left = self.waiting.iter();
        let waits = left.any(|each| is_of(each, &session, &call));
        (!waits).then_some(session)
    }

    /// The call or the list of `approval` was rejected, which ends the tool or the script that asked; its
    /// session, and every approval of it that waited, this one included.
    pub fn rejected(&mut self, approval: &str) -> Option<(String, Vec<String>)> {
        let (session, call) = self.of(approval)?;
        let waiting = std::mem::take(&mut self.waiting).into_iter();
        let (ended, left) = waiting.partition(|each| is_of(each, &session, &call));
        self.waiting = left;
        let approvals = ended.iter().filter_map(|(_, event)| names(event));
        let approvals = approvals.map(|(_, id)| id.to_owned()).collect();
        Some((session, approvals))
    }

    /// The session of `approval`, and the tool call or the script of it that asked.
    fn of(&self, approval: &str) -> Option<(String, String)> {
        self.waiting.iter().find_map(|(session, event)| {
            let (call, _) = names(event).filter(|(_, id)| *id == approval)?;
            Some((session.clone(), call.to_owned()))
        })
    }

    /// The calls of `session` were settled, here or elsewhere; whether any waited.
    pub fn settled(&mut self, session: &str) -> bool {
        let before = self.waiting.len();
        self.waiting.retain(|(waited, _)| waited != session);
        self.waiting.len() < before
    }
}

/// The tool call or the script a wait is of, and its approval.
fn names(event: &Event) -> Option<(&str, &str)> {
    match event {
        Event::ToolWaiting {
            tool_call_id,
            approval_id,
            ..
        } => Some((tool_call_id, approval_id)),
        _ => None,
    }
}

fn is_of((session, event): &(String, Event), wanted: &str, call: &str) -> bool {
    session == wanted && names(event).is_some_and(|(of, _)| of == call)
}

/// What came to wait in the turn that is open at the end of `kept`, in order: with several lists, each has
/// its own.
pub fn unsettled(kept: Vec<Kept>) -> Vec<Kept> {
    let ended = |each: &Kept| matches!(each.event, Event::TurnEnded { .. });
    let open = kept.iter().rposition(ended).map_or(0, |at| at + 1);
    let mut open: Vec<Kept> = kept.into_iter().skip(open).collect();
    open.retain(|each| matches!(each.event, Event::ToolWaiting { .. }));
    open
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    fn waits(approval: &str, call: &str) -> Event {
        serde_json::from_value(json!({
            "type": "tool_waiting", "tool_call_id": call, "approval_id": approval,
            "tree": {"version": 1, "root": {"kind": "group", "id": "root", "children": []}}
        }))
        .unwrap()
    }

    #[test]
    fn a_rejected_list_settles_the_others_of_its_script() {
        let mut calls = Calls::default();
        for (session, approval, call) in [
            ("one", "first", "script"),
            ("one", "second", "script"),
            ("one", "apart", "tool"),
            ("two", "other", "script"),
        ] {
            calls.wait(session, &waits(approval, call));
        }
        let (session, approvals) = calls.rejected("second").unwrap();
        assert_eq!(session, "one");
        assert_eq!(approvals, ["first", "second"]);
        assert_eq!(
            calls.all(),
            [waits("apart", "tool"), waits("other", "script")]
        );
        assert_eq!(calls.rejected("second"), None);
    }

    #[test]
    fn a_script_goes_on_once_its_last_list_is_approved() {
        let mut calls = Calls::default();
        for (approval, call) in [("first", "script"), ("second", "script"), ("apart", "tool")] {
            calls.wait("one", &waits(approval, call));
        }
        assert_eq!(calls.session("second").as_deref(), Some("one"));
        assert_eq!(calls.approved("first"), None);
        assert_eq!(calls.approved("second").as_deref(), Some("one"));
        assert_eq!(calls.all(), [waits("apart", "tool")]);
    }

    #[test]
    fn every_list_of_the_open_turn_is_found_again() {
        let event = |event| serde_json::from_value::<Event>(event).unwrap();
        let ended = event(json!({"type": "turn_ended", "reason": "answered"}));
        let script = event(json!({"type": "script", "tool_call_id": "script", "text": "x"}));
        let turn = [
            waits("before", "tool"),
            ended.clone(),
            script,
            waits("first", "script"),
        ];
        let mut kept: Vec<Kept> = (1..)
            .zip(turn.into_iter().chain([waits("second", "script")]))
            .map(|(seq, event)| Kept { seq, event })
            .collect();
        let seqs = |kept| {
            unsettled(kept)
                .iter()
                .map(|each| each.seq)
                .collect::<Vec<_>>()
        };
        assert_eq!(seqs(kept.clone()), [4, 5]);
        kept.push(Kept {
            seq: 6,
            event: ended,
        });
        assert_eq!(seqs(kept), Vec::<u64>::new());
    }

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
        assert_eq!(calls.approved("a").as_deref(), Some("left"));
        assert_eq!(calls.approved("a"), None);
        assert_eq!(calls.all(), [call("b")]);
        assert!(!calls.settled("left"));
        assert!(calls.settled("current"));
        assert_eq!(calls.all(), []);
    }
}
