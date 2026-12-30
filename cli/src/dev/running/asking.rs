//! What a run asks a person, a version's changes and each write, and what their answer does.

use super::super::domain::{Asked, News, Question};
use super::Run;
use crate::talk::{Event, shown};

impl Run<'_> {
    /// Asks `question` when a person is there to answer it; it goes on waiting otherwise. A program is
    /// told of it either way, since it shows what waits.
    pub(super) fn ask(&mut self, question: Question) {
        if self.front.person() || self.front.is_application() {
            let replaced = self.desk.ask(question);
            self.settled(replaced);
        }
        if !self.front.person() {
            let agent = self.front.agent().map(str::to_owned);
            self.front.tell(&News::NeedsPerson { agent });
        }
    }

    /// Tells that `questions` no longer wait.
    pub(super) fn settled(&mut self, questions: impl IntoIterator<Item = String>) {
        for question in questions {
            self.front.tell(&News::Settled { question });
        }
    }

    pub(super) fn ask_call(&mut self, event: &Event) {
        if let Event::ToolWaiting {
            approval_id, tree, ..
        } = event
            && let Some(effect) = tree.effect()
        {
            let approval = approval_id.clone();
            let routes = &self.local.state.routes;
            let Some(goes) = routes.goes(&effect.connector, &effect.host) else {
                self.front.tell(&News::Held { approval });
                return;
            };
            let id = goes.question(&approval);
            self.front.tell(&News::Question(Asked::Call {
                id: id.clone(),
                approval: approval.clone(),
                connector: effect.connector.clone(),
                host: effect.host.clone(),
                call: effect.call.clone(),
                goes,
            }));
            self.ask(Question::Call {
                id,
                approval,
                tree: Box::new(tree.clone()),
                effect,
            });
        }
    }

    /// Asks anew about each call that still waits, with where it goes now.
    pub(super) fn ask_calls_again(&mut self) {
        let asked = self.desk.settle_calls();
        for event in self.waiting.all() {
            self.front.note(&shown(&event));
            self.ask_call(&event);
        }
        let waiting = self.desk.waiting();
        self.settled(asked.into_iter().filter(|call| !waiting.contains(call)));
    }

    pub(super) async fn decide(
        &mut self,
        question: &Question,
        approved: bool,
    ) -> anyhow::Result<()> {
        let said = match question {
            Question::Changes(waiting) if approved => {
                self.reached.governance().approve(waiting).await?;
                format!("Approved: version {} may do this.\n", waiting.version)
            }
            Question::Changes(_) => {
                "Not approved: a tool that needs this is refused. /approve asks again.\n".to_owned()
            }
            Question::Call {
                approval,
                tree,
                effect,
                ..
            } => {
                let answered = self.talking.answer(approval, (tree, effect), approved);
                if let Err(error) = answered.await {
                    self.ask_calls_again();
                    return Err(error.into());
                }
                if let Some(session) = self.waiting.answered(approval) {
                    self.following.go_on(&session);
                }
                if approved {
                    "Approved: it is sent.\n".to_owned()
                } else {
                    "Rejected: nothing is sent.\n".to_owned()
                }
            }
        };
        self.settled([question.id().to_owned()]);
        self.front.note(&said);
        // The call asked about next was shown before this question, not beside its own.
        if let Some(effect) = self.desk.call() {
            let call = format!("waits: {} (host {})\n", effect.call, effect.host);
            self.front.note(&call);
        }
        Ok(())
    }
}
