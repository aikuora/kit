//! What a run does while it is not known which version runs: the platform is asked until it is, and
//! until then no address changes and no version is offered.

use std::time::Duration;

use tokio::time::Instant;

use super::super::domain::{Declared, Deploy, News, Stands};
use super::Run;
use crate::deploy::{self, PlatformApi, State, Version};

/// How long to wait before asking again: twice as long each time it says nothing new, up to the most.
const FIRST_AFTER: Duration = Duration::from_secs(1);
const LAST_AFTER: Duration = Duration::from_secs(10);

impl Run<'_> {
    /// The version `number` may run, and declares this.
    pub(super) fn may_run(&mut self, number: Option<u32>, declares: Declared) {
        self.versions.may_run(number, declares);
        (self.asks_at, self.asks_after) = (None, FIRST_AFTER);
        self.tell_answers();
    }

    /// Asks how the version that may run stands, and goes on with it when it runs. That it cannot be
    /// asked was said when it was sent.
    pub(super) async fn look_again(&mut self) -> anyhow::Result<()> {
        // The calls of either one wait for `egress`.
        self.went_back().await?;
        let waits = self.asks_at.is_some_and(|at| Instant::now() < at);
        let Some(number) = self.versions.asked().filter(|_| !waits) else {
            return Ok(());
        };
        let platform = PlatformApi::new(self.reached.platform.clone());
        let project = (&self.reached.session, &*self.reached.project);
        let read = deploy::version(&platform, project, number).await;
        let stands = read.as_ref().ok().map(|version| stands(version.as_ref()));
        self.ask_later(stands.is_none_or(|stands| stands == Stands::Building));
        let (Ok(version), Some(stands)) = (read, stands) else {
            return Ok(());
        };
        if let Some(reason) = version.as_ref().and_then(deploy::refusal) {
            let (version, reason) = (number, reason.to_owned());
            self.front
                .tell(&News::Deploy(Deploy::Refused { version, reason }));
        }
        let Some((version, declares)) = self.versions.stands(stands) else {
            self.tell_answers();
            if !self.versions.sure() && self.versions.asked().is_none() {
                self.tell_unsure();
            }
            return Ok(());
        };
        // What answers is told once what this one declares is what the run goes on with.
        self.front.tell(&News::Deploy(Deploy::Deployed {
            version,
            declares: declares.clone(),
        }));
        self.go_on_with(version, declares).await
    }

    /// Puts off the next question, longer each time the last one said `nothing` new.
    fn ask_later(&mut self, nothing: bool) {
        self.asks_at = Some(Instant::now() + self.asks_after);
        self.asks_after = if nothing {
            LAST_AFTER.min(self.asks_after * 2)
        } else {
            FIRST_AFTER
        };
    }

    pub(super) fn tell_unsure(&mut self) {
        self.front.tell(&News::Trouble {
            reason: "aikuora dev cannot tell which version runs, so it offers none for approval, and no new \
                     key or address takes effect. If this goes on, save a file of the project to deploy it \
                     again"
                .to_owned(),
        });
    }
}

/// How the version the platform answered stands; it answers none when there is none.
fn stands(version: Option<&Version>) -> Stands {
    match version.map(|version| version.state) {
        Some(State::Active) => Stands::Runs,
        Some(State::Building) => Stands::Building,
        Some(State::Refused) => Stands::Refused,
        None => Stands::Absent,
    }
}
