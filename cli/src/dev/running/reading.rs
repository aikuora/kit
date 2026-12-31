//! What a run shows of the project's sessions, whoever started them: every event each one kept, and
//! for a call that waited in an app, what the person answered there.

use super::super::adapters::operator::Leaving;
use super::super::domain::News;
use super::Run;
use crate::talk::{Event, Kept};

/// An approval nobody has answered yet, and still can.
const PENDING: &str = "pending";
const APPROVED: &str = "approved";

impl Run<'_> {
    /// Reads what the project's sessions kept since the last time.
    pub(super) async fn follow(&mut self) {
        let failing = self.read_sessions().await.err();
        let failing = failing.map(|error| error.to_string());
        if failing != self.failing
            && let Some(error) = &failing
        {
            let reason = error.clone();
            self.front.tell(&News::Trouble { reason });
        }
        self.failing = failing;
    }

    async fn read_sessions(&mut self) -> anyhow::Result<()> {
        let (named, feed) = self
            .reached
            .operator()
            .named(&self.reached.project, self.local.state.feed)
            .await?;
        for session in &named {
            self.following.wake(session);
        }
        let mut news = feed != self.local.state.feed;
        self.local.state.take_named(named, feed);
        for session in self.following.open() {
            news |= self.read_session(&session).await?;
            self.forget(&session).await;
        }
        if news {
            self.local.remember()?;
        }
        Ok(())
    }

    /// Drops `session` from those with calls that may be leaving, once its turn ended and nothing there
    /// leaves or waits. One that cannot be looked at now is looked at before an address changes.
    async fn forget(&mut self, session: &str) {
        if self.following.follows(session) {
            return;
        }
        let operator = self.reached.operator();
        let leaving = operator.leaving(&self.reached.project, session).await;
        if leaving == Ok(Leaving::Nothing) {
            self.local.state.leaving.remove(session);
        }
    }

    /// Shows what `session` kept since the last time; whether there was anything.
    async fn read_session(&mut self, session: &str) -> anyhow::Result<bool> {
        let after = self.local.state.shown.get(session).copied();
        let kept = self.talking.events(session, after.unwrap_or(0)).await?;
        let Some(kept) = kept else {
            self.following.leave(session);
            return Ok(self.local.state.waits.remove(session).is_some());
        };
        let mut news = self.show_answers(session).await?;
        for each in &kept {
            // The answer came before what the call did, so it is shown before it.
            self.show_answers(session).await?;
            self.show(session, each);
            self.local.state.shown.insert(session.to_owned(), each.seq);
            news = true;
        }
        self.following.read(session, &kept);
        Ok(news)
    }

    /// Shows what became of each call that waited in `session`, an app's, once it no longer waits;
    /// whether any was shown.
    async fn show_answers(&mut self, session: &str) -> anyhow::Result<bool> {
        let Some(waits) = self.local.state.waits.get(session).cloned() else {
            return Ok(false);
        };
        let mut waiting = Vec::new();
        for approval in &waits {
            let stands = self.talking.stands(approval).await?;
            if stands.as_deref() == Some(PENDING) {
                waiting.push(approval.clone());
            } else if let Some(stands) = stands {
                let left = (stands == APPROVED).then(|| session.to_owned());
                self.local.state.leaving.extend(left);
                self.front.tell(&News::Approval {
                    session: session.to_owned(),
                    approval: approval.clone(),
                    state: stands,
                });
            }
        }
        let news = waiting.len() < waits.len();
        if waiting.is_empty() {
            self.local.state.waits.remove(session);
        } else {
            self.local.state.waits.insert(session.to_owned(), waiting);
        }
        Ok(news)
    }

    /// Whether `approval` still waits for its answer.
    pub(super) async fn pending(&self, approval: &str) -> anyhow::Result<bool> {
        let stands = self.talking.stands(approval).await?;
        Ok(stands.as_deref() == Some(PENDING))
    }

    /// Shows one event, and asks about a call that waits in a session of this run's own; an app's is
    /// answered in the app.
    fn show(&mut self, session: &str, kept: &Kept) {
        let ended = matches!(kept.event, Event::ToolResult(_) | Event::ScriptEnded(_));
        if ended && self.waiting.settled(session) {
            self.ask_calls_again();
        }
        let own = self.session() == Some(session) || self.left.contains(session);
        self.front.tell(&News::Step {
            session: session.to_owned(),
            own,
            seq: kept.seq,
            event: kept.event.clone(),
        });
        if !own {
            if let Event::ToolWaiting { approval_id, .. } = &kept.event {
                let waits = self.local.state.waits.entry(session.to_owned());
                waits.or_default().push(approval_id.clone());
            }
            return;
        }
        if matches!(kept.event, Event::ToolWaiting { .. }) {
            self.waiting.wait(session, &kept.event);
            self.ask_call(&kept.event);
        }
    }
}
