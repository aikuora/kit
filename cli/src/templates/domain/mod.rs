//! A template: its name, the feature its description says, its files, and the texts `aikuora init`
//! prints.

use std::collections::BTreeSet;
use std::fmt::Write;
use std::path::{Path, PathBuf};

/// The template `aikuora init` copies when none is named.
pub const DEFAULT: &str = "starter";
/// The folder a template's project becomes, below the folder `aikuora init` is given.
pub const PROJECT_FOLDER: &str = "aikuora";
/// The file coding agents read first in a project, which `aikuora init` writes to send them to the
/// guide, the same for every template.
pub const AGENTS_FILE: &str = "AGENTS.md";
pub const AGENTS_TEXT: &str = include_str!("../agents.md");
/// Every folder a template may fill below the one `aikuora init` is given: its project, the apps
/// that talk to it, and the systems its connectors call while it is tried.
const FOLDERS: [&str; 3] = [PROJECT_FOLDER, "apps", "systems"];
/// The longest name a template may have.
const NAME_MAX: usize = 64;

/// A name that cannot be a template's.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
#[error("`{0}` is not a template's name: lowercase letters, digits and `-`, at most 64")]
pub struct InvalidName(pub String);

/// A template's name: one folder of `examples/`.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct TemplateName(String);

impl TemplateName {
    pub fn parse(text: &str) -> Result<Self, InvalidName> {
        let valid = !text.is_empty()
            && text.len() <= NAME_MAX
            && !text.starts_with('-')
            && text
                .bytes()
                .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-');
        if valid {
            Ok(Self(text.to_owned()))
        } else {
            Err(InvalidName(text.to_owned()))
        }
    }

    pub fn default_template() -> Self {
        Self(DEFAULT.to_owned())
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl std::fmt::Display for TemplateName {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter.pad(&self.0)
    }
}

/// A template and the feature it shows.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Template {
    pub name: TemplateName,
    pub description: String,
}

/// A path below one of a template's folders, that folder's name first, made only of plain names, so
/// a file can never land outside it.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct FilePath(Vec<String>);

impl FilePath {
    /// The path of `text`, separated by `/`, or `None` when it is not below one of a template's
    /// folders, or holds `.`, `..`, an empty name, a character that means a path elsewhere on some system, or a control
    /// character, since `aikuora init` prints each path and an archive must not draw on the
    /// terminal.
    pub fn parse(text: &str) -> Option<Self> {
        let names: Vec<String> = text.split('/').map(str::to_owned).collect();
        let plain = |name: &String| {
            !name.is_empty()
                && name != "."
                && name != ".."
                && !name.contains(['\\', ':'])
                && !name.chars().any(char::is_control)
        };
        let placed = names.len() > 1 && FOLDERS.contains(&names[0].as_str());
        (placed && names.iter().all(plain)).then_some(Self(names))
    }

    pub fn names(&self) -> &[String] {
        &self.0
    }
}

impl std::fmt::Display for FilePath {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter.write_str(&self.0.join("/"))
    }
}

/// One file of a template.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TemplateFile {
    pub path: FilePath,
    pub bytes: Vec<u8>,
}

/// A template's description as one line of text: its first line, without control characters.
pub fn one_line(description: &str) -> String {
    description
        .lines()
        .next()
        .unwrap_or_default()
        .chars()
        .filter(|character| !character.is_control())
        .collect::<String>()
        .trim()
        .to_owned()
}

/// One template's line: its name and the feature it shows.
pub fn line(template: &Template, width: usize) -> String {
    format!("{:<width$}  {}", template.name, template.description)
}

/// One line per template, by name.
pub fn list(templates: &[Template]) -> String {
    let width = templates
        .iter()
        .map(|template| template.name.as_str().len())
        .max()
        .unwrap_or_default();
    let mut sorted: Vec<&Template> = templates.iter().collect();
    sorted.sort_by(|left, right| left.name.cmp(&right.name));
    sorted
        .into_iter()
        .fold(String::new(), |mut text, template| {
            let _ = writeln!(text, "{}", line(template, width));
            text
        })
}

/// The template's folders that hold one of `files`, each once.
pub fn folders<'a>(files: impl IntoIterator<Item = &'a FilePath>) -> Vec<&'static str> {
    let held: BTreeSet<&str> = files
        .into_iter()
        .filter_map(|file| file.names().first().map(String::as_str))
        .collect();
    FOLDERS
        .into_iter()
        .filter(|name| held.contains(name))
        .collect()
}

/// What `aikuora init` prints once it created the template's folders in `folder`: each file, then
/// the next commands. `pointed` says whether it also wrote the file that points to the guide.
pub fn created(
    folder: &Path,
    template: &TemplateName,
    files: &[FilePath],
    pointed: bool,
) -> String {
    let below = if folder == Path::new(".") {
        PathBuf::new()
    } else {
        folder.to_owned()
    };
    let made: Vec<String> = folders(files)
        .into_iter()
        .map(|name| below.join(name).display().to_string())
        .collect();
    let mut text = format!(
        "Created {} from the {template} template:\n",
        made.join(", ")
    );
    let mut sorted: Vec<&FilePath> = files.iter().collect();
    sorted.sort();
    for file in sorted {
        let _ = writeln!(text, "  {}", below.join(file.to_string()).display());
    }
    let agents = below.join(AGENTS_FILE).display().to_string();
    if pointed {
        let _ = writeln!(text, "  {agents}");
    } else {
        let _ = writeln!(
            text,
            "{agents} was there and stays as it is. For a coding agent, add to it: read aikuora docs first."
        );
    }
    text.push_str("Next:\n");
    if folder != Path::new(".") {
        let _ = writeln!(text, "  cd {}", shell_word(&folder.display().to_string()));
    }
    text.push_str("  aikuora dev\n");
    text
}

/// `text` as one word a shell reads as it is: unchanged when no shell gives its characters a
/// meaning, otherwise between single quotes, so a copied `cd` works with any folder.
fn shell_word(text: &str) -> String {
    const PLAIN: &str = "._/-+@%=,:";
    let plain = !text.is_empty()
        && text
            .chars()
            .all(|character| character.is_ascii_alphanumeric() || PLAIN.contains(character));
    if plain {
        text.to_owned()
    } else {
        format!("'{}'", text.replace('\'', r"'\''"))
    }
}

#[cfg(test)]
mod tests;
