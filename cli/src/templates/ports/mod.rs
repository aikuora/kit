//! What `aikuora init` needs: where templates come from, a way to pick one, and the folder it
//! writes.

use std::path::{Path, PathBuf};

use super::domain::{Template, TemplateFile, TemplateName};

/// Why a port could not do its part.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
#[error("{0}")]
pub struct PortError(pub String);

/// Where templates come from.
pub trait Templates {
    /// Every template, with the feature it shows.
    async fn list(&self) -> Result<Vec<Template>, PortError>;

    /// A template's files, or `None` when there is no template of that name.
    async fn files(&self, name: &TemplateName) -> Result<Option<Vec<TemplateFile>>, PortError>;
}

/// A list to pick one template from, as the credential has its prompt.
pub trait Choose {
    /// Whether someone is there to pick: standard input and the prompt's output are a terminal.
    fn interactive(&self) -> bool;

    /// The index, in `templates`, of the one picked.
    fn pick(&self, templates: &[Template]) -> Result<usize, PortError>;
}

/// The builder's folder, which the template's folders go in.
pub trait Folder {
    /// Whether anything exists at `path`.
    fn exists(&self, path: &Path) -> Result<bool, PortError>;

    /// Creates each folder of `made`, all directly in `folder`, and writes `files`, each below one
    /// of them. It refuses one that exists, and leaves none it made behind when it fails.
    fn create(
        &self,
        folder: &Path,
        made: &[PathBuf],
        files: &[TemplateFile],
    ) -> Result<(), PortError>;

    /// Writes `text` in a new file at `path`; `false` when one is there, which stays as it is.
    fn add(&self, path: &Path, text: &str) -> Result<bool, PortError>;
}
