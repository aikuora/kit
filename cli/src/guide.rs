//! What the guide's pages say of `aikuora`, held against `aikuora` itself: every command and option
//! is on some page, every one a page names exists, and each message a page quotes is one the command
//! writes. The pages of the packages count too, since they name commands.

use std::collections::BTreeSet;
use std::fs;
use std::path::Path;

use clap::{Command, CommandFactory};

use crate::{Arguments, docs};

/// Where a quoted message holds a name or a number of the reader's own.
const BLANK: char = '…';
/// What every command takes.
const COMMON: [&str; 4] = ["--help", "-h", "--version", "-V"];
const PACKAGE_PAGES: [&str; 2] = [
    "../sdks/typescript/sdk/docs",
    "../sdks/typescript/client/docs",
];

/// Every page of the guide, by its name.
fn pages() -> Vec<(String, String)> {
    let mut pages: Vec<(String, String)> = docs::command_pages()
        .into_iter()
        .map(|page| (page.name, page.text))
        .collect();
    for folder in PACKAGE_PAGES {
        let folder = Path::new(env!("CARGO_MANIFEST_DIR")).join(folder);
        for entry in fs::read_dir(folder).unwrap() {
            let path = entry.unwrap().path();
            pages.push((
                path.display().to_string(),
                fs::read_to_string(path).unwrap(),
            ));
        }
    }
    pages
}

/// What `page` writes as code within its sentences and tables.
fn spans(page: &str) -> Vec<&str> {
    let mut code = false;
    let lines = page.lines().filter(|line| {
        let fence = line.starts_with("```");
        code ^= fence;
        !code && !fence
    });
    lines
        .flat_map(|line| line.split('`').skip(1).step_by(2))
        .collect()
}

/// The lines of `page`'s blocks of shell.
fn shell(page: &str) -> Vec<&str> {
    let blocks = page.split("```sh\n").skip(1);
    blocks
        .filter_map(|block| block.split("\n```").next())
        .flat_map(str::lines)
        .collect()
}

/// A command of `aikuora`'s written somewhere, such as `projects create`, with the options written
/// beside it.
type Use = (String, BTreeSet<String>);

/// What `text` runs, when it is a command of `aikuora`'s; an error names what does not exist.
fn used(root: &Command, text: &str) -> Result<Option<Use>, String> {
    let mut words = text.split_whitespace().peekable();
    if words.next() != Some("aikuora") {
        return Ok(None);
    }
    let (mut command, mut path) = (root, Vec::new());
    while let Some(word) = words.peek() {
        let Some(below) = command.find_subcommand(word) else {
            break;
        };
        command = below;
        path.push(*word);
        words.next();
    }
    if command.has_subcommands() && words.peek().is_some_and(|word| !word.starts_with('-')) {
        return Err(format!("`{text}` is no command"));
    }
    let options: BTreeSet<String> = words
        .filter(|word| word.starts_with('-') && !COMMON.contains(word))
        .map(str::to_owned)
        .collect();
    let unknown = options
        .iter()
        .find(|option| !options_of(command).any(|names| names.contains(option)));
    match unknown {
        Some(option) => Err(format!("`{text}` has no option {option}")),
        None => Ok(Some((path.join(" "), options))),
    }
}

/// Each option `command` takes, by every name it has.
fn options_of(command: &Command) -> impl Iterator<Item = Vec<String>> {
    command
        .get_arguments()
        .filter(|argument| !argument.is_positional())
        .map(|argument| {
            let long = argument.get_long().map(|name| format!("--{name}"));
            let short = argument.get_short().map(|name| format!("-{name}"));
            long.into_iter().chain(short).collect()
        })
}

/// Every command with nothing below it, by its path.
fn leaves<'a>(command: &'a Command, path: &str) -> Vec<(String, &'a Command)> {
    if !command.has_subcommands() {
        return vec![(path.to_owned(), command)];
    }
    let below = command.get_subcommands();
    below
        .flat_map(|below| leaves(below, format!("{path} {}", below.get_name()).trim_start()))
        .collect()
}

#[test]
fn every_command_and_option_a_page_names_exists() {
    let root = Arguments::command();
    for (name, page) in pages() {
        for text in spans(&page).into_iter().chain(shell(&page)) {
            let used = used(&root, text);
            assert!(used.is_ok(), "{name}: {}", used.unwrap_err());
        }
        for line in shell(&page)
            .iter()
            .filter(|line| line.starts_with("aikuora "))
        {
            let parsed = Arguments::command().try_get_matches_from(line.split_whitespace());
            assert!(parsed.is_ok(), "{name}: {line}: {}", parsed.unwrap_err());
        }
    }
}

#[test]
fn every_command_and_option_is_on_some_page() {
    let root = Arguments::command();
    let pages = pages();
    let uses: Vec<Use> = pages
        .iter()
        .flat_map(|(_, page)| spans(page).into_iter().chain(shell(page)))
        .filter_map(|text| used(&root, text).ok().flatten())
        .collect();
    for (path, command) in leaves(&root, "") {
        let own: Vec<&Use> = uses.iter().filter(|(used, _)| *used == path).collect();
        assert!(!own.is_empty(), "no page names `aikuora {path}`");
        for names in options_of(command) {
            let told = own
                .iter()
                .any(|(_, options)| names.iter().any(|name| options.contains(name)));
            assert!(told, "no page names {names:?} of `aikuora {path}`");
        }
    }
}

/// The messages in the first column of `page`'s table of errors, by the parts that never change.
fn messages(page: &str) -> Vec<&str> {
    let failures = page
        .split_once("\n## When something fails\n")
        .map_or("", |(_, after)| after);
    let rows = failures.split("\n## ").next().unwrap_or_default().lines();
    rows.filter(|line| line.starts_with("| `"))
        .filter_map(|line| line.split(" | ").next())
        .flat_map(|cell| cell.split('`').skip(1).step_by(2))
        .flat_map(|message| message.split(BLANK))
        .map(str::trim)
        .filter(|part| !part.is_empty())
        .collect()
}

/// Every line of code of `folder`, each text broken over lines joined again.
fn code(folder: &Path) -> String {
    let mut code = String::new();
    for entry in fs::read_dir(folder).unwrap() {
        let path = entry.unwrap().path();
        if path.is_dir() {
            code += &self::code(&path);
        } else if !path.ends_with("src/guide.rs") {
            code += &fs::read_to_string(path).unwrap();
        }
    }
    let mut lines = code.split("\\\n");
    let first = lines.next().unwrap_or_default().to_owned();
    lines.fold(first, |joined, line| joined + line.trim_start())
}

#[test]
fn every_message_a_page_of_the_command_quotes_is_one_it_writes() {
    let code = code(&Path::new(env!("CARGO_MANIFEST_DIR")).join("src"));
    for page in docs::command_pages() {
        let messages = messages(&page.text);
        assert!(!messages.is_empty(), "{} explains no failure", page.name);
        for message in messages {
            assert!(
                code.contains(message),
                "{}: nothing writes `{message}`",
                page.name
            );
        }
    }
}

/// A program speaks for a person only to the engine of this machine, which only `aikuora dev` runs.
#[test]
fn only_the_local_run_takes_a_program_in_place_of_a_terminal() {
    let root = Arguments::command();
    let takes = |command: &Command| options_of(command).any(|names| names == ["--stdio"]);
    let taking = leaves(&root, "").into_iter();
    let taking: Vec<String> = taking
        .filter(|(_, command)| takes(command))
        .map(|(path, _)| path)
        .collect();
    assert_eq!(taking, ["dev"]);
}

#[test]
fn a_command_or_an_option_that_does_not_exist_is_told() {
    let root = Arguments::command();
    for text in [
        "aikuora start",
        "aikuora dev --port 1",
        "aikuora keys add x",
    ] {
        assert!(used(&root, text).is_err(), "{text}");
    }
    let (path, options) = used(&root, "aikuora init -T notes").unwrap().unwrap();
    assert_eq!((path.as_str(), options.contains("-T")), ("init", true));
}
