//! What a deploy needs: pnpm, the platform's operation and deploy APIs, and a pause between asking
//! whether the version was built.

use std::path::Path;

use super::domain::Version;
use crate::platform::PlatformError;
use crate::session::{Credential, Session};

/// Why pnpm did not finish its part. Its own output has already been shown, and is here too for an
/// install, and for a build that was not shown as it ran.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
#[error("{why}")]
pub struct BuildFailure {
    pub why: String,
    pub said: String,
}

/// pnpm, run in the project's folder with the builder's Node.
pub trait Builder {
    async fn available(&self) -> bool;

    /// `pnpm install`, which enforces the Node range the project declares.
    async fn install(&self, folder: &Path) -> Result<(), BuildFailure>;

    /// The project's build, which writes the bundle.
    async fn build(&self, folder: &Path) -> Result<(), BuildFailure>;
}

/// The platform: a deploy credential from the operation API, then the deploy API with it.
pub trait Platform {
    async fn deploy_credential(
        &self,
        session: &Session,
        project: &str,
    ) -> Result<Credential, PlatformError>;

    /// Uploads the bundle; the number of the version it adds.
    async fn upload(
        &self,
        credential: &Credential,
        project: &str,
        bundle: String,
    ) -> Result<u32, PlatformError>;

    async fn version(
        &self,
        credential: &Credential,
        project: &str,
        number: u32,
    ) -> Result<Version, PlatformError>;
}

/// Waits before asking again.
pub trait Pause {
    async fn pause(&self);
}
