//! What a run asks a person, a version's changes and each write, and what their answer does.

use super::super::domain::{Asked, AskedCall, Goes, News, Question};
use super::Run;
use crate::talk::{Event, List, Reply, shown};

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
        let Event::ToolWaiting {
            approval_id, tree, ..
        } = event
        else {
            return;
        };
        let approval = approval_id.clone();
        if let Some(list) = tree.list() {
            self.ask_list(approval, list);
        } else if let Some(effect) = tree.effect() {
            let Some(goes) = self.goes(&approval, (&effect.connector, &effect.host)) else {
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

    /// Asks once about every call of `list`.
    fn ask_list(&mut self, approval: String, list: List) {
        let Some(goes) = self.goes(&approval, (&list.connector, &list.host)) else {
            return;
        };
        let id = goes.question(&approval);
        let calls = list.calls.iter().map(|listed| AskedCall {
            id: listed.id.clone(),
            call: listed.call.clone(),
        });
        self.front.tell(&News::Question(Asked::Calls {
            id: id.clone(),
            approval: approval.clone(),
            number: list.number,
            of: list.of,
            count: list.calls.len(),
            total_count: list.total_count,
            description: list.description.clone(),
            connector: list.connector.clone(),
            host: list.host.clone(),
            goes,
            calls: calls.collect(),
        }));
        self.ask(Question::Calls {
            id,
            approval,
            list: Box::new(list),
            out: Vec::new(),
        });
    }

    /// Where what waits for `approval` goes, shown to go to `host`; when that is not known, it is held.
    fn goes(&mut self, approval: &str, (connector, host): (&str, &str)) -> Option<Goes> {
        let goes = self.local.state.routes.goes(connector, host);
        if goes.is_none() {
            let approval = approval.to_owned();
            self.front.tell(&News::Held { approval });
        }
        goes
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
        match question {
            Question::Changes(waiting) if approved => {
                self.reached.governance().approve(waiting).await?;
            }
            Question::Changes(_) => {}
            Question::Call {
                approval,
                tree,
                effect,
                ..
            } => {
                let reply = effect.reply(tree, approved);
                self.answer(approval, &reply, approved).await?;
            }
            Question::Calls {
                approval,
                list,
                out,
                ..
            } => {
                let reply = list.reply(out, approved);
                self.answer(approval, &reply, approved).await?;
            }
        }
        self.settled([question.id().to_owned()]);
        self.front.note(&question.decided(approved));
        // The call asked about next was shown before this question, not beside its own.
        if let Some(calls) = self.desk.calls() {
            self.front.note(&calls);
        }
        Ok(())
    }

    /// Sends the person's `reply` to `approval`. A no ends the script or the tool that asked, so what else
    /// of it waited is no longer asked about.
    async fn answer(
        &mut self,
        approval: &str,
        reply: &Reply,
        approved: bool,
    ) -> anyhow::Result<()> {
        // Kept before anything leaves, so the next start knows it too.
        if approved && let Some(session) = self.waiting.session(approval) {
            self.local.state.leaving.insert(session);
            self.local.remember()?;
        }
        if let Err(error) = self.talking.answer(approval, reply).await {
            self.ask_calls_again();
            return Err(error.into());
        }
        let (session, settled) = if approved {
            let session = self.waiting.approved(approval);
            (session, vec![approval.to_owned()])
        } else {
            let (session, approvals) = self.waiting.rejected(approval).unzip();
            (session, approvals.unwrap_or_default())
        };
        let questions = self.desk.settle(&settled);
        self.settled(questions);
        if let Some(session) = session {
            self.following.go_on(&session);
        }
        Ok(())
    }
}
