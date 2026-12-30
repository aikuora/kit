use std::collections::BTreeSet;

use schema::{Schemas, contracts};
use serde_json::Map;

use super::super::news::tests::{calls, every};
use super::*;

/// The version of these messages. Its major is the one `initialize` agrees on.
const VERSION: &str = "1.2.0";
const FILE: &str = "command.schema.json";
/// Set to write the schema instead of comparing it.
const UPDATE: &str = "UPDATE_CONTRACTS";
const MADE_UP: &str = "sk-made-up-0123456789";

/// Any message of either side.
#[derive(JsonSchema)]
#[schemars(
    title = "The messages of aikuora dev --stdio",
    description = "What a program that runs `aikuora dev --stdio` sends to it, a request, and what it is told, a \
                   notification or the response to a request: JSON-RPC 2.0, one message per line."
)]
#[serde(untagged)]
#[expect(dead_code, reason = "only its schema is used")]
enum Message<'a> {
    Request(Call),
    Notification(Notice<'a>),
    Response(Response),
}

/// A request, with the id its response names.
#[derive(JsonSchema)]
#[schemars(rename = "RequestMessage")]
#[expect(dead_code, reason = "only its schema is used")]
struct Call {
    jsonrpc: JsonRpc,
    id: Id,
    #[serde(flatten)]
    request: Request,
}

fn schema() -> String {
    let mut schema = schemars::schema_for!(Message);
    schema.insert("x-version".to_owned(), json!(VERSION));
    serde_json::to_string_pretty(&schema).unwrap() + "\n"
}

#[test]
fn the_schema_published_is_the_one_the_code_makes() {
    let (file, made) = (contracts().join(FILE), schema());
    if std::env::var_os(UPDATE).is_some() {
        std::fs::write(&file, &made).unwrap();
    }
    let published = std::fs::read_to_string(&file).unwrap_or_default();
    assert!(
        published == made,
        "contracts/{FILE} is not what the code says: run moon run repo:command-schema"
    );
}

#[test]
fn the_version_agreed_on_is_the_schemas_major() {
    let major = VERSION.split('.').next().unwrap();
    assert_eq!(VERSIONS.last().map(u32::to_string).as_deref(), Some(major));
}

fn published() -> Value {
    let text = std::fs::read_to_string(contracts().join(FILE)).unwrap();
    serde_json::from_str(&text).unwrap()
}

/// A new request, or a new param of one, is added here once someone made sure that it gives nothing to
/// an engine that is not this machine's: no request names a platform, a project or an address.
#[test]
fn what_a_program_may_ask_is_only_this() {
    let published = published();
    let requests = published["$defs"]["RequestMessage"]["oneOf"].as_array();
    let asked = requests.unwrap().iter().map(|request| {
        let properties = &request["properties"];
        let params = properties["params"]["properties"].as_object();
        let params = params.into_iter().flat_map(Map::keys).map(String::as_str);
        let method = properties["method"]["const"].as_str().unwrap();
        (method, params.collect::<BTreeSet<_>>())
    });
    let expected = [
        ("initialize", vec!["versions"]),
        ("say", vec!["agent", "text"]),
        ("answer", vec!["approve", "question", "taken_out"]),
        ("key", vec!["key", "name"]),
        ("offer", vec![]),
        ("stop", vec![]),
    ];
    let expected = expected.map(|(method, params)| (method, params.into_iter().collect()));
    assert_eq!(asked.collect::<Vec<_>>(), expected);
}

fn broken(message: &Value) -> Vec<String> {
    let file = contracts().join(FILE);
    Schemas::default().validate(&file, "#", message).unwrap()
}

/// The message `line` writes, checked against the schema.
fn written(message: &impl Serialize) -> Value {
    let line = line(message).unwrap();
    assert_eq!(line.matches('\n').count(), 1, "{line}");
    let message = serde_json::from_str(&line).unwrap();
    assert_eq!(broken(&message), Vec::<String>::new(), "{message}");
    message
}

#[test]
fn everything_told_fits_the_schema_with_its_method_and_params() {
    let mut methods = Vec::new();
    for (news, _) in every() {
        let message = written(&Notice {
            jsonrpc: JsonRpc::Two,
            news: &news,
        });
        assert_eq!(message["jsonrpc"], "2.0");
        assert!(message["params"].is_object(), "{message}");
        methods.push(message["method"].as_str().unwrap().to_owned());
    }
    methods.dedup();
    let published = published();
    let kinds = published["$defs"]["Notice"]["oneOf"].as_array().unwrap();
    for kind in kinds {
        let method = kind["properties"]["method"]["const"].as_str().unwrap();
        assert!(
            methods.iter().any(|told| told == method),
            "{method} is not tried"
        );
    }
}

fn ask(method: &str, params: &Value) -> Value {
    json!({"jsonrpc": "2.0", "id": 7, "method": method, "params": params})
}

fn exchange(agreed: bool) -> Exchange {
    let mut exchange = Exchange::new("0.4.0", None);
    if agreed {
        let hello = ask("initialize", &json!({"versions": [1]}));
        assert!(matches!(
            exchange.hear(hello.to_string().as_bytes()),
            Heard::Agreed(..)
        ));
    }
    exchange
}

fn heard(message: &Value) -> Heard {
    exchange(true).hear(message.to_string().as_bytes())
}

fn code(heard: &Heard) -> Option<i32> {
    match heard {
        Heard::Refused(_, refusal) => Some(refusal.code),
        _ => None,
    }
}

#[test]
fn each_request_is_understood_and_fits_the_schema() {
    let id = || Id::Number(7);
    let say = |agent: Option<&str>| Request::Say {
        text: "save it".to_owned(),
        agent: agent.map(str::to_owned),
    };
    let key = Request::Key {
        name: "openai".to_owned(),
        key: Key(MADE_UP.to_owned()),
    };
    let answer = |taken_out: Option<&str>| Request::Answer {
        question: "approval-1".to_owned(),
        approve: true,
        taken_out: taken_out.map(|id| vec![id.to_owned()]),
    };
    for (message, meant) in [
        (
            ask("say", &json!({"text": "save it"})),
            Heard::Asked(id(), say(None)),
        ),
        (
            ask("say", &json!({"text": "save it", "agent": "planner"})),
            Heard::Asked(id(), say(Some("planner"))),
        ),
        (
            ask(
                "answer",
                &json!({"question": "approval-1", "approve": true}),
            ),
            Heard::Asked(id(), answer(None)),
        ),
        (
            ask(
                "answer",
                &json!({"question": "approval-1", "approve": true, "taken_out": ["write-2"]}),
            ),
            Heard::Asked(id(), answer(Some("write-2"))),
        ),
        (
            ask("key", &json!({"name": "openai", "key": MADE_UP})),
            Heard::Asked(id(), key),
        ),
        (
            ask("offer", &json!({})),
            Heard::Asked(id(), Request::Offer {}),
        ),
        (ask("stop", &json!({})), Heard::Stop(id())),
    ] {
        assert_eq!(broken(&message), Vec::<String>::new(), "{message}");
        assert_eq!(heard(&message), meant);
    }
    let bare = json!({"jsonrpc": "2.0", "id": "a", "method": "stop"});
    assert_eq!(heard(&bare), Heard::Stop(Id::Text("a".to_owned())));
}

#[test]
fn what_is_no_request_is_refused_by_its_code_and_nothing_of_it_is_repeated() {
    let key = |key: &str| ask("key", &json!({"name": "openai", "key": key}));
    for (line, expected) in [
        (format!("{{{MADE_UP}"), -32700),
        (format!("[\"{MADE_UP}\"]"), -32600),
        (json!({"id": 7, "method": MADE_UP}).to_string(), -32600),
        (ask(MADE_UP, &json!({})).to_string(), -32601),
        (ask("key", &json!({"key": MADE_UP})).to_string(), -32602),
        (ask("key", &json!([MADE_UP])).to_string(), -32602),
        (
            ask("answer", &json!({"question": "a", "approve": MADE_UP})).to_string(),
            -32602,
        ),
        (
            ask("key", &json!({"name": {MADE_UP: 1}, "key": MADE_UP})).to_string(),
            -32602,
        ),
        (key(&format!("{MADE_UP}\nX")).to_string(), -32602),
        (key("  ").to_string(), -32602),
        (key(&MADE_UP.repeat(400)).to_string(), -32602),
    ] {
        let heard = exchange(true).hear(line.as_bytes());
        assert_eq!(code(&heard), Some(expected), "{line}");
        assert!(!format!("{heard:?}").contains(MADE_UP), "{heard:?}");
        let Heard::Refused(id, refusal) = heard else {
            unreachable!()
        };
        written(&Response::new(id, Err(refusal)));
    }
}

#[test]
fn a_key_never_prints_itself() {
    let heard = heard(&ask(
        "key",
        &json!({"name": "openai", "key": format!(" {MADE_UP} ")}),
    ));
    assert!(!format!("{heard:?}").contains(MADE_UP), "{heard:?}");
    let Heard::Asked(_, Request::Key { key, .. }) = heard else {
        panic!("not a key")
    };
    assert_eq!(key.expose(), MADE_UP, "without what surrounds it");
}

#[test]
fn a_message_that_asks_for_no_answer_is_not_obeyed() {
    let stop = json!({"jsonrpc": "2.0", "method": "stop"});
    assert_eq!(heard(&stop), Heard::Nothing);
    assert_eq!(exchange(true).hear(b" \n"), Heard::Nothing);
}

#[test]
fn nothing_is_taken_before_both_agree_nor_agreed_twice() {
    let before = exchange(false).hear(ask("stop", &json!({})).to_string().as_bytes());
    assert_eq!(code(&before), Some(-32002));
    let again = heard(&ask("initialize", &json!({"versions": [1]})));
    assert_eq!(code(&again), Some(-32002));
}

#[test]
fn a_program_of_another_version_is_told_the_versions_each_speaks() {
    let first = |versions: Value| {
        let hello = ask("initialize", &json!({"versions": versions}));
        assert_eq!(broken(&hello), Vec::<String>::new());
        exchange(false).hear(hello.to_string().as_bytes())
    };
    for versions in [json!([1]), json!([2, 1]), json!([0, 1, 9])] {
        let Heard::Agreed(id, welcome) = first(versions) else {
            panic!("not agreed")
        };
        assert_eq!((welcome.version, welcome.command.as_str()), (1, "0.4.0"));
        written(&Response::new(Some(id), Ok(Answer::Welcome(welcome))));
    }
    for (versions, says) in [
        (vec![2, 3], "update aikuora"),
        (vec![0], "update the program"),
        (vec![], "update the program"),
    ] {
        let Heard::Refused(id, refusal) = first(json!(versions)) else {
            panic!("agreed")
        };
        let message = written(&Response::new(id, Err(refusal)));
        let error = &message["error"];
        assert_eq!(error["code"], -32001);
        assert_eq!(error["data"], json!({"command": [1], "program": versions}));
        assert!(error["message"].as_str().unwrap().contains(says), "{error}");
    }
}

#[test]
fn a_program_is_told_which_agent_it_runs_under() {
    let mut exchange = Exchange::new("0.4.0", Some("GEMINI_CLI"));
    let hello = ask("initialize", &json!({"versions": [1]}));
    let Heard::Agreed(id, welcome) = exchange.hear(hello.to_string().as_bytes()) else {
        panic!("not agreed")
    };
    let message = written(&Response::new(Some(id), Ok(Answer::Welcome(welcome))));
    assert_eq!(message["result"]["agent"], "GEMINI_CLI");
}

#[test]
fn every_result_fits_the_schema() {
    for (answer, result) in [
        (
            Answer::Said(Said {
                session: "s".to_owned(),
            }),
            json!({"session": "s"}),
        ),
        (
            Answer::Answered(Answered { approved: false }),
            json!({"approved": false}),
        ),
        (
            Answer::Keyed(Keyed {
                goes: "openai".to_owned(),
            }),
            json!({"goes": "openai"}),
        ),
        (
            Answer::Offered(Offered { questions: vec![] }),
            json!({"questions": []}),
        ),
        (Answer::Done(Done {}), json!({})),
    ] {
        let message = written(&Response::new(Some(Id::Number(1)), Ok(answer)));
        assert_eq!(message["result"], result);
    }
}

/// The engine closes a list at 384 KiB of tree. Text of only quotes and backslashes is the one that grows
/// most: twice, since each call goes as text inside JSON.
#[test]
fn the_longest_list_fits_in_a_message() {
    const LIST_MAX_BYTES: usize = 384 * 1024;
    const MESSAGE_MAX_BYTES: usize = 1024 * 1024;
    let each = r#""\"#.repeat(LIST_MAX_BYTES / 50 / 4);
    let body = json!({"text": each}).to_string();
    assert!(body.len() * 50 > LIST_MAX_BYTES * 9 / 10);
    let news = News::Question(calls(vec![format!("POST /records {body}"); 50]));
    let notice = Notice {
        jsonrpc: JsonRpc::Two,
        news: &news,
    };
    let message = written(&notice);
    assert_eq!(message["params"]["calls"].as_array().unwrap().len(), 50);
    assert!(line(&notice).unwrap().len() < MESSAGE_MAX_BYTES);
}

#[test]
fn no_reader_takes_the_inside_of_a_message_for_its_end() {
    let news = News::Trouble {
        reason: "a\nb\r\u{85}\u{2028}\u{2029}".to_owned(),
    };
    let notice = Notice {
        jsonrpc: JsonRpc::Two,
        news: &news,
    };
    let line = line(&notice).unwrap();
    let ends = ['\n', '\r', '\u{85}', '\u{2028}', '\u{2029}'];
    assert_eq!(line.trim_end_matches('\n').find(ends), None, "{line}");
    assert_eq!(
        written(&notice)["params"]["reason"],
        "a\nb\r\u{85}\u{2028}\u{2029}"
    );
}
