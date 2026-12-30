//! What the terminal asks and what a line typed in it means: an answer while something is asked, a
//! command when it is one of its own, and a message to the agent otherwise.

use std::collections::{BTreeMap, VecDeque};

use super::{Refusal, taking};
use crate::govern::Waiting;
use crate::talk::{Effect, List, Tree};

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
    /// Several calls that wait to leave, answered once.
    Calls {
        id: String,
        approval: String,
        list: Box<List>,
        /// Those taken out until now, by their ids in the list.
        out: Vec<String>,
    },
}

/// What a line asks for.
#[derive(Debug, PartialEq)]
pub enum Order {
    Decide(Box<Question>, bool),
    /// Calls were taken out of the list asked about, or put back, which is asked again.
    Taken,
    Say(String),
    /// Show what waits for approval again.
    Offer,
    /// Talk to this agent, or list them all.
    Agent(Option<String>),
    Help,
    /// The line does not answer what is asked, which is asked again.
    Unclear(&'static str),
    Nothing,
}

/// The questions not answered yet, the oldest asked first.
#[derive(Debug, Default)]
pub struct Desk {
    asked: VecDeque<Question>,
    /// What a person took out of each list, by its approval, kept when it is asked about anew.
    out: BTreeMap<String, Vec<String>>,
}

impl Question {
    /// What an answer names it by: the version's id, or that of a call, or a list, and where it goes.
    pub fn id(&self) -> &str {
        match self {
            Self::Changes(waiting) => &waiting.version_id,
            Self::Call { id, .. } | Self::Calls { id, .. } => id,
        }
    }

    /// The approval it asks about, when it is of calls.
    pub fn approval(&self) -> Option<&str> {
        match self {
            Self::Changes(_) => None,
            Self::Call { approval, .. } | Self::Calls { approval, .. } => Some(approval),
        }
    }

    /// What a person is told once their answer to it was taken.
    pub fn decided(&self, approved: bool) -> String {
        match self {
            Self::Changes(waiting) if approved => {
                format!("Approved: version {} may do this.\n", waiting.version)
            }
            Self::Changes(_) => {
                "Not approved: a tool that needs this is refused. /approve asks again.\n".to_owned()
            }
            Self::Call { .. } if approved => "Approved: it is sent.\n".to_owned(),
            Self::Call { .. } => "Rejected: nothing is sent.\n".to_owned(),
            Self::Calls { list, out, .. } if approved => {
                let count = list.calls.len();
                let sent = count.saturating_sub(out.len());
                format!("Approved: it sends {sent} of {count}, one after another.\n")
            }
            Self::Calls { list, .. } => {
                let count = list.calls.len();
                format!("Rejected: none of these {count} is sent, and what asked for them ends.\n")
            }
        }
    }

    /// Itself with the calls a program's answer takes out, `sent`, and whether that approves any: with
    /// every call taken out, it is a no. Only a list has calls to take out.
    fn answered(
        mut self,
        approve: bool,
        sent: Option<Vec<String>>,
    ) -> Result<(Self, bool), Refusal> {
        match &mut self {
            Self::Calls { list, out, .. } => {
                *out = taking::taken(list, approve, sent)?;
                let any = out.len() < list.calls.len();
                Ok((self, approve && any))
            }
            _ if sent.is_some() => Err(Refusal::unfit("only a list of calls takes taken_out")),
            _ => Ok((self, approve)),
        }
    }
}

impl Desk {
    /// Asks `question` after those before it; the id of the one it replaces. A version's changes
    /// replace an older version's, which the platform would refuse to approve.
    pub fn ask(&mut self, mut question: Question) -> Option<String> {
        if let Question::Calls { approval, out, .. } = &mut question
            && let Some(kept) = self.out.get(approval)
        {
            out.clone_from(kept);
        }
        let replaced = match question {
            Question::Changes(_) => self.settle_changes(),
            Question::Call { .. } | Question::Calls { .. } => Vec::new(),
        };
        let id = question.id().to_owned();
        self.asked.push_back(question);
        replaced.into_iter().find(|replaced| *replaced != id)
    }

    /// The calls that waited were settled, here or elsewhere, or have to be asked about anew; their
    /// ids.
    pub fn settle_calls(&mut self) -> Vec<String> {
        self.drop_where(|asked| asked.approval().is_some())
    }

    /// These approvals no longer wait; the ids of the questions that asked about them.
    pub fn settle(&mut self, approvals: &[String]) -> Vec<String> {
        for approval in approvals {
            self.out.remove(approval);
        }
        self.drop_where(|asked| {
            let approval = asked.approval();
            approval.is_some_and(|approval| approvals.iter().any(|each| each == approval))
        })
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

    /// Takes the question `id`, answered by a program that takes out the calls `sent`, and whether that
    /// approves it. One that does not wait, or an answer that does not fit it, is refused, and what waits
    /// goes on waiting.
    pub fn take(
        &mut self,
        id: &str,
        (approve, sent): (bool, Option<Vec<String>>),
    ) -> Result<(Question, bool), Refusal> {
        let mut asked = self.asked.iter();
        let at = asked.position(|asked| asked.id() == id);
        let at = at.ok_or_else(Refusal::not_waiting)?;
        let answered = self.asked[at].clone().answered(approve, sent)?;
        self.asked.remove(at);
        Ok(answered)
    }

    /// The lines of the call, or the list of them, that is asked about now.
    pub fn calls(&self) -> Option<String> {
        match self.asked.front()? {
            Question::Changes(_) => None,
            Question::Call { effect, .. } => Some(effect.words()),
            Question::Calls { list, .. } => Some(list.words()),
        }
    }

    /// The words that ask the oldest question.
    pub fn prompt(&self) -> Option<String> {
        self.asked.front().map(|question| match question {
            Question::Changes(_) => "Approve these changes? [y/N] ".to_owned(),
            Question::Call { .. } => "Approve this call? [y/N] ".to_owned(),
            Question::Calls { list, out, .. } => taking::prompt(list, out),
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
            _ => return self.take_out(line),
        };
        let Some(question) = self.asked.pop_front() else {
            return Order::Nothing;
        };
        // Nothing is left to approve once every call was taken out.
        let left = !matches!(&question, Question::Calls { list, out, .. } if out.len() == list.calls.len());
        Order::Decide(Box::new(question), approved && left)
    }

    /// Takes out of the list asked about the calls whose numbers `line` holds, or puts them back.
    fn take_out(&mut self, line: &str) -> Order {
        let Some(Question::Calls {
            approval,
            list,
            out,
            ..
        }) = self.asked.front_mut()
        else {
            return Order::Unclear("Answer y or n.\n");
        };
        let Some(places) = taking::places(line, list.calls.len()) else {
            return Order::Unclear("Answer y or n, or the numbers of the calls to take out.\n");
        };
        *out = taking::turned(list, out, places);
        self.out.insert(approval.clone(), out.clone());
        Order::Taken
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
    use crate::talk::listed;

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
            let expected = meant.map_or(Order::Unclear("Answer y or n.\n"), |approved| {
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
        let given = desk.take("b", (true, Some(vec![]))).unwrap_err();
        assert_eq!(given.code, -32602, "one call has none to take out");
        assert_eq!(desk.take("b", (true, None)), Ok((call("b"), true)));
        for gone in ["b", "gone"] {
            assert_eq!(desk.take(gone, (true, None)).unwrap_err().code, -32004);
        }
        assert_eq!(desk.settle_calls(), ["a"]);
        assert_eq!(desk.waiting(), ["version-1"]);
    }

    fn calls(id: &str, out: &[&str]) -> Question {
        let tree: Tree = serde_json::from_value(listed(&["one", "two", "three"])).unwrap();
        Question::Calls {
            id: id.to_owned(),
            approval: "list".to_owned(),
            list: Box::new(tree.list().unwrap()),
            out: out.iter().map(|id| (*id).to_owned()).collect(),
        }
    }

    #[test]
    fn a_list_is_answered_once_without_what_was_taken_out_even_asked_anew() {
        let mut desk = Desk::default();
        desk.ask(calls("list:stand_in", &[]));
        assert_eq!(desk.read("2"), Order::Taken);
        assert!(matches!(desk.read("4"), Order::Unclear(_)));
        // A key was set meanwhile, so it goes elsewhere: what the person took out stays out.
        assert_eq!(desk.settle_calls(), ["list:stand_in"]);
        desk.ask(calls("list:real_system", &[]));
        assert!(desk.prompt().unwrap().starts_with("Approve 2 of these 3 "));
        let without = Box::new(calls("list:real_system", &["write-2"]));
        assert!(
            without
                .decided(true)
                .starts_with("Approved: it sends 2 of 3, ")
        );
        assert_eq!(desk.read("y"), Order::Decide(without, true));
        assert_eq!(desk.prompt(), None);
    }

    #[test]
    fn a_list_with_every_call_taken_out_is_rejected() {
        let all = ["write-1", "write-2", "write-3"];
        let mut desk = Desk::default();
        desk.ask(calls("list", &[]));
        assert_eq!(desk.read("1-3"), Order::Taken);
        let none = Box::new(calls("list", &all));
        assert_eq!(desk.read("y"), Order::Decide(none, false));
        desk.settle(&["list".to_owned()]);
        desk.ask(calls("list", &[]));
        let sent = Some(all.map(str::to_owned).to_vec());
        let taken = desk.take("list", (true, sent));
        assert_eq!(taken, Ok((calls("list", &all), false)));
    }

    #[test]
    fn a_program_that_does_not_know_lists_leaves_one_waiting() {
        let mut desk = Desk::default();
        desk.ask(calls("list", &[]));
        assert_eq!(desk.take("list", (true, None)).unwrap_err().code, -32602);
        assert_eq!(desk.waiting(), ["list"]);
        assert_eq!(
            desk.take("list", (false, None)),
            Ok((calls("list", &[]), false))
        );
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
