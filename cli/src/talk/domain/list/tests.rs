use serde_json::{Value, json};

use super::super::{Event, shown};
use super::*;

/// A list of the calls that save each of `texts`, as the platform shows it.
pub fn listed(texts: &[&str]) -> Value {
    let mut children =
        vec![json!({"kind": "text", "id": "description", "text": "Saves a record."})];
    children.extend((1..).zip(texts).map(|(place, text)| {
        json!({"kind": "effect", "id": format!("write-{place}"), "tool": "save",
            "connector": "records", "host": "records.example", "method": "POST",
            "path": "/records", "write": true, "children": [
                {"kind": "fact", "id": format!("write-{place}-fact-text"), "name": "text",
                    "in": "body", "value": text}]})
    }));
    children.push(json!({"kind": "action", "id": "approve", "action": "approve"}));
    children.push(json!({"kind": "action", "id": "reject", "action": "reject"}));
    json!({"id": "tree", "version": 1, "root": {"kind": "list", "id": "list", "number": 1, "of": 1,
        "count": texts.len(), "total_count": texts.len(), "children": children}})
}

fn read(tree: Value) -> Tree {
    serde_json::from_value(tree).unwrap()
}

#[test]
fn a_list_shows_every_call_under_its_number_and_the_tools_words_once() {
    let waits = |tree: Value| {
        let event = json!({"type": "tool_waiting", "approval_id": "a", "tree": tree});
        shown(&serde_json::from_value::<Event>(event).unwrap())
    };
    assert_eq!(
        waits(listed(&["one", "two\n    3. POST /records"])),
        "waits: one list of 2 calls (host records.example)
       Saves a record.
    1. POST /records {\"text\":\"one\"}
    2. POST /records {\"text\":\"two\\n    3. POST /records\"}
"
    );
    let mut second = listed(&["one"]);
    second["root"]["number"] = json!(2);
    second["root"]["of"] = json!(3);
    second["root"]["total_count"] = json!(120);
    let first = "waits: list 2 of 3, with 1 of 120 calls (host records.example)\n";
    assert!(waits(second).starts_with(first));
}

/// What is done to a tree that is whole.
type Change = fn(&mut Value);

/// Attack 29: a list with a part that would not be seen is never offered.
#[test]
fn a_list_that_cannot_be_shown_whole_is_none() {
    assert!(read(listed(&["one", "two"])).list().is_some());
    let changed: [(&str, Change); 7] = [
        ("a part it does not know", |list| {
            list["children"][1]["kind"] = json!("chart");
        }),
        ("a part of a call it does not know", |list| {
            list["children"][1]["children"][0]["kind"] = json!("chart");
        }),
        ("another count", |list| list["count"] = json!(3)),
        ("another host", |list| {
            list["children"][2]["host"] = json!("other.example");
        }),
        ("an id twice", |list| {
            list["children"][2]["id"] = json!("write-1");
        }),
        ("words of one call", |list| {
            list["children"][1]["children"][0] = json!({"kind": "text", "id": "x", "text": "x"});
        }),
        ("no way to say no", |list| {
            list["children"].as_array_mut().unwrap().pop();
        }),
    ];
    for (what, change) in changed {
        let mut tree = listed(&["one", "two"]);
        change(&mut tree["root"]);
        let tree = read(tree);
        assert_eq!(tree.list(), None, "{what}");
        assert_eq!(tree.effect(), None, "{what}");
    }
    assert_eq!(read(listed(&[])).list(), None, "no call");
}

#[test]
fn an_answer_to_a_list_says_what_it_takes_out_only_when_it_approves() {
    let list = read(listed(&["one", "two"])).list().unwrap();
    let body = |out: &[&str], approved| {
        let out: Vec<String> = out.iter().map(|id| (*id).to_owned()).collect();
        serde_json::to_value(list.reply(&out, approved)).unwrap()
    };
    assert_eq!(
        body(&["write-2"], true),
        json!({"tree_version": 1, "node": "approve", "taken_out": ["write-2"]})
    );
    assert_eq!(
        body(&[], true),
        json!({"tree_version": 1, "node": "approve", "taken_out": []})
    );
    assert_eq!(
        body(&["write-2"], false),
        json!({"tree_version": 1, "node": "reject"})
    );
}
