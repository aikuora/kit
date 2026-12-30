//! What the terminal asks and what a line typed in it means: an answer while something is asked, a
//! command when it is one of its own, and a message to the agent otherwise.

use std::collections::VecDeque;

use crate::govern::Waiting;
use crate::talk::{Effect, Tree};

/// Something only the developer decides.
#[derive(Debug, Clone, PartialEq)]
pub enum Question {
    /// What a version may do from now on.
    Changes(Waiting),
    /// One call that waits to leave.
    Call {
        id: String,
        approval: String,
        tree: Box<Tree>,
        effect: Effect,
    },
}

/// What a line asks for.
#[derive(Debug, PartialEq)]
pub enum Order {
    Decide(Box<Question>, bool),
    Say(String),
    /// Show what waits for approval again.
    Offer,
    /// Talk to this agent, or list them all.
    Agent(Option<String>),
    Help,
    /// The line does not answer what is asked, which is asked again.
    Unclear,
    Nothing,
}

/// The questions not answered yet, the oldest asked first.
#[derive(Debug, Default)]
pub struct Desk {
    asked: VecDeque<Question>,
}

impl Question {
    /// What an answer names it by: the version's id, or that of a call and where it goes.
    pub fn id(&self) -> &str {
        match self {
            Self::Changes(waiting) => &waiting.version_id,
            Self::Call { id, .. } => id,
        }
    }
}

impl Desk {
    /// Asks `question` after those before it; the id of the one it replaces. A version's changes
    /// replace an older version's, which the platform would refuse to approve.
    pub fn ask(&mut self, question: Question) -> Option<String> {
        let replaced = match question {
            Question::Changes(_) => self.settle_changes(),
            Question::Call { .. } => Vec::new(),
        };
        let id = question.id().to_owned();
        self.asked.push_back(question);
        replaced.into_iter().find(|replaced| *replaced != id)
    }

    /// The calls that waited were settled, here or elsewhere, or have to be asked about anew; their
    /// ids.
    pub fn settle_calls(&mut self) -> Vec<String> {
        self.drop_where(|asked| matches!(asked, Question::Call { .. }))
    }

    /// Nothing a version may newly do waits any more; the id of the question that asked.
    pub fn settle_changes(&mut self) -> Vec<String> {
        self.drop_where(|asked| matches!(asked, Question::Changes(_)))
    }

    /// Drops the questions `settled` tells; their ids.
    fn drop_where(&mut self, settled: impl Fn(&Question) -> bool) -> Vec<String> {
        let dropped = self.asked.iter().filter(|asked| settled(asked));
        let dropped = dropped.map(|asked| asked.id().to_owned()).collect();
        self.asked.retain(|asked| !settled(asked));
        dropped
    }

    /// The ids of the questions that wait, the oldest first.
    pub fn waiting(&self) -> Vec<String> {
        self.asked
            .iter()
            .map(|asked| asked.id().to_owned())
            .collect()
    }

    /// Takes the question `id`, to be decided; `None` when it does not wait.
    pub fn take(&mut self, id: &str) -> Option<Question> {
        let at = self.asked.iter().position(|asked| asked.id() == id)?;
        self.asked.remove(at)
    }

    /// The call that is asked about now.
    pub fn call(&self) -> Option<&Effect> {
        match self.asked.front() {
            Some(Question::Call { effect, .. }) => Some(effect),
            _ => None,
        }
    }

    /// The words that ask the oldest question.
    pub fn prompt(&self) -> Option<&'static str> {
        self.asked.front().map(|question| match question {
            Question::Changes(_) => "Approve these changes? [y/N] ",
            Question::Call { .. } => "Approve this call? [y/N] ",
        })
    }

    /// What `line` means now: an empty answer is no, as `[y/N]` says.
    pub fn read(&mut self, line: &str) -> Order {
        let line = line.trim();
        if self.asked.is_empty() {
            return command(line);
        }
        let approved = match line.to_lowercase().as_str() {
            "y" | "yes" => true,
            "" | "n" | "no" => false,
            _ => return Order::Unclear,
        };
        self.asked.pop_front().map_or(Order::Nothing, |question| {
            Order::Decide(Box::new(question), approved)
        })
    }
}

fn command(line: &str) -> Order {
    let mut words = line.split_whitespace();
    match words.next() {
        None => Order::Nothing,
        Some("/approve") => Order::Offer,
        Some("/agent") => Order::Agent(words.next().map(str::to_owned)),
        Some("/help") => Order::Help,
        // Any other `/` line too: the test model takes `/<tool> {json}` as a call to make.
        Some(_) => Order::Say(line.to_owned()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn changes(version: u32) -> Question {
        Question::Changes(Waiting {
            version_id: format!("version-{version}"),
            version,
            manifest_hash: "0".repeat(64),
            changes: Vec::new(),
            tools: Vec::new(),
        })
    }

    #[test]
    fn only_a_clear_yes_approves() {
        for (line, meant) in [
            ("y", Some(true)),
            (" YES ", Some(true)),
            ("", Some(false)),
            ("n", Some(false)),
            ("yes please", None),
            ("save my record", None),
        ] {
            let mut desk = Desk::default();
            desk.ask(changes(1));
            let expected = meant.map_or(Order::Unclear, |approved| {
                Order::Decide(Box::new(changes(1)), approved)
            });
            assert_eq!(desk.read(line), expected, "{line}");
            assert_eq!(desk.prompt().is_some(), meant.is_none(), "{line}");
        }
    }

    #[test]
    fn a_newer_versions_changes_replace_an_older_ones() {
        let mut desk = Desk::default();
        assert_eq!(desk.ask(changes(1)), None);
        assert_eq!(desk.ask(changes(2)).as_deref(), Some("version-1"));
        assert_eq!(desk.ask(changes(2)), None, "asked again, not replaced");
        assert_eq!(desk.read("y"), Order::Decide(Box::new(changes(2)), true));
        assert_eq!(desk.prompt(), None);
    }

    #[test]
    fn a_question_is_answered_by_its_id_in_any_order_and_once() {
        let call = |id: &str| -> Question {
            let tree = serde_json::json!({"version": 1, "root": {
                "kind": "effect", "connector": "records", "host": "records.example",
                "method": "POST", "path": "/records", "children": [
                    {"kind": "action", "id": "yes", "action": "approve"},
                    {"kind": "action", "id": "no", "action": "reject"}]}});
            let tree: Box<Tree> = serde_json::from_value(tree).unwrap();
            let effect = tree.effect().unwrap();
            Question::Call {
                id: id.to_owned(),
                approval: id.to_owned(),
                tree,
                effect,
            }
        };
        let mut desk = Desk::default();
        for question in [changes(1), call("a"), call("b")] {
            desk.ask(question);
        }
        assert_eq!(desk.waiting(), ["version-1", "a", "b"]);
        assert_eq!(desk.take("b"), Some(call("b")));
        assert_eq!(desk.take("b"), None);
        assert_eq!(desk.take("gone"), None);
        assert_eq!(desk.settle_calls(), ["a"]);
        assert_eq!(desk.waiting(), ["version-1"]);
    }

    #[test]
    fn a_line_with_nothing_asked_is_a_message_unless_it_is_a_command() {
        let mut desk = Desk::default();
        for (line, order) in [
            ("save it", Order::Say("save it".to_owned())),
            ("yes", Order::Say("yes".to_owned())),
            ("/approve", Order::Offer),
            ("/agent", Order::Agent(None)),
            ("/agent helper", Order::Agent(Some("helper".to_owned()))),
            ("/help", Order::Help),
            (
                r#"/save {"text":"a"}"#,
                Order::Say(r#"/save {"text":"a"}"#.to_owned()),
            ),
            ("  ", Order::Nothing),
        ] {
            assert_eq!(desk.read(line), order);
        }
    }
}
