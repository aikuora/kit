//! Starting a project's engine, the first time and every other: its keys, its containers, its
//! project, the developer as its project admin, and the terminal as an app of it.

mod last;

use std::collections::BTreeSet;
use std::fs::File;
use std::path::{Path, PathBuf};

use anyhow::Context;
use link::Link;

use super::adapters::compose::Compose;
use super::adapters::folder::{Folder, FolderError, two_ports};
use super::adapters::issuer::Issuer;
use super::adapters::operator::Operator;
use super::domain::{
    App as Added, Beside, DEVELOPER, Engine, EngineState, GOVERNANCE_CLIENT, Images, Installation,
    News, Origin, Routes, State, TERMINAL_APP, environment, first_port, project_name,
};
use super::front::Front;
use crate::govern::Governance;
use crate::session::{Address, Credential, Session};
use crate::sign_in::{REDIRECT, secret};
use crate::talk::{App, Talking};

/// Names the engine's images in place of the published ones, `{name}` standing for each program's,
/// so the command can be tested with an engine that is not published.
const IMAGES: &str = "AIKUORA_DEV_ENGINE_IMAGES";

/// The name of the file that keeps what a run shows, beside those of the project's programs.
const TRANSCRIPT: &str = "dev";

/// The name of what downloads the engine, among the programs whose output is told.
const DOCKER: &str = "docker";

fn images() -> anyhow::Result<Images> {
    if let Ok(pattern) = std::env::var(IMAGES) {
        return Ok(Images::named(&pattern));
    }
    Images::published().with_context(|| {
        format!(
            "this build of aikuora names no published engine: set {IMAGES} to the images to run"
        )
    })
}

/// A project's own engine on this machine.
pub struct Local {
    pub project: PathBuf,
    pub state: State,
    /// Where the connectors' calls go besides the stand-in system.
    pub beside: Beside,
    pub tools: Tools,
    folder: Folder,
    file: PathBuf,
    secrets: PathBuf,
    name: String,
    user: String,
    images: Images,
}

/// The programs of the developer's a run uses, each found on their `PATH` by its name.
pub struct Tools {
    pub docker: PathBuf,
    pub pnpm: PathBuf,
}

/// An engine that runs, and how it is reached.
pub struct Reached {
    pub platform: Link,
    pub issuer: Link,
    pub session: Session,
    /// The project's id.
    pub project: String,
}

impl Local {
    /// The engine of the project in `project`, as the last run left it.
    pub fn open(project: &Path) -> anyhow::Result<Self> {
        let project = project.canonicalize()?;
        Self::of(Folder::open(&project)?, project)
    }

    /// The engine a run in another terminal is running for the project in `project`.
    pub fn join(project: &Path) -> anyhow::Result<Self> {
        let project = project
            .canonicalize()
            .map_err(|_| FolderError::NotRunning)?;
        Self::of(Folder::running(&project)?, project)
    }

    fn of(folder: Folder, project: PathBuf) -> anyhow::Result<Self> {
        let name = project_name(project.parent().unwrap_or(&project));
        let state = if let Some(state) = folder.state()? {
            state
        } else {
            let (platform_port, issuer_port) = two_ports(first_port(&name))?;
            let state = State {
                platform_port,
                issuer_port,
                client_secret: secret()?,
                ..State::default()
            };
            folder.remember(&state)?;
            state
        };
        Ok(Self {
            state,
            beside: Beside::default(),
            tools: Tools {
                docker: DOCKER.into(),
                pnpm: "pnpm".into(),
            },
            file: folder.compose(),
            secrets: folder.secrets(),
            user: folder.owner()?,
            images: images()?,
            folder,
            name,
            project,
        })
    }

    pub fn compose(&self) -> Compose<'_> {
        let installation = Installation {
            secrets: &self.secrets,
            user: &self.user,
            images: &self.images,
        };
        Compose {
            docker: &self.tools.docker,
            name: &self.name,
            file: &self.file,
            settings: environment(&self.state, &installation),
        }
    }

    /// Keeps what this run knows for the next.
    pub fn remember(&self) -> anyhow::Result<()> {
        Ok(self.folder.remember(&self.state)?)
    }

    /// Removes what the runs kept, once their engine is gone.
    pub fn forget(&self) -> anyhow::Result<()> {
        Ok(self.folder.remove()?)
    }

    /// The folder that holds `aikuora/`, with the project's apps and test systems.
    pub fn project_root(&self) -> &Path {
        self.project.parent().unwrap_or(&self.project)
    }

    pub fn name(&self) -> &str {
        &self.name
    }

    /// The file what the program `name` prints goes to.
    pub fn output(&self, name: &str) -> PathBuf {
        self.folder.output(name)
    }

    /// The file that keeps what this run shows, empty again at each run.
    pub fn transcript(&self) -> anyhow::Result<File> {
        Ok(self.folder.start_output(TRANSCRIPT)?)
    }

    pub fn transcript_path(&self) -> PathBuf {
        self.output(TRANSCRIPT)
    }

    /// Where the run last kept that `egress` sends each call.
    pub fn kept_routes(&self) -> anyhow::Result<Routes> {
        Ok(self.folder.state()?.unwrap_or_default().routes)
    }

    /// The connectors and kinds of model provider whose real key is set.
    pub fn keyed_now(&self) -> anyhow::Result<BTreeSet<String>> {
        Ok(self.folder.added()?.keyed)
    }

    /// Keeps whether the real key of `name` is set; whether it was.
    pub fn keyed(&self, name: &str, set: bool) -> anyhow::Result<bool> {
        let mut added = self.folder.added()?;
        let was = if set {
            !added.keyed.insert(name.to_owned())
        } else {
            added.keyed.remove(name)
        };
        self.folder.add(&added)?;
        Ok(was)
    }

    /// The file only this user reads that holds the settings of the app `id`.
    pub fn keep_settings(&self, id: &str, text: &str) -> Result<PathBuf, FolderError> {
        self.folder.keep_settings(id, text)
    }

    /// Lets the app at `origin` sign the developer in and talk to the project, once; the settings it
    /// reads.
    pub async fn add_app(
        &self,
        reached: &Reached,
        origin: &Origin,
    ) -> anyhow::Result<Vec<(&'static str, String)>> {
        let id = origin.app_id();
        let mut added = self.folder.added()?;
        let app = if let Some(app) = added.apps.get(&id) {
            app.clone()
        } else {
            let governance = reached.governance();
            let app = Added {
                address: origin.to_string(),
                issuer_secret: secret()?,
                platform_secret: governance.add_app(&self.issuer_address(), &id).await?,
            };
            added.apps.insert(id.clone(), app.clone());
            self.folder.add(&added)?;
            app
        };
        let issuer = self.issuer().await?;
        issuer
            .client(&id, &app.issuer_secret, &app.callback())
            .await?;
        let engine = Engine {
            platform: &self.platform_address(),
            project: &reached.project,
            issuer: &self.issuer_address(),
        };
        Ok(app.settings(&id, &engine))
    }

    /// The engine as the last run left what it knows of it.
    pub fn reached(&self) -> anyhow::Result<Reached> {
        let project = self.state.project.clone();
        let project =
            project.context("aikuora dev is still starting: try again once it has deployed")?;
        Ok(Reached {
            platform: Link::new(&self.platform_address())?,
            issuer: Link::new(&self.issuer_address())?,
            session: self.session()?,
            project,
        })
    }

    async fn issuer(&self) -> anyhow::Result<Issuer> {
        Ok(Issuer {
            control: Link::new(&self.compose().control("issuer").await?)?,
        })
    }

    fn platform_address(&self) -> String {
        format!("http://localhost:{}", self.state.platform_port)
    }

    fn issuer_address(&self) -> String {
        format!("http://localhost:{}", self.state.issuer_port)
    }

    /// Starts the engine and prepares what every run needs. What it makes only once is remembered as
    /// soon as it is made, so a start that was cut short is taken up where it stopped.
    pub async fn start(&mut self, front: &mut Front) -> anyhow::Result<Reached> {
        self.start_containers(front).await?;
        if self.state.operator.is_none() {
            self.state.operator = Some(self.compose().operator().await?);
            self.remember()?;
        }
        let project = self.made_project().await?;
        self.introduce(&project).await?;
        let reached = self.reached()?;
        self.add_terminal(&reached).await?;
        Ok(reached)
    }

    /// Adds the terminal as an app of the project, at the first start.
    async fn add_terminal(&mut self, reached: &Reached) -> anyhow::Result<()> {
        if self.state.app_secret.is_none() {
            let added = reached
                .governance()
                .add_app(&self.issuer_address(), TERMINAL_APP)
                .await?;
            self.state.app_secret = Some(added);
            self.remember()?;
        }
        Ok(())
    }

    /// The engine's operator, as its first start named it.
    fn session(&self) -> anyhow::Result<Session> {
        let operator = self.state.operator.as_deref().unwrap_or_default();
        Ok(Session {
            address: Address::parse(&self.platform_address())?,
            credential: Credential::parse(operator)?,
        })
    }

    async fn start_containers(&self, front: &mut Front) -> anyhow::Result<()> {
        let compose = self.compose();
        if !compose.downloaded().await? {
            front.tell(&News::Engine(EngineState::Downloading));
            download(&compose, front).await?;
        }
        front.tell(&News::Engine(EngineState::Starting));
        compose.make_keys(&self.secrets).await?;
        // A run that was killed left its engine up. Its credential store is prepared at each start,
        // which takes from a running engine the access it holds, so every start is a whole one.
        self.stop().await?;
        compose.start().await?;
        Ok(())
    }

    /// Stops the engine and keeps its data. Its containers go too once the operator's credential,
    /// which only the first start's print, was read.
    pub async fn stop(&self) -> anyhow::Result<()> {
        if self.state.operator.is_some() {
            self.compose().rest().await?;
        } else {
            self.compose().stop().await?;
        }
        Ok(())
    }

    /// The project's id, made at the first start.
    async fn made_project(&mut self) -> anyhow::Result<String> {
        if let Some(project) = &self.state.project {
            return Ok(project.clone());
        }
        let operator = Operator {
            platform: &Link::new(&self.platform_address())?,
            session: &self.session()?,
        };
        let made = operator
            .create_project(&self.name, &self.issuer_address())
            .await?;
        self.state.project = Some(made.clone());
        self.remember()?;
        Ok(made)
    }

    /// Tells the issuer who the developer is, which app the terminal is and those they added.
    async fn introduce(&self, project: &str) -> anyhow::Result<()> {
        let issuer = self.issuer().await?;
        issuer.person(DEVELOPER, project).await?;
        issuer
            .client(TERMINAL_APP, &self.state.client_secret, REDIRECT)
            .await?;
        for (id, app) in self.folder.added()?.apps {
            issuer
                .client(&id, &app.issuer_secret, &app.callback())
                .await?;
        }
        Ok(())
    }

    /// The terminal as an app of the project, for the developer.
    pub fn talking(&self, reached: &Reached) -> Talking {
        let app = App {
            client_id: TERMINAL_APP.to_owned(),
            client_secret: self.state.client_secret.clone(),
            secret: self.state.app_secret.clone().unwrap_or_default(),
        };
        let links = (reached.platform.clone(), reached.issuer.clone());
        Talking::new(links, &reached.project, app, DEVELOPER)
    }
}

/// Downloads the engine, its progress seen by whoever is told.
async fn download(compose: &Compose<'_>, front: &mut Front) -> anyhow::Result<()> {
    if !front.is_application() {
        return Ok(compose.download().await?);
    }
    let telling = compose.download_telling(|text| {
        front.tell(&News::Printed {
            program: DOCKER.to_owned(),
            text,
        });
    });
    Ok(telling.await?)
}

impl Reached {
    /// The project's governance, for the developer.
    pub fn governance(&self) -> Governance<'_> {
        Governance {
            platform: &self.platform,
            issuer: &self.issuer,
            project: &self.project,
            client: GOVERNANCE_CLIENT,
            person: DEVELOPER,
        }
    }

    pub fn operator(&self) -> Operator<'_> {
        Operator {
            platform: &self.platform,
            session: &self.session,
        }
    }
}
