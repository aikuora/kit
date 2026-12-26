//! Starting a project from a template: the folder must hold nothing where the template goes, the
//! template is the default, a named one or one picked from the list, and its files become
//! `aikuora/`, with the `apps/` and `systems/` it has.

use std::path::{Path, PathBuf};

use super::domain::{
    AGENTS_FILE, AGENTS_TEXT, FilePath, PROJECT_FOLDER, Template, TemplateFile, TemplateName,
    folders,
};
use super::ports::{Choose, Folder, PortError, Templates};

/// The ports `aikuora init` needs, apart so the use case takes them as one.
pub struct Ports<T, C, F> {
    pub templates: T,
    pub choose: C,
    pub folder: F,
}

/// Which template to copy.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Pick {
    Default,
    /// Picked from the list, at a terminal.
    Ask,
    Named(TemplateName),
}

/// What `aikuora init` did.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Outcome {
    /// The template was copied: these files, below the folder.
    Created {
        template: TemplateName,
        files: Vec<FilePath>,
        /// Whether the file that points a coding agent to the guide is new; one that was there
        /// stays as it is.
        pointed: bool,
    },
    /// Nobody was there to pick, so only the list is shown and nothing is written.
    Listed(Vec<Template>),
}

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum InitError {
    #[error("{0} already exists: aikuora init never writes over what a folder holds")]
    Exists(String),
    #[error("there is no template named {0}: aikuora init --template lists them")]
    NoSuchTemplate(TemplateName),
    #[error("no template was found")]
    NoTemplates,
    #[error("{0}")]
    Port(#[from] PortError),
}

/// What asking gave: the template picked, or only the list when nobody is there to pick.
enum Asked {
    Picked(TemplateName),
    Listed(Vec<Template>),
}

async fn ask(templates: &impl Templates, choose: &impl Choose) -> Result<Asked, InitError> {
    let found = templates.list().await?;
    if found.is_empty() {
        return Err(InitError::NoTemplates);
    }
    if !choose.interactive() {
        return Ok(Asked::Listed(found));
    }
    let index = choose.pick(&found)?;
    found
        .get(index)
        .map(|picked| Asked::Picked(picked.name.clone()))
        .ok_or_else(|| PortError(format!("no template is number {index}")).into())
}

/// Refuses when anything is at `path`.
fn absent(folder: &impl Folder, path: &Path) -> Result<(), InitError> {
    if folder.exists(path)? {
        return Err(InitError::Exists(path.display().to_string()));
    }
    Ok(())
}

/// Writes `files` into `folder`, once nothing is where any of the template's folders goes.
fn copy(disk: &impl Folder, folder: &Path, files: &[TemplateFile]) -> Result<(), InitError> {
    let made: Vec<PathBuf> = folders(files.iter().map(|file| &file.path))
        .into_iter()
        .map(|name| folder.join(name))
        .collect();
    for path in &made {
        absent(disk, path)?;
    }
    Ok(disk.create(folder, &made, files)?)
}

/// Copies the template's folders into `folder`, or lists the templates when it has to ask and
/// nobody is there to answer. A folder with an `aikuora/` is refused before anything is fetched, and
/// one that holds another of the template's folders before anything is written.
pub async fn init<T: Templates, C: Choose, F: Folder>(
    ports: &Ports<T, C, F>,
    folder: &Path,
    pick: &Pick,
) -> Result<Outcome, InitError> {
    absent(&ports.folder, &folder.join(PROJECT_FOLDER))?;
    let name = match pick {
        Pick::Default => TemplateName::default_template(),
        Pick::Named(name) => name.clone(),
        Pick::Ask => match ask(&ports.templates, &ports.choose).await? {
            Asked::Picked(name) => name,
            Asked::Listed(found) => return Ok(Outcome::Listed(found)),
        },
    };
    let files = ports
        .templates
        .files(&name)
        .await?
        .ok_or_else(|| InitError::NoSuchTemplate(name.clone()))?;
    copy(&ports.folder, folder, &files)?;
    let pointed = ports.folder.add(&folder.join(AGENTS_FILE), AGENTS_TEXT)?;
    Ok(Outcome::Created {
        template: name,
        files: files.into_iter().map(|file| file.path).collect(),
        pointed,
    })
}

#[cfg(test)]
mod tests;
