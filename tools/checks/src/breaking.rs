//! The contract of `aikuora dev --stdio` only grows within a major version: what this branch changed in
//! it since it left `main` breaks no program written for the version before, unless its major is
//! new. What the command sends may gain properties and kinds of message, and lose none; what it
//! is asked may ask for no more than before.

use std::collections::BTreeSet;
use std::path::Path;

use json_schema_diff::{Change, ChangeKind, diff};
use serde_json::{Map, Value, json};

use crate::error::CheckError;
use crate::git::{git, git_line};
use crate::violation::Violation;

pub const RULE: &str = "breaking";

const CONTRACT: &str = "contracts/command.schema.json";
const VERSION: &str = "x-version";
/// Where `main` is, in a clone of the repository first, and in one with no remote after.
const MAINS: [&str; 2] = ["origin/main", "main"];
/// The definition of what a program asks, and with it of all it refers to.
const ASKED: &str = "RequestMessage";
const DEFINITIONS: &str = "$defs";
const REFERENCE: &str = "$ref";
/// The forms that say one of several schemas holds.
const CHOICES: [&str; 2] = ["oneOf", "anyOf"];
/// The properties that tell the kinds of a choice apart.
const TAGS: [&str; 4] = ["method", "state", "kind", "type"];

pub fn run(root: &Path) -> Result<Vec<Violation>, CheckError> {
    let file = root.join(CONTRACT);
    if !file.is_file() {
        return Ok(Vec::new());
    }
    let now = std::fs::read_to_string(&file).map_err(|error| CheckError::file(&file, error))?;
    let now = parsed(&now)?;
    let Some(before) = before(root)? else {
        return Ok(Vec::new());
    };
    if major(&now)? > major(&before)? {
        return Ok(Vec::new());
    }
    let said = breaks(&before, &now)?;
    let violation = |said: &String| {
        let message = format!(
            "{said}; a program written for the version before breaks: undo it, or give {VERSION} a new major"
        );
        Violation::new(CONTRACT, 0, RULE, message)
    };
    Ok(said.iter().map(violation).collect())
}

/// The contract where this branch left `main`; `None` when `main` had none.
fn before(root: &Path) -> Result<Option<Value>, CheckError> {
    let is_there = |main: &&&str| git(root, &["rev-parse", "--verify", "--quiet", main]).is_ok();
    let main = MAINS.iter().find(is_there).ok_or_else(|| {
        invalid("there is no main to compare it with: fetch it, as with git fetch origin main")
    })?;
    let left = git_line(root, &["merge-base", "HEAD", main])?;
    if git_line(root, &["ls-tree", "--name-only", &left, "--", CONTRACT])?.is_empty() {
        return Ok(None);
    }
    parsed(&git_line(root, &["show", &format!("{left}:{CONTRACT}")])?).map(Some)
}

fn invalid(detail: impl Into<String>) -> CheckError {
    CheckError::InvalidConfig {
        path: CONTRACT.to_owned(),
        detail: detail.into(),
    }
}

fn parsed(text: &str) -> Result<Value, CheckError> {
    serde_json::from_str(text).map_err(|error| invalid(error.to_string()))
}

fn major(schema: &Value) -> Result<u64, CheckError> {
    let version = schema[VERSION]
        .as_str()
        .and_then(|text| text.split('.').next());
    let major = version.and_then(|major| major.parse().ok());
    major.ok_or_else(|| invalid(format!("its {VERSION} is no version")))
}

/// Every change of `now` that breaks who follows `before`, each definition compared on its own, since
/// one may hold itself.
fn breaks(before: &Value, now: &Value) -> Result<Vec<String>, CheckError> {
    let asked = asked(before);
    let mut found = Vec::new();
    let empty = Map::new();
    let definitions = before[DEFINITIONS].as_object().unwrap_or(&empty);
    let roots = [("", before.clone(), now.clone())];
    let each = definitions.iter().map(|(name, schema)| {
        let now = &now[DEFINITIONS][name];
        (name.as_str(), schema.clone(), now.clone())
    });
    for (name, before, now) in roots.into_iter().chain(each) {
        if now.is_null() {
            // What still refers to it is another change, told where it is.
            continue;
        }
        let changes =
            diff(plain(before), plain(now)).map_err(|error| invalid(error.to_string()))?;
        let breaking = changes
            .iter()
            .filter(|change| breaks_who_follows(&change.change, asked.contains(name)));
        found.extend(breaking.map(|change| said(name, change)));
    }
    Ok(found)
}

/// The definitions of what a program asks: that of a request, and those it refers to.
fn asked(schema: &Value) -> BTreeSet<String> {
    let mut asked = BTreeSet::new();
    let mut left = vec![ASKED.to_owned()];
    while let Some(name) = left.pop() {
        referred(&schema[DEFINITIONS][&name], &mut left);
        asked.insert(name);
        left.retain(|name| !asked.contains(name));
    }
    asked
}

/// Adds to `names` each definition `schema` refers to.
fn referred(schema: &Value, names: &mut Vec<String>) {
    match schema {
        Value::Object(members) => {
            let reference = members.get(REFERENCE).and_then(Value::as_str);
            names.extend(
                reference
                    .and_then(|to| to.rsplit('/').next())
                    .map(str::to_owned),
            );
            members.values().for_each(|member| referred(member, names));
        }
        Value::Array(items) => items.iter().for_each(|item| referred(item, names)),
        _ => {}
    }
}

/// `schema` as the comparison can follow it whole: a reference as the name it gives, and a choice as
/// one property per kind, by its tag.
fn plain(schema: Value) -> Value {
    let Value::Object(mut members) = schema else {
        return schema;
    };
    members.remove(DEFINITIONS);
    if let Some(reference) = members.remove(REFERENCE) {
        return json!({"const": reference});
    }
    let choices: Vec<Value> = CHOICES
        .iter()
        .filter_map(|form| members.remove(*form))
        .collect();
    for form in ["items", "additionalProperties"] {
        if let Some(inner) = members.get_mut(form) {
            *inner = plain(inner.take());
        }
    }
    let mut properties = Map::new();
    if let Some(Value::Object(own)) = members.remove("properties") {
        properties.extend(own.into_iter().map(|(name, inner)| (name, plain(inner))));
    }
    for choice in choices.into_iter().filter_map(|choice| match choice {
        Value::Array(kinds) => Some(kinds),
        _ => None,
    }) {
        properties.extend(choice.into_iter().map(|kind| (named(&kind), plain(kind))));
    }
    if !properties.is_empty() {
        members.insert("properties".to_owned(), Value::Object(properties));
    }
    Value::Object(members)
}

/// What tells `kind` from the others of its choice.
fn named(kind: &Value) -> String {
    let properties = &kind["properties"];
    let tag = TAGS
        .iter()
        .find_map(|tag| properties[*tag]["const"].as_str());
    let constant = tag.or_else(|| kind["const"].as_str());
    let reference = constant.or_else(|| kind[REFERENCE].as_str());
    let required = || kind["required"].to_string();
    let name = reference.map_or_else(
        || kind["type"].as_str().map_or_else(required, str::to_owned),
        str::to_owned,
    );
    format!("<{name}>")
}

/// Whether `change` breaks a program written before it: in what it asks when `asked`, and otherwise
/// in what it is told.
fn breaks_who_follows(change: &ChangeKind, asked: bool) -> bool {
    match change {
        ChangeKind::PropertyAdd { .. } => false,
        ChangeKind::EnumAdd {
            lhs_has_no_enum, ..
        } => *lhs_has_no_enum,
        ChangeKind::PropertyRemove { .. } => true,
        ChangeKind::RequiredAdd { .. } => asked,
        ChangeKind::RequiredRemove { .. } => !asked,
        change => !asked || change.is_breaking(),
    }
}

fn said(name: &str, change: &Change) -> String {
    let what = serde_json::to_value(&change.change).unwrap_or_default();
    let place = format!("{name}{}", change.path);
    let place = if place.is_empty() {
        "the schema"
    } else {
        &place
    };
    format!("in {place}: {what}")
}
