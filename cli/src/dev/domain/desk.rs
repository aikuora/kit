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
        approval: String,
        tree: Tree,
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

impl Desk {
    /// Asks `question` after those before it. A version's changes replace an older version's, which
    /// the platform would refuse to approve.
    pub fn ask(&mut self, question: Question) {
        if let Question::Changes(_) = question {
            self.asked
                .retain(|asked| !matches!(asked, Question::Changes(_)));
        }
        self.asked.push_back(question);
    }

    /// The call that waited was settled, here or elsewhere, so it is asked about no more.
    pub fn settle_calls(&mut self) {
        self.asked
            .retain(|asked| matches!(asked, Question::Changes(_)));
    }

    /// The oldest call that waits for an answer.
    pub fn call(&self) -> Option<&Effect> {
        self.asked.iter().find_map(|asked| match asked {
            Question::Call { effect, .. } => Some(effect),
            Question::Changes(_) => None,
        })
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
        desk.ask(changes(1));
        desk.ask(changes(2));
        assert_eq!(desk.read("y"), Order::Decide(Box::new(changes(2)), true));
        assert_eq!(desk.prompt(), None);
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
