//! Which of the project's files a failed build is about: the first one it names.

use schemars::JsonSchema;
use serde::Serialize;

/// How much of what a build printed is told.
const TOLD_BYTES: usize = 64 * 1024;

/// A place in the project.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Blamed {
    /// The file, from the folder that holds `aikuora/`.
    pub path: String,
    /// Its line, from 1, when the build says it.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub line: Option<u32>,
    /// Its column, from 1, when the build says it.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub column: Option<u32>,
}

/// The end of what a build printed, which says why it failed, as much as is told of it.
pub fn tail(said: &str) -> &str {
    let mut from = said.len().saturating_sub(TOLD_BYTES);
    while !said.is_char_boundary(from) {
        from += 1;
    }
    &said[from..]
}

/// The first file of the project at `project`, the folder `name`, that `said` names, with the first
/// place said of it. `is_file` tells whether a path below the project is a file of it.
pub fn blamed(
    said: &str,
    (project, name): (&str, &str),
    is_file: impl Fn(&str) -> bool,
) -> Option<Blamed> {
    // Whole paths are cut first, since a folder's name may hold a space.
    let said = without_colors(said).replace(&format!("{project}/"), "");
    let mentions = || said.split(between).map(place);
    let ours = |path: &str| {
        let foreign = |part| ["", "..", "node_modules", ".aikuora"].contains(&part);
        !path.split('/').any(foreign) && is_file(path)
    };
    let (path, first, column) = mentions().find(|(path, ..)| ours(path))?;
    let (line, column) = match first {
        Some(_) => (first, column),
        None => mentions()
            .find(|(other, line, _)| *other == path && line.is_some())
            .map_or((None, None), |(_, line, column)| (line, column)),
    };
    Some(Blamed {
        path: format!("{name}/{path}"),
        line,
        column,
    })
}

/// Whether a character never belongs to a path a build names.
fn between(character: char) -> bool {
    character.is_whitespace() || "'\"`()[]{}<>,;".contains(character)
}

/// A path, and the line and the column after it, as in `tools/save.ts:3:25`.
fn place(mention: &str) -> (&str, Option<u32>, Option<u32>) {
    let mention = mention.trim_end_matches([':', '.']);
    let mut parts = mention.splitn(3, ':');
    let path = parts.next().unwrap_or_default();
    let mut number = || parts.next().and_then(|part| part.parse().ok());
    let line = number();
    (path.trim_start_matches("./"), line, number())
}

/// `text` without the codes that color it.
fn without_colors(text: &str) -> String {
    let mut plain = String::with_capacity(text.len());
    let mut pieces = text.split("\u{1b}[");
    plain.push_str(pieces.next().unwrap_or_default());
    for piece in pieces {
        let end = piece.find(|character: char| character.is_ascii_alphabetic());
        plain.push_str(end.map_or("", |end| &piece[end + 1..]));
    }
    plain
}

#[cfg(test)]
mod tests {
    use super::*;

    const PROJECT: (&str, &str) = ("/home/ada/My Notes/aikuora", "aikuora");

    fn found(said: &str) -> Option<(String, Option<u32>, Option<u32>)> {
        let files = ["index.ts", "tools/save.ts", "node_modules/a/index.js"];
        blamed(said, PROJECT, |path| files.contains(&path))
            .map(|blamed| (blamed.path, blamed.line, blamed.column))
    }

    #[test]
    fn the_file_a_build_names_first_is_blamed() {
        let import = "\u{1b}[31m[UNRESOLVED_IMPORT]\u{1b}[0m Could not resolve '../connectors/gone.ts' in tools/save.ts\n   \
             ╭─[ tools/save.ts:3:25 ]\n   │ - index.ts\n    at error (file:///home/ada/My Notes/aikuora/node_modules/a/index.js:1:2)";
        let syntax = "[plugin aikuora:environment] /home/ada/My Notes/aikuora/index.ts\nRolldownError: Parse failed\n1: not a project";
        for (said, path, line, column) in [
            (import, "aikuora/tools/save.ts", Some(3), Some(25)),
            (syntax, "aikuora/index.ts", None, None),
        ] {
            assert_eq!(found(said), Some((path.to_owned(), line, column)), "{said}");
        }
    }

    #[test]
    fn what_is_told_of_a_long_build_is_its_end() {
        let said = format!("{}\u{f1} failed", "\u{f1}".repeat(TOLD_BYTES));
        assert!(tail(&said).len() <= TOLD_BYTES && tail(&said).ends_with("\u{f1} failed"));
        assert_eq!(tail("short"), "short");
    }

    #[test]
    fn a_failure_that_names_no_file_of_the_project_blames_none() {
        for said in [
            "",
            "exit status: 1",
            "at /home/ada/My Notes/aikuora/node_modules/a/index.js:1:2",
            "at /usr/lib/node/index.ts:3:1",
            "../index.ts is missing",
        ] {
            assert_eq!(found(said), None, "{said}");
        }
    }
}
