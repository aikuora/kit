//! What a run does with the project's code: deploys it at the start and on every save, connects what
//! it declares, and shows what it may newly do.

use std::sync::OnceLock;
use std::time::Duration;

use super::super::adapters::files::files;
use super::super::adapters::pnpm_builder::PnpmBuilder;
use super::super::domain::{
    Asked, ConnectorGoes, Declared, Deploy, Files, News, Question, Routes, TEST_KEY, blamed, tail,
};
use super::Run;
use super::switching::{Egress, Failed, switch};
use crate::deploy::{self, Built, Change, DeployError, PlatformApi, Pnpm, Sleep, Version};
use crate::govern::Asking;
use crate::projects::LocalFiles;

/// The pause between reads of a version that builds.
const BUILD_POLL: Duration = Duration::from_millis(200);

/// How a deploy ended.
struct Deployed {
    told: Deploy,
    runs: Runs,
}

/// Which version runs after a deploy.
enum Runs {
    This(Built, Declared),
    /// The one before; the number of the new one when it was refused.
    Before(Option<u32>),
    /// The new one or the one before; its number, when it is known, and what it declares.
    Unsure(Option<u32>, Declared),
}

impl Deployed {
    /// One that sent no version.
    fn before(told: Deploy) -> Self {
        let runs = Runs::Before(None);
        Self { told, runs }
    }

    /// One the platform built or refused, which declares this.
    fn built((version, built): (&Version, Built), declares: Declared) -> Self {
        let number = version.number;
        if let Some(reason) = deploy::refusal(version) {
            let (version, reason) = (number, reason.to_owned());
            return Self {
                told: Deploy::Refused { version, reason },
                runs: Runs::Before(Some(number)),
            };
        }
        Self {
            told: Deploy::Deployed {
                version: number,
                declares: declares.clone(),
            },
            runs: Runs::This(built, declares),
        }
    }
}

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
        self.front.tell(&News::Deploy(deployed.told));
        match deployed.runs {
            Runs::This(built, declared) => {
                let number = built.version;
                // When it cannot be kept, the next start makes the version again.
                let kept = self.local.deployed(built);
                self.say_failure(kept);
                return self.go_on_with(number, declared).await;
            }
            Runs::Before(Some(refused)) => self.versions.refused(refused),
            Runs::Before(None) => {}
            Runs::Unsure(number, declared) => {
                self.may_run(number, declared);
                // This one may still take its place, whatever is known of its number.
                return self.local.forget_last();
            }
        }
        Ok(())
    }

    /// Goes on with the version `number`, which runs and declares this.
    pub(super) async fn go_on_with(
        &mut self,
        number: u32,
        declared: Declared,
    ) -> anyhow::Result<()> {
        self.versions.runs(number);
        // What failed at a version before may not fail now.
        self.refused = None;
        self.arriving = true;
        // What was told no longer holds when this one uses another provider, though no address changes.
        let answers = declared.answers(Some(&self.local.state.routes));
        if self.answers.iter().any(|each| !answers.contains(each)) {
            self.tell_answers();
        }
        let mut ready = self.connect(&declared).await;
        if ready.is_ok() {
            ready = self.enter_keys().await;
        }
        // The version runs even when its calls or its keys are not ready, so it is the one to go on with.
        let met = self.meet(&declared);
        self.declared = Some(declared);
        self.arriving = false;
        if met {
            self.tell_agent();
        } else {
            self.tell_answers();
        }
        ready?;
        self.offer().await
    }

    /// Builds the project and sends it to the engine, unless the last version was built from the same; how
    /// that ended, and which version runs then. What its install wrote goes to `installed`.
    async fn build(&self, installed: &OnceLock<Files>) -> Deployed {
        let manifest = OnceLock::new();
        let ports = deploy::Ports {
            builder: PnpmBuilder {
                pnpm: Pnpm::new(&self.local.tools.pnpm).quiet(self.local.transcript_path()),
                installed,
                declares: &manifest,
            },
            platform: PlatformApi::new(self.reached.platform.clone()),
            files: LocalFiles,
            pause: Sleep(BUILD_POLL),
        };
        let target = deploy::Target {
            folder: &self.local.project,
            session: &self.reached.session,
            project: Some(&self.reached.project),
            last: self.local.last(),
        };
        // A version builds in `sandbox`: without it, the wait for the build would never end.
        let compose = self.local.compose();
        let deployed = tokio::select! {
            deployed = deploy::deploy(&ports, &target) => Ok(deployed),
            ended = compose.sandbox_ended() => Err(ended),
        };
        let declares = match manifest.into_inner() {
            Some(Ok(declares)) => declares,
            Some(Err(error)) => return Deployed::before(self.failed(&error, "")),
            // Nothing was sent.
            None => {
                return Deployed::before(match deployed {
                    Ok(Ok(_)) => self.failed(&"the build has no manifest", ""),
                    Ok(Err(error)) => self.failed(&error, error.output()),
                    Err(ended) => self.failed(&ended, ""),
                });
            }
        };
        match deployed {
            Ok(Ok((version, built))) => Deployed::built((&version, built), declares),
            Ok(Err(error)) => {
                let told = self.failed(&error, error.output());
                match error {
                    DeployError::Unsure { version, .. } => Deployed {
                        told,
                        runs: Runs::Unsure(version, declares),
                    },
                    _ => Deployed::before(told),
                }
            }
            // It may have been sent already.
            Err(ended) => Deployed {
                told: self.failed(&ended, ""),
                runs: Runs::Unsure(None, declares),
            },
        }
    }

    /// A deploy that failed, with what the build printed and the file it blames.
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
    pub(super) async fn connect(&mut self, declared: &Declared) -> anyhow::Result<()> {
        if !self.went_back().await? {
            return Ok(());
        }
        let keyed = self.local.keyed_now()?;
        let places = self.local.beside.places(&declared.connectors, &keyed);
        let routes = Routes::new(places, &keyed);
        if routes == self.local.state.routes {
            // Nothing asks for those that failed any more, as when a key was not set: the next time they
            // are tried again.
            self.refused = None;
            return Ok(());
        }
        if self.refused.as_ref() == Some(&routes) || self.moving().await {
            return Ok(());
        }
        // It takes seconds, and what answered for the version before no longer does.
        self.tell_answers();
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
        // Where a call goes was said when it was asked about, and just changed: what fails now must not
        // leave a question that says otherwise.
        self.ask_calls_again();
        self.local.remember()
    }

    /// Whether a run is under way, or a call may still be leaving.
    async fn moving(&mut self) -> bool {
        self.following.running() || self.calling().await
    }

    /// Starts `egress` again where it was after a change that failed: the calls wait for it, and are lost
    /// when it stays away. Whether it runs.
    pub(super) async fn went_back(&mut self) -> anyhow::Result<bool> {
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
        if !self.versions.sure() {
            return self.look_again().await;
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
    pub(super) fn meet(&mut self, declared: &Declared) -> bool {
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
        if !self.versions.sure() {
            self.tell_unsure();
            return Ok(());
        }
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
