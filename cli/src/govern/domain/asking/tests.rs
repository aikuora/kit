use serde_json::{Value, json};

use super::*;

fn endpoint(facts: &Value) -> Value {
    json!({"kind": "endpoint", "connector": "records", "name": "create", "method": "POST",
        "path": "/records", "effect": "write", "facts": facts})
}

fn connector(host: &str) -> Value {
    json!({"kind": "connector", "name": "records", "host": host, "credential": "bearer"})
}

fn grant(applies: bool) -> Value {
    json!({"tool": "save", "connector": "records", "endpoint": "create", "method": "POST",
        "path": "/records", "effect": "write", "host": "records.example",
        "facts": {"text": "body"}, "applies": applies})
}

/// The text for `changes` of a version with `tools`, by name and what each uses.
fn text(tools: &[(&str, &str)], changes: &Value, grants: &Value) -> String {
    let tools: Vec<_> = tools
        .iter()
        .map(|(name, used)| json!({"name": name, "uses": [used]}))
        .collect();
    let waiting = json!({"version_id": "v", "version": 1, "manifest_hash": "h",
        "changes": changes, "tools": tools});
    Asking {
        waiting: &serde_json::from_value(waiting).unwrap(),
        grants: &serde_json::from_value::<Vec<Grant>>(grants.clone()).unwrap(),
        keyed: &BTreeSet::new(),
    }
    .wants()
    .words()
}

const SAVE: [(&str, &str); 1] = [("save", "records.create")];

#[test]
fn a_first_version_says_what_each_tool_wants_and_marks_nothing() {
    let changes = json!([connector("records.example"), endpoint(&json!({"text": "body"})),
        {"kind": "tool", "name": "save", "uses": ["records.create"]}]);
    let expected = "
  The tool save wants to write to records.example.
    It will send: text
    The call: POST /records, with text in the body (records.create)
    It needs no key here.
";
    assert_eq!(text(&SAVE, &changes, &json!([])), expected);
}

#[test]
fn what_a_later_version_adds_is_marked_beside_what_was_approved() {
    let changes = json!([endpoint(&json!({"author": "body", "text": "body"}))]);
    let expected = "
  The tool save wants to write to records.example.
    It will send: author (new), text
    The call: POST /records, with author and text in the body (records.create)
    It needs no key here.
    Approved until now: POST /records to records.example, with text in the body
";
    assert_eq!(text(&SAVE, &changes, &json!([grant(false)])), expected);
}

#[test]
fn a_new_host_is_marked_beside_the_old_one() {
    let changes = json!([connector("other.example")]);
    let expected = "
  The tool save wants to write to other.example (new).
    It will send: text
    The call: POST /records, with text in the body (records.create)
    It needs no key here.
    Approved until now: POST /records to records.example, with text in the body
";
    assert_eq!(text(&SAVE, &changes, &json!([grant(false)])), expected);
}

#[test]
fn a_new_tool_on_an_approved_call_is_marked_and_the_old_tool_is_not_asked_again() {
    let tools = [SAVE[0], ("copy", "records.create")];
    let changes = json!([{"kind": "tool", "name": "copy", "uses": ["records.create"]}]);
    let expected = "
  The tool copy (new) wants to write to records.example.
    It will send: text
    The call: POST /records, with text in the body (records.create)
    It needs no key here.
";
    assert_eq!(text(&tools, &changes, &json!([grant(true)])), expected);
}

#[test]
fn a_change_no_tool_uses_is_still_shown() {
    let changes = json!([connector("records.example"), endpoint(&json!({})), {"kind": "later"}]);
    let text = text(&[], &changes, &json!([]));
    for said in [
        "records → records.example",
        "POST /records",
        "update aikuora",
    ] {
        assert!(text.contains(said), "{text}");
    }
}

#[test]
fn a_set_key_is_said() {
    let waiting = json!({"version_id": "v", "version": 1, "manifest_hash": "h",
        "changes": [connector("records.example"), endpoint(&json!({}))],
        "tools": [{"name": "save", "uses": ["records.create"]}]});
    let asking = Asking {
        waiting: &serde_json::from_value(waiting).unwrap(),
        grants: &[],
        keyed: &["records".to_owned()].into(),
    };
    let text = asking.wants().words();
    assert!(
        text.contains("It uses the key you set for records."),
        "{text}"
    );
}
