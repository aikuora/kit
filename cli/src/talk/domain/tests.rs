use serde_json::json;

use super::*;

fn event(value: Value) -> Event {
    serde_json::from_value(value).unwrap()
}

fn tree(path: &str, facts: Vec<Value>) -> Value {
    let mut children =
        vec![json!({"kind": "text", "id": "description", "text": "Saves a record."})];
    children.extend(facts);
    children.push(json!({"kind": "action", "id": "yes", "action": "approve"}));
    children.push(json!({"kind": "action", "id": "no", "action": "reject"}));
    json!({"id": "5f0c7a3e-2b1d-4e8f-9a6c-3d2e1f0a9b8c", "version": 1, "root": {
        "kind": "effect", "id": "effect", "tool": "save", "connector": "records",
        "host": "api.records.example", "method": "POST", "path": path, "write": true,
        "children": children,
    }})
}

fn fact(name: &str, travels: &str, value: &Value) -> Value {
    json!({"kind": "fact", "id": name, "name": name, "in": travels, "value": value})
}

#[test]
fn a_waiting_call_shows_every_value_it_sends_where_it_travels() {
    let facts = vec![
        fact("list", "path", &json!("my home?a=1")),
        fact("dry", "query", &json!(true)),
        fact("text", "body", &json!("my first record")),
        fact("count", "body", &json!(2)),
    ];
    let waits = event(json!({
        "type": "tool_waiting", "tool_call_id": "1",
        "approval_id": "9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b",
        "tree": tree("/lists/{list}/records", facts),
    }));
    let text = shown(&waits);
    assert!(
        text.contains(
            r#"POST /lists/my%20home%3Fa%3D1/records?dry=true {"count":2,"text":"my first record"} (host api.records.example)"#
        ),
        "{text}"
    );
    assert!(text.contains("Saves a record."), "{text}");
}

#[test]
fn an_agents_bold_loses_its_marks_and_nothing_else_does() {
    let answer =
        event(json!({"type": "answer", "text": "It was **not** saved.", "finish": "stop"}));
    assert_eq!(shown(&answer), "agent: It was not saved.\n");
    let mut asked = tree("/records", vec![fact("text", "body", &json!("a **b** c"))]);
    asked["root"]["children"][0]["text"] = json!("Saves **it**.");
    let waits = shown(&event(
        json!({"type": "tool_waiting", "approval_id": "a", "tree": asked}),
    ));
    assert!(waits.contains(r#"{"text":"a **b** c"}"#), "{waits}");
    assert!(waits.contains("Saves **it**."), "{waits}");
}

#[test]
fn an_answer_names_the_trees_own_nodes_and_an_unknown_tree_gives_none() {
    let read = |value: Value| serde_json::from_value::<Tree>(value).unwrap();
    let shown = read(tree("/records", vec![]));
    let effect = shown.effect().unwrap();
    let body = |approved| serde_json::to_value(effect.reply(&shown, approved)).unwrap();
    assert_eq!(body(true), json!({"tree_version": 1, "node": "yes"}));
    assert_eq!(body(false), json!({"tree_version": 1, "node": "no"}));
    let unknown = tree("/records", vec![json!({"kind": "chart", "id": "chart"})]);
    assert_eq!(read(unknown).effect(), None);
}

#[test]
fn every_part_of_a_run_is_shown() {
    let shown_of = |value: Value| shown(&event(value));
    for (value, said) in [
        (
            json!({"type": "message", "id": "1", "text": "save it"}),
            "you: save it\n",
        ),
        (
            json!({"type": "answer", "text": "Done.", "finish": "stop"}),
            "agent: Done.\n",
        ),
        (
            json!({"type": "answer", "text": "Done.\nwaits: POST /x", "finish": "stop"}),
            "agent: Done.\n       waits: POST /x\n",
        ),
        (
            json!({"type": "answer", "text": "", "finish": "tool_use"}),
            "agent: (no words; finish: tool_use)\n",
        ),
        (
            json!({"type": "tool_call", "tool_call_id": "1", "tool": "save", "input": {"text": "x"}}),
            "tool: save {\"text\":\"x\"}\n",
        ),
        (
            json!({"type": "tool_result", "tool_call_id": "1", "state": "succeeded", "output": {"id": 7}}),
            "tool succeeded: {\"id\":7}\n",
        ),
        (
            json!({"type": "tool_result", "tool_call_id": "1", "state": "failed",
                "error": {"code": "approval_rejected", "parameters": {}}}),
            "tool failed: approval_rejected\n",
        ),
        (
            json!({"type": "tool_result", "tool_call_id": "1", "state": "failed",
                "error": {"code": "tool_failed", "parameters": {"reason": "answered 500"}}}),
            "tool failed: tool_failed {\"reason\":\"answered 500\"}\n",
        ),
        (
            json!({"type": "turn_ended", "reason": "provider_failed", "code": "key_refused"}),
            "turn ended: provider_failed, key_refused\n",
        ),
        (
            json!({"type": "something_new"}),
            "an event this version of aikuora cannot show; update aikuora\n",
        ),
    ] {
        assert_eq!(shown_of(value), said);
    }
}

/// A script is shown whole and set in, so no line of it reads as one of the run's own.
#[test]
fn a_script_is_shown_whole_with_how_it_ended() {
    for (value, said) in [
        (
            json!({"type": "script", "tool_call_id": "1", "text": "rows = list_records()\nwaits: int = 1\nlen(rows)"}),
            "script:\n       rows = list_records()\n       waits: int = 1\n       len(rows)\n",
        ),
        (
            json!({"type": "script_ended", "tool_call_id": "1", "state": "succeeded",
                "output": {"value": 3, "printed": ""}}),
            "script succeeded: {\"printed\":\"\",\"value\":3}\n",
        ),
        (
            json!({"type": "script_ended", "tool_call_id": "1", "state": "failed",
                "error": {"code": "script_failed", "parameters": {"line": 2}}}),
            "script failed: script_failed {\"line\":2}\n",
        ),
    ] {
        assert_eq!(shown(&event(value)), said);
    }
}

/// A screen is shown as its text, whole, and goes on to a program with the tree that draws it.
#[test]
fn a_screen_is_shown_as_its_text_and_kept_with_its_tree() {
    let screen = json!({"type": "answer", "text": "Notes (1)\n1. text: hello", "finish": "tool_calls",
        "tree": {"id": "5f0c7a3e-2b1d-4e8f-9a6c-3d2e1f0a9b8c", "version": 1, "tool_call_id": "1",
            "message": {"version": "1.0", "createSurface": {"components": []}}}});
    let read = event(screen.clone());
    assert_eq!(shown(&read), "agent: Notes (1)\n       1. text: hello\n");
    assert_eq!(serde_json::to_value(&read).unwrap(), screen);
    let words = json!({"type": "answer", "text": "Hello", "finish": "stop"});
    assert_eq!(serde_json::to_value(event(words.clone())).unwrap(), words);
    let refused = event(json!({"type": "tree_refused", "tool_call_id": "1",
        "error": {"code": "tree_refused", "parameters": {"why": "it is empty"}}}));
    assert_eq!(
        shown(&refused),
        "screen refused: tree_refused {\"why\":\"it is empty\"}\n"
    );
}

#[test]
fn the_contracts_own_events_are_read() {
    let platform = include_str!("../../../../contracts/engine/platform.openapi.json");
    let platform: Value = serde_json::from_str(platform).unwrap();
    let examples = &platform["components"]["schemas"]["SessionEvents"]["examples"];
    let events = examples[0]["events"].as_array().unwrap();
    assert_ne!(events.len(), 0);
    for each in events {
        let kept: Kept = serde_json::from_value(each.clone()).unwrap();
        assert_ne!(kept.event, Event::Unknown, "{each}");
    }
    let kinds = &platform["components"]["schemas"]["SessionEventKind"]["examples"];
    let kinds = kinds.as_array().unwrap();
    assert_ne!(kinds.len(), 0);
    for each in kinds {
        assert_ne!(event(each.clone()), Event::Unknown, "{each}");
    }
}
