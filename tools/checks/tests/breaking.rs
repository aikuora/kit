//! The command's contract against the one where its branch left `main`: it may grow, and breaks
//! nobody without a new major. Each test writes its own git history.

#[expect(
    dead_code,
    reason = "the tests of every check share it, and these use part of it"
)]
mod common;
mod history;

use std::fs;
use std::path::Path;

use anyhow::{Result, ensure};
use common::{Expected, assert_fails_after, assert_passes_after};
use history::git;

const CHECK: &str = "breaking";
const CASE: &str = "contract";
const CONTRACT: &str = "contracts/command.schema.json";
/// What replaces the first text by the second, in order, on a branch.
type Edits = [(&'static str, &'static str)];

/// Commits the fixture's contract on `main`, and makes `edits` to it on a branch.
fn branch(root: &Path, edits: &Edits) -> Result<()> {
    git(root, &["init", "--quiet", "--initial-branch", "main"])?;
    git(root, &["add", "."])?;
    git(
        root,
        &["commit", "--quiet", "--message", "feat: a contract"],
    )?;
    git(root, &["checkout", "--quiet", "-b", "work"])?;
    let file = root.join(CONTRACT);
    let mut text = fs::read_to_string(&file)?;
    for (from, to) in edits {
        ensure!(text.contains(from), "{from} is not in the fixture");
        text = text.replacen(from, to, 1);
    }
    Ok(fs::write(file, text)?)
}

fn passes(edits: &Edits) -> Result<()> {
    assert_passes_after(CHECK, CASE, |root| branch(root, edits))
}

fn fails(edits: &Edits, mentions: &'static str) -> Result<()> {
    let expected = Expected {
        rule: CHECK,
        path: Some(CONTRACT),
        line: None,
        mentions: Some(mentions),
    };
    assert_fails_after(CHECK, CASE, &expected, |root| branch(root, edits))
}

const NEW_KIND: (&str, &str) = (
    r#""oneOf": ["#,
    r#""oneOf": [{ "properties": { "method": { "const": "offer" } }, "required": ["method"] },"#,
);
const NAME: &str = r#""name": { "type": "string" },"#;
const TEXT: &str = r#""text": { "type": "string", "maxLength": 100 }"#;

#[test]
fn passes_when_it_only_grows() -> Result<()> {
    passes(&[])?;
    passes(&[NEW_KIND])?;
    // What is told gains a property that is always there, and what is asked, one that may be.
    passes(&[
        (
            NAME,
            r#""name": { "type": "string" }, "note": { "type": "string" },"#,
        ),
        (r#"["name", "children"]"#, r#"["name", "children", "note"]"#),
        (
            TEXT,
            r#""text": { "type": "string", "maxLength": 200 }, "agent": { "type": "string" }"#,
        ),
    ])
}

#[test]
fn passes_a_break_with_a_new_major() -> Result<()> {
    passes(&[("1.0.0", "2.0.0"), (NAME, "")])
}

#[test]
fn passes_the_first_contract() -> Result<()> {
    assert_passes_after(CHECK, CASE, |root| {
        let kept = fs::read(root.join(CONTRACT))?;
        fs::remove_file(root.join(CONTRACT))?;
        fs::write(root.join("README.md"), "")?;
        git(root, &["init", "--quiet", "--initial-branch", "main"])?;
        git(root, &["add", "."])?;
        git(root, &["commit", "--quiet", "--message", "docs: a page"])?;
        Ok(fs::write(root.join(CONTRACT), kept)?)
    })
}

#[test]
fn fails_when_what_is_told_loses_something() -> Result<()> {
    fails(&[(NAME, "")], "in Node")?;
    fails(&[(r#"["name", "children"]"#, r#"["name"]"#)], "in Node")?;
    fails(
        &[(NAME, r#""name": { "type": "integer" },"#)],
        "in Node.name",
    )?;
    fails(&[(r#""const": "step""#, r#""const": "move""#)], "in Notice")?;
    fails(
        &[(r##""$ref": "#/$defs/Node""##, r##""$ref": "#/$defs/Say""##)],
        "in Notice",
    )
}

#[test]
fn fails_when_what_is_asked_asks_for_more() -> Result<()> {
    fails(&[(r#"["text"]"#, r#"["text", "agent"]"#)], "in Say")?;
    fails(
        &[(TEXT, r#""text": { "type": "string", "maxLength": 9 }"#)],
        "in Say.text",
    )?;
    fails(
        &[(r#""const": "stop""#, r#""const": "end""#)],
        "in RequestMessage",
    )
}
