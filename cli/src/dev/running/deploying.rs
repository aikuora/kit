//! What a run does with the project's code: deploys it at the start and on every save, connects what
//! it declares, and shows what it may newly do.

use std::sync::OnceLock;
use std::time::Duration;

use super::super::adapters::files::files;
use super::super::adapters::manifest::declared;
use super::super::adapters::pnpm_builder::PnpmBuilder;
use super::super::domain::{
    Asked, ConnectorGoes, Declared, Deploy, Files, News, Question, Routes, TEST_KEY, blamed, tail,
};
use super::Run;
use super::switching::{Egress, Failed, switch};
use crate::deploy::{self, BUNDLE, Change, PlatformApi, Pnpm, Sleep};
use crate::govern::Asking;
use crate::projects::LocalFiles;

/// The pause between reads of a version that builds.
const BUILD_POLL: Duration = Duration::from_millis(200);

impl Run<'_> {
    /// Builds and deploys the project, points each connector at what answers it here, enters a test
    /// key where one is missing, and asks for approval of what the version may newly do.
    pub(super) async fn deploy(&mut self) -> anyhow::Result<()> {
        self.front.tell(&News::Deploy(Deploy::Started));
        // Taken before the build reads them, so what is saved from now on is deployed after it.
        self.watch.deployed(files(&self.local.project));
        let installed = OnceLock::new();
        let deployed = self.build(&installed).await;
        self.watch
            .installed(installed.into_inner().unwrap_or_default());
        let deployed = deployed.unwrap_or_else(|failed| (failed, None));
        self.front.tell(&News::Deploy(deployed.0));
        let Some(declared) = deployed.1 else {
            return Ok(());
        };
        let mut ready = self.connect(&declared).await;
        if ready.is_ok() {
            ready = self.enter_keys().await;
        }
        // The version runs even when its calls or its keys are not ready, so it is the one to go on with.
        let met = self.meet(&declared);
        self.declared = Some(declared);
        if met {
            self.tell_agent();
        } else {
            self.tell_answers();
        }
        ready?;
        self.offer().await
    }

    /// Builds the project and sends it to the engine; how that ended, with what the version declares
    /// when it runs. What its install wrote goes to `installed`.
    async fn build(
        &self,
        installed: &OnceLock<Files>,
    ) -> Result<(Deploy, Option<Declared>), Deploy> {
        let ports = deploy::Ports {
            builder: PnpmBuilder {
                pnpm: Pnpm::new("pnpm").quiet(self.local.transcript_path()),
                installed,
            },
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
            deployed = deploy::deploy(&ports, &target) => {
                deployed.map_err(|error| self.failed(&error, error.output()))?
            }
            ended = compose.sandbox_ended() => return Err(self.failed(&ended, "")),
        };
        let number = version.number;
        if let Some(reason) = deploy::refusal(&version) {
            let (version, reason) = (number, reason.to_owned());
            return Ok((Deploy::Refused { version, reason }, None));
        }
        let declares = declared(&self.local.project.join(BUNDLE))
            .await
            .map_err(|error| self.failed(&error, ""))?;
        let deployed = Deploy::Deployed {
            version: number,
            declares: declares.clone(),
        };
        Ok((deployed, Some(declares)))
    }

    /// A deploy that made no version, with what the build printed and the file it blames.
    fn failed(&self, error: &impl ToString, output: &str) -> Deploy {
        let project = &self.local.project;
        let name = project.file_name().unwrap_or_default().to_string_lossy();
        let place = (&*project.to_string_lossy(), &*name);
        Deploy::Failed {
            reason: error.to_string(),
            output: tail(output).to_owned(),
            file: blamed(output, place, |path| project.join(path).is_file()),
        }
    }

    /// Sends each connector's and model provider's calls to what answers them on this machine, or to
    /// their real system once the developer set its key. `egress` learns it only by starting again,
    /// which would cut a run under way: those end first.
    async fn connect(&mut self, declared: &Declared) -> anyhow::Result<()> {
        if !self.went_back().await? {
            return Ok(());
        }
        let keyed = self.local.keyed_now()?;
        let places = self.local.beside.places(&declared.connectors, &keyed);
        let routes = Routes::new(places, &keyed);
        let settled = routes == self.local.state.routes || self.refused.as_ref() == Some(&routes);
        if settled || self.moving().await {
            return Ok(());
        }
        let before = self.local.state.routes.clone();
        match switch(self, before.clone(), routes.clone()).await {
            Ok(true) => {}
            Ok(false) => return Ok(()),
            Err(Failed { going_back, error }) => {
                self.local.state.routes = before.clone().unknown();
                self.back = Some(before);
                self.stopped = Some(error.to_string());
                // Only the new ones are not worth another try.
                self.refused = (!going_back).then_some(routes);
                self.ask_calls_again();
                return Err(error);
            }
        }
        self.refused = None;
        self.local.remember()?;
        // Where a call goes was said when it was asked about, and may have just changed.
        self.ask_calls_again();
        Ok(())
    }

    /// Whether a run is under way, or a call may still be leaving.
    async fn moving(&mut self) -> bool {
        self.following.running() || self.calling().await
    }

    /// Starts `egress` again where it was after a change that failed: the calls wait for it, and are lost
    /// when it stays away. Whether it runs.
    async fn went_back(&mut self) -> anyhow::Result<bool> {
        let Some(before) = self.back.clone() else {
            return Ok(true);
        };
        if let Err(error) = self.start(before.clone()).await {
            self.local.state.routes = before.unknown();
            let last = self.stopped.replace(error.to_string());
            return if self.stopped == last {
                Ok(false)
            } else {
                Err(error)
            };
        }
        (self.back, self.stopped) = (None, None);
        self.ask_calls_again();
        Ok(true)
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
                self.front.tell(&News::KeyNeeded {
                    name: credential.name().to_owned(),
                    key: name.to_owned(),
                });
            } else {
                governance.enter(&credential, TEST_KEY).await?;
            }
        }
        Ok(())
    }

    /// Talks to the version's first agent when it has none, or no longer has the one in use; whether it
    /// chose one now.
    fn meet(&mut self, declared: &Declared) -> bool {
        let names = || declared.agents.iter().map(|agent| &agent.name);
        if let Some(agent) = &self.agent
            && names().any(|name| name == agent)
        {
            return false;
        }
        let talked = self.local.state.talk.as_ref().map(|talk| &talk.agent);
        let resumed = names().find(|name| Some(*name) == talked);
        self.agent = resumed.or_else(|| names().next()).cloned();
        if resumed.is_none() {
            self.local.state.talk = None;
        }
        true
    }

    /// Shows what waits for approval, and asks.
    pub(super) async fn offer(&mut self) -> anyhow::Result<()> {
        let (waiting, grants) = self.reached.governance().waiting().await?;
        let version = waiting.version;
        if waiting.changes.is_empty() {
            // A terminal goes on asking about the version before, which the platform then refuses.
            if self.front.is_application() {
                let settled = self.desk.settle_changes();
                self.settled(settled);
            }
            self.front.tell(&News::Clear { version });
            return Ok(());
        }
        let asking = Asking {
            waiting: &waiting,
            grants: &grants,
            keyed: &self.local.keyed_now()?,
        };
        let routes = &self.local.state.routes;
        let connectors = waiting.changes.iter().filter_map(|change| match change {
            Change::Connector { name, host, .. } => Some(ConnectorGoes {
                connector: name.clone(),
                goes: routes.goes(name, host),
            }),
            _ => None,
        });
        self.front.tell(&News::Question(Asked::Changes {
            id: waiting.version_id.clone(),
            version,
            wants: asking.wants(),
            goes: connectors.collect(),
        }));
        self.ask(Question::Changes(waiting));
        Ok(())
    }
}
