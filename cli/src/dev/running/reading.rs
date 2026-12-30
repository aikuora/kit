//! What a run shows of the project's sessions, whoever started them: every event each one kept, and
//! for a call that waited in an app, what the person answered there.

use super::Run;
use crate::talk::{Event, Kept, shown};

/// How much of a session's id names it on screen.
const SHORT_ID: usize = 8;
/// An approval nobody has answered yet, and still can.
const PENDING: &str = "pending";

impl Run<'_> {
    /// Reads what the project's sessions kept since the last time.
    pub(super) async fn follow(&mut self) {
        let failing = self.read_sessions().await.err();
        let failing = failing.map(|error| error.to_string());
        if failing != self.failing
            && let Some(error) = &failing
        {
            self.terminal.write(&format!("{error}\n"));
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
        self.local.state.feed = feed;
        for session in self.following.open() {
            news |= self.read_session(&session).await?;
        }
        if news {
            self.local.remember()?;
        }
        Ok(())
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
                self.show_app(session, &format!("approval: {stands}\n"));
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

    /// Shows one event, and asks about a call that waits in the terminal's own session; an app's is
    /// answered in the app.
    fn show(&mut self, session: &str, kept: &Kept) {
        let text = shown(&kept.event);
        let ended = matches!(
            kept.event,
            Event::ToolResult { .. } | Event::ScriptEnded { .. }
        );
        if ended && self.waiting.settled(session) {
            self.ask_calls_again();
        }
        if self.session() != Some(session) {
            self.show_app(session, &text);
            if let Event::ToolWaiting { approval_id, .. } = &kept.event {
                let waits = self.local.state.waits.entry(session.to_owned());
                waits.or_default().push(approval_id.clone());
            }
            return;
        }
        // What was typed is on the screen already.
        if !(self.terminal.echoes() && matches!(kept.event, Event::Message { .. })) {
            self.terminal.write(&text);
        }
        if matches!(kept.event, Event::ToolWaiting { .. }) {
            self.waiting.wait(session, &kept.event);
            self.ask_call(&kept.event);
        }
    }

    /// Shows `text` as a session of an app's.
    fn show_app(&mut self, session: &str, text: &str) {
        let id = session.get(..SHORT_ID).unwrap_or(session);
        for line in text.lines() {
            self.terminal.write(&format!("[app session {id}] {line}\n"));
        }
    }
}
