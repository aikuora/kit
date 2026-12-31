//! A deploy: the project's id, pnpm's install and build, a deploy credential, the upload, and
//! waiting until the platform built or refused the version.

use std::path::Path;

use super::domain::{BUNDLE, BUNDLE_MAX_BYTES, Built, State, Version, digest, why};
use super::ports::{BuildFailure, Builder, Pause, Platform};
use crate::platform::PlatformError;
use crate::projects::{Files, PortError, ProjectsError, project_id};
use crate::session::{Credential, Session};

/// How many times a deploy asks whether its version was built, with a pause between each.
pub const POLLS: u32 = 600;
/// From this status on, an answer does not say that nothing was done.
const FAILED: u16 = 500;
const NOT_FOUND: u16 = 404;

/// The ports a deploy needs, apart so the use case takes them as one.
pub struct Ports<B, P, F, S> {
    pub builder: B,
    pub platform: P,
    pub files: F,
    pub pause: S,
}

/// What to deploy, where, and which project it becomes a version of.
pub struct Target<'a> {
    pub folder: &'a Path,
    pub session: &'a Session,
    /// The project chosen with `--project`, instead of the folder's project file's.
    pub project: Option<&'a str>,
    /// The version to go on with when the bundle is still its own and it still runs, `None` to always
    /// make one.
    pub last: Option<&'a Built>,
}

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum DeployError {
    #[error(
        "{0} holds no package.json: run aikuora deploy in the folder that holds aikuora/, or give the project's folder"
    )]
    NotAProject(String),
    #[error(
        "pnpm is not installed: aikuora deploy builds the project with pnpm (https://pnpm.io/installation)"
    )]
    NoPnpm,
    #[error("pnpm install failed ({0}){cause}; its output is above", cause = cause(.0))]
    Install(BuildFailure),
    #[error("the build failed ({0}); its output is above")]
    Build(BuildFailure),
    #[error(
        "the build wrote no {0}: the project's vite.config.ts must be `export {{ default }} from \"@aikuora/sdk/vite\";`"
    )]
    NoBundle(String),
    #[error("the bundle has {0} bytes; the platform takes at most 8 MiB")]
    TooLarge(usize),
    #[error(transparent)]
    Projects(#[from] ProjectsError),
    #[error("{0}")]
    Files(#[from] PortError),
    #[error(transparent)]
    Platform(#[from] PlatformError),
    #[error("version {0} is still building; run aikuora deploy again later to see its answer")]
    StillBuilding(u32),
    /// The platform may have taken the version in, and it is not known how it stands; its number, when it
    /// was told.
    #[error("{error}")]
    Unsure {
        version: Option<u32>,
        error: Box<DeployError>,
    },
}

/// What pnpm's output says of the install that failed, as it follows in a sentence.
fn cause(failure: &BuildFailure) -> String {
    why(&failure.said).map_or_else(String::new, |why| format!(": {why}"))
}

impl DeployError {
    /// What pnpm printed before it failed. A build's is kept only when it was not shown as it ran.
    pub fn output(&self) -> &str {
        match self {
            Self::Install(failure) | Self::Build(failure) => &failure.said,
            _ => "",
        }
    }
}

/// Deploys the folder's project to the session's platform; the version once built or refused, and what it
/// was built from. The last one goes on when nothing it was built from changed.
pub async fn deploy<B: Builder, P: Platform, F: Files, S: Pause>(
    ports: &Ports<B, P, F, S>,
    target: &Target<'_>,
) -> Result<(Version, Built), DeployError> {
    let folder = target.folder;
    if ports.files.read(&folder.join("package.json"))?.is_none() {
        return Err(DeployError::NotAProject(folder.display().to_string()));
    }
    let project = project_id(
        &ports.files,
        folder,
        &target.session.address,
        target.project,
    )?;
    let bundle = bundle(ports, folder).await?;
    let credential = ports
        .platform
        .deploy_credential(target.session, &project)
        .await?;
    let access = (&credential, &*project);
    let digest = digest(&bundle);
    if let Some(last) = target.last.filter(|last| last.bundle == digest)
        && let Some(version) = running(&ports.platform, access, last.version).await
    {
        return Ok((version, last.clone()));
    }
    let number = sent(&ports.platform, access, bundle).await?;
    let version = built(ports, access, number).await;
    let version = version.map_err(|error| DeployError::Unsure {
        version: Some(number),
        error: Box::new(error),
    })?;
    let built = Built {
        version: number,
        bundle: digest,
    };
    Ok((version, built))
}

/// Sends the bundle; the number of the version the platform makes of it.
async fn sent(
    platform: &impl Platform,
    (credential, project): (&Credential, &str),
    bundle: String,
) -> Result<u32, DeployError> {
    let uploaded = platform.upload(credential, project, bundle).await;
    uploaded.map_err(|error| {
        let refused = matches!(error, PlatformError::Refused { status, .. } if status < FAILED);
        let error = DeployError::from(error);
        if refused {
            return error;
        }
        DeployError::Unsure {
            version: None,
            error: Box::new(error),
        }
    })
}

/// The version `number` when it is the one that runs, which no later one may take the place of. When the
/// platform does not say, there is none, and what is sent then finds out why.
async fn running(
    platform: &impl Platform,
    access: (&Credential, &str),
    number: u32,
) -> Option<Version> {
    let version = read(platform, access, number).await.ok()??;
    let next = read(platform, access, number + 1).await.ok()?;
    (version.state == State::Active && next.is_none()).then_some(version)
}

/// Waits until the platform built or refused the version `number`.
async fn built<B, P: Platform, F, S: Pause>(
    ports: &Ports<B, P, F, S>,
    (credential, project): (&Credential, &str),
    number: u32,
) -> Result<Version, DeployError> {
    for _ in 0..POLLS {
        let version = ports.platform.version(credential, project, number).await?;
        if version.state != State::Building {
            return Ok(version);
        }
        ports.pause.pause().await;
    }
    Err(DeployError::StillBuilding(number))
}

/// How the version `number` of `project` stands now; `None` when there is none.
pub async fn version(
    platform: &impl Platform,
    (session, project): (&Session, &str),
    number: u32,
) -> Result<Option<Version>, PlatformError> {
    let credential = platform.deploy_credential(session, project).await?;
    read(platform, (&credential, project), number).await
}

async fn read(
    platform: &impl Platform,
    (credential, project): (&Credential, &str),
    number: u32,
) -> Result<Option<Version>, PlatformError> {
    match platform.version(credential, project, number).await {
        Err(PlatformError::Refused {
            status: NOT_FOUND, ..
        }) => Ok(None),
        read => read.map(Some),
    }
}

/// Installs and builds the project with pnpm; the bundle the build wrote.
async fn bundle<B: Builder, P, F: Files, S>(
    ports: &Ports<B, P, F, S>,
    folder: &Path,
) -> Result<String, DeployError> {
    if !ports.builder.available().await {
        return Err(DeployError::NoPnpm);
    }
    ports
        .builder
        .install(folder)
        .await
        .map_err(DeployError::Install)?;
    ports
        .builder
        .build(folder)
        .await
        .map_err(DeployError::Build)?;
    let path = folder.join(BUNDLE);
    let bundle = ports
        .files
        .read(&path)?
        .ok_or_else(|| DeployError::NoBundle(path.display().to_string()))?;
    if bundle.len() > BUNDLE_MAX_BYTES {
        return Err(DeployError::TooLarge(bundle.len()));
    }
    Ok(bundle)
}

#[cfg(test)]
mod tests;
