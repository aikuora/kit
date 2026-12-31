use serde_json::json;

use super::super::routes::Destination;
use super::*;
use crate::govern::Asking;

const SESSION: &str = "01999b1e-9a07-7c3e-8d6a-0c3b5a7f9e21";

fn event(value: serde_json::Value) -> Event {
    serde_json::from_value(value).unwrap()
}

fn step(own: bool, value: serde_json::Value) -> News {
    News::Step {
        session: SESSION.to_owned(),
        own,
        seq: 1,
        event: event(value),
    }
}

fn waits() -> Event {
    event(
        json!({"type": "tool_waiting", "tool_call_id": "1", "approval_id": "approval-1",
        "tree": {"id": "tree", "version": 1, "root": {"kind": "effect", "id": "effect", "tool": "save",
            "connector": "records", "host": "records.example", "method": "POST", "path": "/records",
            "write": true, "children": [
                {"kind": "text", "id": "description", "text": "Saves a record."},
                {"kind": "fact", "id": "text", "name": "text", "in": "body", "value": "one"},
                {"kind": "action", "id": "yes", "action": "approve"},
                {"kind": "action", "id": "no", "action": "reject"}]}}}),
    )
}

fn goes() -> Goes {
    Goes {
        to: Destination::StandIn,
        words: "to a stand-in system, never to records.example".to_owned(),
    }
}

/// A list of these calls, the second of three.
pub fn calls(calls: Vec<String>) -> Asked {
    let ids = (1..).map(|place: usize| format!("write-{place}"));
    let calls = ids.zip(calls).map(|(id, call)| AskedCall { id, call });
    let calls: Vec<_> = calls.collect();
    Asked::Calls {
        id: "list-2:stand_in".to_owned(),
        approval: "list-2".to_owned(),
        number: 2,
        of: 3,
        count: calls.len(),
        total_count: 120,
        description: "Saves a record.".to_owned(),
        connector: "records".to_owned(),
        host: "records.example".to_owned(),
        goes: goes(),
        calls,
    }
}

/// A version's changes beside a grant that no longer applies, so every part of them is there.
fn changes() -> Asked {
    let waiting = json!({"version_id": "version-2", "version": 2, "manifest_hash": "h",
        "tools": [{"name": "save", "uses": ["records.create"]}],
        "changes": [
            {"kind": "connector", "name": "records", "host": "records.example", "credential": "bearer"},
            {"kind": "endpoint", "connector": "records", "name": "create", "method": "POST",
                "path": "/records", "effect": "write", "facts": {"author": "body", "text": "body"}},
            {"kind": "tool", "name": "list", "uses": ["records.list"]}]});
    let grants = json!([{"tool": "save", "connector": "records", "endpoint": "create",
        "method": "POST", "path": "/records", "effect": "write", "host": "old.example",
        "facts": {"text": "body"}, "applies": false}]);
    let asking = Asking {
        waiting: &serde_json::from_value(waiting).unwrap(),
        grants: &serde_json::from_value::<Vec<_>>(grants).unwrap(),
        keyed: &["records".to_owned()].into(),
    };
    let goes = [("records", Some(goes())), ("mail", None)];
    Asked::Changes {
        id: "version-2".to_owned(),
        version: 2,
        wants: asking.wants(),
        goes: goes
            .map(|(connector, goes)| ConnectorGoes {
                connector: connector.to_owned(),
                goes,
            })
            .into(),
    }
}

fn declares() -> Declared {
    serde_json::from_value(json!({
        "format": "0.9.0",
        "connectors": [{"name": "records", "host": "records.example", "endpoints": {
            "create": {"method": "POST", "path": "/records", "effect": "write"}}}],
        "tools": [{"name": "save", "description": "Saves", "uses": ["records.create"], "input": {}}],
        "agents": [{"name": "assistant", "description": "Helps", "instructions": "Help.",
            "model": "standard", "tools": ["save"], "scripts": true}],
        "models": [{"name": "standard", "provider": "main", "id": "gpt-5"}],
        "providers": [{"name": "main", "kind": "openai"}],
    }))
    .unwrap()
}

/// News of every kind and state, each with the words a terminal shows for it.
pub fn every() -> Vec<(News, String)> {
    let mut every = of_the_engine();
    every.extend(of_a_deploy());
    every.extend(of_what_waits());
    every.push(of_a_list());
    every.extend(of_sessions());
    every.extend(of_programs());
    let words = |(news, words): (News, &str)| (news, words.to_owned());
    every.into_iter().map(words).collect()
}

fn of_the_engine() -> Vec<(News, &'static str)> {
    let reason = "Docker is not running".to_owned();
    [
        (
            EngineState::Downloading,
            "Downloading the engine, only this once...\n",
        ),
        (EngineState::Starting, "Starting the engine...\n"),
        (EngineState::Running, ""),
        (EngineState::Stopping, "Stopping the engine...\n"),
        (
            EngineState::Stopped,
            "Stopped. Its data is kept: run aikuora dev to go on.\n",
        ),
        (EngineState::Failed { reason }, ""),
    ]
    .map(|(state, words)| (News::Engine(state), words))
    .into()
}

fn of_a_deploy() -> Vec<(News, &'static str)> {
    let failed = |file| Deploy::Failed {
        reason: "the project does not build: exit status: 1".to_owned(),
        output: "Could not resolve".to_owned(),
        file,
    };
    let file = Blamed {
        path: "aikuora/tools/save.ts".to_owned(),
        line: Some(3),
        column: Some(25),
    };
    let whole = "the project does not build: exit status: 1\n";
    [
        (Deploy::Started, "Deploying...\n"),
        (
            Deploy::Deployed {
                version: 2,
                declares: declares(),
            },
            "",
        ),
        (
            Deploy::Refused {
                version: 2,
                reason: "a tool uses no connector".to_owned(),
            },
            "Version 2 was refused: a tool uses no connector\n",
        ),
        (failed(Some(file)), whole),
        (failed(None), whole),
    ]
    .map(|(deploy, words)| (News::Deploy(deploy), words))
    .into()
}

fn of_a_list() -> (News, &'static str) {
    (
        News::Question(calls(vec!["POST /records".to_owned()])),
        "If you approve them, they go to a stand-in system, never to records.example.\n",
    )
}

fn of_what_waits() -> Vec<(News, &'static str)> {
    let call = Asked::Call {
        id: "approval-1:test_system".to_owned(),
        approval: "approval-1".to_owned(),
        connector: "records".to_owned(),
        host: "records.example".to_owned(),
        call: r#"POST /records {"text":"one"}"#.to_owned(),
        goes: goes(),
    };
    vec![
        (
            News::Question(changes()),
            "Version 2 runs. Until you approve this, it may not:

  The tool save wants to write to records.example (new).
    It will send: author (new), text
    The call: POST /records, with author and text in the body (records.create)
    It uses the key you set for records.
    Approved until now: POST /records to old.example, with text in the body

  No tool that waits uses this: tool list may call records.list

On this machine, calls to records go to a stand-in system, never to records.example.
Where calls to mail go is not settled yet: each one says it when it is asked about.
",
        ),
        (
            News::Question(call),
            "If you approve it, it goes to a stand-in system, never to records.example.\n",
        ),
        (
            News::Settled {
                question: "approval-1".to_owned(),
            },
            "",
        ),
        (
            News::Clear { version: 2 },
            "Version 2 runs. Nothing waits for your approval.\n",
        ),
        (
            News::NeedsPerson { agent: None },
            "This waits for a person, who answers it from a terminal: stop this run, then run aikuora dev in a terminal and answer there.\n",
        ),
        (
            News::NeedsPerson {
                agent: Some("GEMINI_CLI".to_owned()),
            },
            "A coding agent started this run: GEMINI_CLI is set in its environment.\nThis waits for a person, who answers it from a terminal: stop this run, then run aikuora dev in a terminal and answer there.\n",
        ),
        (
            News::Held {
                approval: "approval-1".to_owned(),
            },
            "This call is not offered for approval: aikuora dev cannot tell that it would go to that host. It is asked about once its connector reaches it again.\n",
        ),
        (
            News::KeyNeeded {
                name: "main".to_owned(),
                key: "openai".to_owned(),
            },
            "main needs its key again: aikuora keys set openai\n",
        ),
    ]
}

fn of_sessions() -> Vec<(News, &'static str)> {
    let message = json!({"type": "message", "id": "1", "text": "save\nit"});
    let ended = json!({"type": "turn_ended", "reason": "completed"});
    let failed = json!({"type": "tool_result", "tool_call_id": "1", "state": "failed",
        "error": {"code": "no_grant", "parameters": {"tool": "save"}}});
    vec![
        (step(true, message.clone()), "you: save\n       it\n"),
        (
            step(false, message),
            "[app session 01999b1e] you: save\n[app session 01999b1e]        it\n",
        ),
        (
            News::Step {
                session: SESSION.to_owned(),
                own: true,
                seq: 2,
                event: waits(),
            },
            "",
        ),
        (step(true, failed), ""),
        (step(true, ended), ""),
        (
            step(true, json!({"type": "something_new"})),
            "an event this version of aikuora cannot show; update aikuora\n",
        ),
        (
            News::Approval {
                session: SESSION.to_owned(),
                approval: "approval-1".to_owned(),
                state: "approved".to_owned(),
            },
            "[app session 01999b1e] approval: approved\n",
        ),
        (
            News::Conversation {},
            "A real model answers now, so this starts a new conversation, without the test model's answers.\n",
        ),
        (
            News::Agent {
                name: Some("assistant".to_owned()),
                answers: Vec::new(),
            },
            "Messages go to the agent assistant. /help says what else to type.\n",
        ),
        (
            News::Agent {
                name: None,
                answers: Vec::new(),
            },
            "This version declares no agent to talk to.\n",
        ),
        (
            News::Trouble {
                reason: "the platform did not answer".to_owned(),
            },
            "the platform did not answer\n",
        ),
    ]
}

fn of_programs() -> Vec<(News, &'static str)> {
    let program = |name: &str, state| News::Program {
        name: name.to_owned(),
        state,
    };
    let ready = || ProgramState::Ready {
        address: "http://localhost:4000".to_owned(),
    };
    let ended = ProgramState::Ended {
        output: "/notes/aikuora/.aikuora/dev/output/apps-web.log".to_owned(),
    };
    let failed = ProgramState::Failed {
        reason: "no port is free".to_owned(),
    };
    vec![
        (
            program("apps/web", ready()),
            "apps/web runs: open http://localhost:4000\n",
        ),
        (program("systems/notes", ready()), ""),
        (
            program("apps/web", ended),
            "apps/web ended. What it printed is in /notes/aikuora/.aikuora/dev/output/apps-web.log\n",
        ),
        (
            program("systems/notes", failed),
            "systems/notes did not start: no port is free\n",
        ),
        (
            News::Printed {
                program: "apps/web".to_owned(),
                text: "listening\n".to_owned(),
            },
            "",
        ),
    ]
}

#[test]
fn a_terminal_shows_the_words_of_what_happened() {
    for (news, words) in every() {
        // A session's events have words of their own, which `talk` checks.
        if words.is_empty() && matches!(news, News::Step { .. }) {
            assert!(!news.words().is_empty(), "{news:?}");
        } else {
            assert_eq!(news.words(), words, "{news:?}");
        }
    }
}
