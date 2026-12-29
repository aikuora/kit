//! What a run does with the project's code: deploys it at the start and on every save, connects what
//! it declares, and shows what it may newly do.

use std::fmt::Write;
use std::time::Duration;

use super::super::adapters::files::files;
use super::super::adapters::manifest::declared;
use super::super::domain::{Declared, Question, Routes, TEST_KEY};
use super::Run;
use crate::deploy::{self, BUNDLE, Change, PlatformApi, Pnpm, Sleep};
use crate::govern::Asking;
use crate::projects::LocalFiles;

/// The pause between reads of a version that builds.
const BUILD_POLL: Duration = Duration::from_millis(200);

impl Run<'_> {
    /// Builds and deploys the project, points each connector at what answers it here, enters a test
    /// key where one is missing, and asks for approval of what the version may newly do.
    pub(super) async fn deploy(&mut self) -> anyhow::Result<()> {
        self.terminal.write("Deploying...\n");
        // Taken before the build reads them, so what is saved from now on is deployed after it.
        self.watch.deployed(files(&self.local.project));
        let ports = deploy::Ports {
            builder: Pnpm::new("pnpm").quiet(self.local.transcript_path()),
            platform: PlatformApi::new(self.reached.platform.clone()),
            files: LocalFiles,
            pause: Sleep(BUILD_POLL),
        };
        let target = deploy::Target {
            folder: &self.local.project,
            session: &self.reached.session,
            project: Some(&self.reached.project),
        };
        // A version builds in `sandbox`: without it, the wait for the build would never end.
        let compose = self.local.compose();
        let version = tokio::select! {
            deployed = deploy::deploy(&ports, &target) => deployed?,
            ended = compose.sandbox_ended() => return Err(ended.into()),
        };
        if !deploy::runs(&version) {
            self.terminal.write(&deploy::answer(&version));
            return Ok(());
        }
        let declared = declared(&self.local.project.join(BUNDLE)).await?;
        self.connect(&declared).await?;
        self.enter_keys().await?;
        self.meet(&declared);
        self.declared = Some(declared);
        self.offer().await
    }

    /// Sends each connector's and model provider's calls to what answers them on this machine, or to
    /// their real system once the developer set its key. `egress` learns it only by starting again,
    /// which would cut a run under way: those end first.
    async fn connect(&mut self, declared: &Declared) -> anyhow::Result<()> {
        let keyed = self.local.keyed_now()?;
        let places = self.local.beside.places(&declared.connectors, &keyed);
        let routes = Routes::new(places, &keyed);
        if routes == self.local.state.routes
            || self.refused.as_ref() == Some(&routes)
            || self.following.running()
        {
            return Ok(());
        }
        let before = std::mem::replace(&mut self.local.state.routes, routes);
        if let Err(error) = self.local.compose().restart_egress().await {
            let routes = &mut self.local.state.routes;
            self.refused = Some(std::mem::replace(routes, before.unknown()));
            self.ask_calls_again();
            return Err(error.into());
        }
        self.refused = None;
        self.local.remember()?;
        // Where a call goes was said when it was asked about, and may have just changed.
        self.ask_calls_again();
        Ok(())
    }

    /// Deploys the project when it was saved, and otherwise connects what was added, or what a run
    /// under way kept waiting.
    pub(super) async fn catch_up(&mut self) -> anyhow::Result<()> {
        if self.watch.saved(files(&self.local.project)) {
            return self.deploy().await;
        }
        match self.declared.clone() {
            Some(declared) => self.connect(&declared).await,
            None => Ok(()),
        }
    }

    /// Enters the test key where none is live. Where the developer set a real one, only they can enter
    /// it again.
    async fn enter_keys(&mut self) -> anyhow::Result<()> {
        let governance = self.reached.governance();
        let keyed = self.local.keyed_now()?;
        for credential in governance.missing().await? {
            let name = credential.keyed_as();
            if keyed.contains(name) {
                self.terminal.write(&format!(
                    "{} needs its key again: aikuora keys set {name}\n",
                    credential.name()
                ));
            } else {
                governance.enter(&credential, TEST_KEY).await?;
            }
        }
        Ok(())
    }

    /// Talks to the version's first agent when it has none, or no longer has the one in use.
    fn meet(&mut self, declared: &Declared) {
        let names = || declared.agents.iter().map(|agent| &agent.name);
        if let Some(agent) = &self.agent
            && names().any(|name| name == agent)
        {
            return;
        }
        let talked = self.local.state.talk.as_ref().map(|talk| &talk.agent);
        let resumed = names().find(|name| Some(*name) == talked);
        self.agent = resumed.or_else(|| names().next()).cloned();
        if resumed.is_none() {
            self.local.state.talk = None;
        }
        let text = match &self.agent {
            Some(agent) => {
                format!("Messages go to the agent {agent}. /help says what else to type.\n")
            }
            None => "This version declares no agent to talk to.\n".to_owned(),
        };
        self.terminal.write(&text);
    }

    /// Shows what waits for approval, and asks.
    pub(super) async fn offer(&mut self) -> anyhow::Result<()> {
        let (waiting, grants) = self.reached.governance().waiting().await?;
        let number = waiting.version;
        if waiting.changes.is_empty() {
            self.terminal.write(&format!(
                "Version {number} runs. Nothing waits for your approval.\n"
            ));
            return Ok(());
        }
        let mut text = format!("Version {number} runs. Until you approve this, it may not:\n");
        let asking = Asking {
            waiting: &waiting,
            grants: &grants,
            keyed: &self.local.keyed_now()?,
        };
        text.push_str(&asking.text());
        text.push('\n');
        for change in &waiting.changes {
            if let Change::Connector { name, host, .. } = change {
                let _ = match self.local.state.routes.said(name, host) {
                    Some(said) => writeln!(text, "On this machine, calls to {name} go {said}."),
                    None => writeln!(
                        text,
                        "Where calls to {name} go is not settled yet: each one says it when it is asked about."
                    ),
                };
            }
        }
        self.terminal.write(&text);
        self.ask(Question::Changes(waiting));
        Ok(())
    }
}
