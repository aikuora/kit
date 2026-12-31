//! What a run does while it is not known which version runs: the platform is asked until it is, and
//! until then no address changes and no version is offered.

use std::time::Duration;

use tokio::time::Instant;

use super::super::domain::{Declared, Deploy, News, Stands};
use super::Run;
use crate::deploy::{self, PlatformApi, State};

/// How long to wait before asking again.
const LOOKED_AGAIN: Duration = Duration::from_secs(1);

impl Run<'_> {
    /// The version `number` may run, and declares this.
    pub(super) fn may_run(&mut self, number: Option<u32>, declares: Declared) {
        self.versions.may_run(number, declares);
        self.looked = None;
        self.tell_answers();
    }

    /// Asks how the version that may run stands, and goes on with it when it runs. That it cannot be
    /// asked was said when it was sent.
    pub(super) async fn look_again(&mut self) -> anyhow::Result<()> {
        // The calls of either one wait for `egress`.
        self.went_back().await?;
        let waits = self.looked.is_some_and(|at| at.elapsed() < LOOKED_AGAIN);
        let Some(number) = self.versions.asked().filter(|_| !waits) else {
            return Ok(());
        };
        self.looked = Some(Instant::now());
        let platform = PlatformApi::new(self.reached.platform.clone());
        let project = (&self.reached.session, &*self.reached.project);
        let Ok(version) = deploy::version(&platform, project, number).await else {
            return Ok(());
        };
        let stands = match version.as_ref().map(|version| version.state) {
            Some(State::Active) => Stands::Runs,
            Some(State::Building) => Stands::Building,
            Some(State::Refused) => Stands::Refused,
            None => Stands::Absent,
        };
        if let Some(reason) = version.as_ref().and_then(deploy::refusal) {
            let (version, reason) = (number, reason.to_owned());
            self.front
                .tell(&News::Deploy(Deploy::Refused { version, reason }));
        }
        let runs = self.versions.stands(stands);
        self.tell_answers();
        let Some((version, declares)) = runs else {
            return Ok(());
        };
        self.front.tell(&News::Deploy(Deploy::Deployed {
            version,
            declares: declares.clone(),
        }));
        self.go_on_with(version, declares).await
    }

    pub(super) fn tell_unsure(&mut self) {
        self.front.tell(&News::Trouble {
            reason: "aikuora dev cannot tell yet which version runs, so it offers none for approval. It asks \
                     again by itself; if this goes on, save a file of the project to deploy it again"
                .to_owned(),
        });
    }
}
