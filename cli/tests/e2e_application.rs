//! `aikuora dev --stdio` end to end, as a program that runs it for a person: the notes template in a
//! folder of its own, on the engine's images built at its pinned commit. Every message is one line
//! that fits the published schema. With a coding agent's mark in the environment it takes no answer and
//! no key, and what waited goes on waiting until a run without it. Then the person approves a version,
//! approves one write and rejects another, breaks a file and fixes it, enters a made-up key that is
//! found nowhere after, and stops the engine. `moon run repo:e2e` runs it.

mod project;
mod repository;

use std::io::{BufRead, BufReader, Read, Write};
use std::path::Path;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc::{Receiver, RecvTimeoutError, channel};
use std::time::{Duration, Instant};

use anyhow::{Context, Result, bail, ensure};
use project::{ANSWERED_WITHIN, Project, STARTED_WITHIN};
use schema::{Schemas, contracts};
use serde_json::{Value, json};

const MARK: &str = "GEMINI_CLI";
/// It opens nothing: the host it goes to does not exist.
const KEY: &str = "made-up-key-8f3c21d7";

/// A run of the command, and everything it said.
struct Run {
    child: Child,
    input: Option<ChildStdin>,
    lines: Receiver<String>,
    said: Vec<Value>,
    /// Where the next message is looked for.
    read: usize,
    asked: i64,
    schemas: Schemas,
}

impl Run {
    fn of(project: &Project, mark: Option<&str>) -> Result<Self> {
        let mut command = project.aikuora(env!("CARGO_BIN_EXE_aikuora"));
        command.args(["dev", "--stdio"]).env_remove(MARK);
        if let Some(mark) = mark {
            command.env(mark, "1");
        }
        let mut child = command
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()?;
        let input = child.stdin.take();
        let output = child.stdout.take().context("no standard output")?;
        let (sender, lines) = channel();
        std::thread::spawn(move || {
            let lines = BufReader::new(output).lines().map_while(Result::ok);
            lines.for_each(|line| drop(sender.send(line)));
        });
        Ok(Self {
            child,
            input,
            lines,
            said: Vec::new(),
            read: 0,
            asked: 0,
            schemas: Schemas::default(),
        })
    }

    fn send(&mut self, method: &str, params: &Value) -> Result<i64> {
        self.asked += 1;
        let request =
            json!({"jsonrpc": "2.0", "id": self.asked, "method": method, "params": params});
        self.fits(&request)?;
        let input = self.input.as_mut().context("its input was closed")?;
        writeln!(input, "{request}")?;
        Ok(self.asked)
    }

    fn fits(&mut self, message: &Value) -> Result<()> {
        let file = contracts().join("command.schema.json");
        let broken = self.schemas.validate(&file, "#", message)?;
        ensure!(broken.is_empty(), "{message} breaks the schema: {broken:?}");
        Ok(())
    }

    /// The next message `wanted` tells, after the last one waited for.
    fn until(&mut self, within: Duration, wanted: impl Fn(&Value) -> bool) -> Result<Value> {
        let started = Instant::now();
        loop {
            let found = self.said[self.read..].iter().position(&wanted);
            self.read = found.map_or(self.said.len(), |at| self.read + at + 1);
            if found.is_some() {
                return Ok(self.said[self.read - 1].clone());
            }
            let left = within.saturating_sub(started.elapsed());
            let line = match self.lines.recv_timeout(left) {
                Ok(line) => line,
                Err(RecvTimeoutError::Timeout) => bail!("never came, after {:#?}", self.said),
                Err(RecvTimeoutError::Disconnected) => bail!("it ended, after {:#?}", self.said),
            };
            let message = serde_json::from_str(&line).with_context(|| line.clone())?;
            self.fits(&message)?;
            self.said.push(message);
        }
    }

    /// The params of the next `method` whose params hold every member of `with`.
    fn told(&mut self, method: &str, with: &Value) -> Result<Value> {
        let holds = |params: &Value| {
            let mut members = with.as_object().into_iter().flatten();
            members.all(|(name, value)| params[name] == *value)
        };
        let of = |message: &Value| message["method"] == method && holds(&message["params"]);
        let within = STARTED_WITHIN;
        let mut told = self.until(within, of).context(format!("{method} {with}"))?;
        Ok(told["params"].take())
    }

    /// Asks for `method`; its response.
    fn ask(&mut self, method: &str, params: &Value) -> Result<Value> {
        let id = self.send(method, params)?;
        let within = ANSWERED_WITHIN;
        self.until(within, |message| message["id"] == id)
            .context(format!("{method} {params}"))
    }

    fn result(&mut self, method: &str, params: &Value) -> Result<Value> {
        let mut answer = self.ask(method, params)?;
        ensure!(answer.get("result").is_some(), "{method}: {answer}");
        Ok(answer["result"].take())
    }

    fn refused(&mut self, method: &str, params: &Value, code: i32) -> Result<Value> {
        let mut answer = self.ask(method, params)?;
        assert_eq!(answer["error"]["code"], code, "{method}: {answer}");
        Ok(answer["error"].take())
    }

    /// Says `text` to the agent, and waits for the write it asks for; the question's id.
    fn write(&mut self, text: &str) -> Result<Value> {
        let line = format!(r#"/add_note {{"text":"{text}"}}"#);
        self.result("say", &json!({"text": line}))?;
        let question = self.told("question", &json!({"kind": "call"}))?;
        assert_eq!(
            question["call"],
            format!(r#"POST /notes {{"text":"{text}"}}"#)
        );
        assert_eq!(question["host"], "api.notes.example");
        assert_eq!(question["goes"]["to"], "test_system");
        Ok(question["id"].clone())
    }

    /// The event of this type that comes next in the run's own session.
    fn event(&mut self, kind: &str) -> Result<Value> {
        let of = |message: &Value| message["params"]["event"]["type"] == kind;
        let mut step = self.until(ANSWERED_WITHIN, of)?;
        assert_eq!(step["params"]["own"], true);
        Ok(step["params"]["event"].take())
    }

    /// Waits until it ended by itself; everything it wrote on either output.
    fn ended(mut self) -> Result<String> {
        let within = Instant::now();
        while self.child.try_wait()?.is_none() {
            ensure!(within.elapsed() < ANSWERED_WITHIN, "it goes on");
            std::thread::sleep(Duration::from_millis(100));
        }
        ensure!(self.child.wait()?.success(), "it failed");
        let mut words = String::new();
        let errors = self.child.stderr.take().context("no standard error")?;
        BufReader::new(errors).read_to_string(&mut words)?;
        self.said.iter().for_each(|said| words += &said.to_string());
        self.lines.try_iter().for_each(|line| words += &line);
        Ok(words)
    }
}

impl Drop for Run {
    fn drop(&mut self) {
        // The end of its input stops its engine, so it is given the time to.
        self.input = None;
        for _ in 0..300 {
            if matches!(self.child.try_wait(), Ok(Some(_))) {
                return;
            }
            std::thread::sleep(Duration::from_millis(100));
        }
        let _ = self.child.kill();
    }
}

#[tokio::test]
async fn a_program_runs_a_project_for_a_person() -> Result<()> {
    let project = Project::of("notes")?;
    its_agent_writes_scripts(&project)?;
    let waits = an_agent_answers_nothing(&project)?;

    let mut run = Run::of(&project, None)?;
    run.refused("stop", &json!({}), -32002)?;
    let error = run.refused("initialize", &json!({"versions": [2]}), -32001)?;
    assert_eq!(error["data"], json!({"command": [1], "program": [2]}));
    let welcome = run.result("initialize", &json!({"versions": [1, 2]}))?;
    assert_eq!(welcome["version"], 1);
    assert_eq!(welcome.get("agent"), None);
    run.told("engine", &json!({"state": "starting"}))?;
    run.told("engine", &json!({"state": "running"}))?;
    let deployed = run.told("deploy", &json!({"state": "deployed"}))?;
    assert_eq!(deployed["declares"]["agents"][0]["name"], "assistant");
    run.told("agent", &answered_by("test_model"))?;
    a_version_is_approved(&mut run, &waits)?;
    writes_are_approved_and_rejected(&mut run)?;
    a_list_is_approved_only_with_what_is_taken_out(&mut run)?;
    a_screen_comes_with_its_text_and_its_tree(&mut run)?;
    assert_eq!(project.received().await?, [] as [Value; 0]);
    a_save_that_does_not_build_names_its_file(&project, &mut run)?;

    let kept = a_key_is_entered(&project, &mut run)?;
    let kind = &deployed["declares"]["providers"][0]["kind"];
    run.result("key", &json!({"name": kind, "key": KEY}))?;
    run.read = 0;
    run.told("agent", &answered_by("real_model"))?;
    run.result("say", &json!({"text": "hello"}))?;
    run.read = 0;
    run.told("conversation", &json!({}))?;
    let stopped = run.result("stop", &json!({}))?;
    assert_eq!(stopped, json!({}));
    let last = run.said.get(run.read - 2).context("nothing before it")?;
    assert_eq!(last["params"], json!({"state": "stopped"}));
    let words = run.ended()? + &kept;
    ensure!(!words.contains(KEY), "the key was said");
    ensure!(project.engine().is_err(), "its containers remain");

    let mut again = Run::of(&project, None)?;
    again.result("initialize", &json!({"versions": [1]}))?;
    let first = again.told("agent", &json!({"name": "assistant"}))?;
    assert_eq!(first, answered_by("real_model"));
    // As a `keys set` that fails leaves it.
    let added = project.folder.join("aikuora/.aikuora/dev/added.json");
    let mut kept: Value = serde_json::from_slice(&std::fs::read(&added)?)?;
    kept["keyed"] = json!([]);
    std::fs::write(&added, kept.to_string())?;
    again.told("agent", &answered_by("test_model"))?;
    again.result("stop", &json!({}))?;
    ensure!(!again.ended()?.contains(KEY), "the key was said");
    holds_no_key(&project.folder)
}

/// Messages go to the project's one agent, and `by` answers for it.
fn answered_by(by: &str) -> Value {
    json!({"name": "assistant", "answers": [{"agent": "assistant", "by": by}]})
}

/// An agent's run refuses an answer and a key, and the end of its input stops its engine; the id of
/// the version that goes on waiting.
fn an_agent_answers_nothing(project: &Project) -> Result<Value> {
    let mut run = Run::of(project, Some(MARK))?;
    let welcome = run.result("initialize", &json!({"versions": [1]}))?;
    assert_eq!(welcome["agent"], MARK);
    let question = run.told("question", &json!({"kind": "changes"}))?;
    run.told("needs_person", &json!({"agent": MARK}))?;
    let answer = json!({"question": question["id"], "approve": true});
    run.refused("answer", &answer, -32003)?;
    run.refused("key", &json!({"name": "notes", "key": KEY}), -32003)?;
    let offered = run.result("offer", &json!({}))?;
    assert_eq!(offered["questions"], json!([question["id"]]));
    run.input = None;
    run.told("engine", &json!({"state": "stopped"}))?;
    ensure!(!run.ended()?.contains(KEY), "the key was said");
    ensure!(project.engine().is_err(), "its containers remain");
    Ok(question["version"].clone())
}

/// What the version may not do is told tool by tool, and is settled by the person's answer; the apps
/// and what they print are told too.
fn a_version_is_approved(run: &mut Run, waited: &Value) -> Result<()> {
    let question = run.told("question", &json!({"kind": "changes"}))?;
    ensure!(
        question["version"].as_u64() > waited.as_u64(),
        "each start deploys: {question}"
    );
    let tool = &question["tools"][0];
    assert_eq!(tool["tool"], json!({"name": "add_note", "new": false}));
    assert_eq!(tool["call"]["method"], "POST");
    assert_eq!(question["goes"][0]["goes"]["to"], "test_system");
    let answer = json!({"question": question["id"], "approve": true});
    let answered = run.result("answer", &answer)?;
    assert_eq!(answered, json!({"approved": true}));
    run.refused("answer", &answer, -32004)?;
    let ready = json!({"name": "apps/web", "state": "ready"});
    let ready = run.told("program", &ready)?;
    ensure!(ready["address"].as_str().is_some(), "{ready}");
    let printed = |said: &&Value| said["params"]["program"] == "systems/notes";
    ensure!(
        run.said.iter().any(|said| printed(&said)),
        "nothing printed"
    );
    Ok(())
}

fn writes_are_approved_and_rejected(run: &mut Run) -> Result<()> {
    for (text, approve, state) in [
        ("buy bread", true, "succeeded"),
        ("sell bread", false, "failed"),
    ] {
        let question = run.write(text)?;
        run.result("answer", &json!({"question": question, "approve": approve}))?;
        assert_eq!(run.event("tool_result")?["state"], state);
        run.event("turn_ended")?;
    }
    run.result("say", &json!({"text": "/list_notes {}"}))?;
    let listed = run.event("tool_result")?["output"].to_string();
    ensure!(listed.contains("buy bread"), "{listed}");
    ensure!(!listed.contains("sell bread"), "{listed}");
    run.event("turn_ended")?;
    Ok(())
}

fn its_agent_writes_scripts(project: &Project) -> Result<()> {
    let agent = project.folder.join("aikuora/agents/assistant.ts");
    let declared = std::fs::read_to_string(&agent)?;
    let tools = "tools: [addNote, listNotes],";
    ensure!(declared.contains(tools), "{declared}");
    let scripts = declared.replace(tools, &format!("{tools}\n  scripts: true,"));
    Ok(std::fs::write(&agent, scripts)?)
}

/// Many writes are one question, never one of kind `call`, which a program that knows no list cannot
/// approve.
fn a_list_is_approved_only_with_what_is_taken_out(run: &mut Run) -> Result<()> {
    let script = "together(add_note, [{'text': f'many {n}'} for n in range(1, 4)])";
    let line = format!("/run_script {}", json!({"script": script}));
    run.result("say", &json!({"text": line}))?;
    let question = run.told("question", &json!({}))?;
    assert_eq!(question["kind"], "calls");
    assert_eq!(
        (&question["count"], &question["of"]),
        (&json!(3), &json!(1))
    );
    assert_eq!(
        question["calls"][1]["call"],
        r#"POST /notes {"text":"many 2"}"#
    );
    let answer = |more: Value| {
        let mut answer = json!({"question": question["id"], "approve": true});
        answer
            .as_object_mut()
            .context("no object")?
            .extend(more.as_object().context("no object")?.clone());
        anyhow::Ok(answer)
    };
    run.refused("answer", &answer(json!({}))?, -32602)?;
    run.refused("answer", &answer(json!({"taken_out": ["gone"]}))?, -32602)?;
    let offered = run.result("offer", &json!({}))?;
    assert_eq!(offered["questions"], json!([question["id"]]));
    let second = &question["calls"][1]["id"];
    let answered = run.result("answer", &answer(json!({"taken_out": [second]}))?)?;
    assert_eq!(answered, json!({"approved": true}));
    assert_eq!(run.event("script_ended")?["state"], "succeeded");
    run.event("turn_ended")?;
    run.result("say", &json!({"text": "/list_notes {}"}))?;
    let listed = run.event("tool_result")?["output"].to_string();
    ensure!(
        listed.contains("many 1") && listed.contains("many 3"),
        "{listed}"
    );
    ensure!(!listed.contains("many 2"), "{listed}");
    Ok(())
}

/// A table comes as its text and the tree that draws it, and one that is refused says why.
fn a_screen_comes_with_its_text_and_its_tree(run: &mut Run) -> Result<()> {
    let table = json!({"kind": "collection", "title": "Notes", "columns": ["text"],
        "rows": [["buy bread"]]});
    let say = |content: Value| json!({"text": format!("/show {}", json!({"content": content}))});
    run.result("say", &say(json!([table])))?;
    let answer = run.event("answer")?;
    assert_eq!(answer["text"], "Notes (1)\n1. text: buy bread");
    let surface = &answer["tree"]["message"]["createSurface"];
    let kinds = surface["components"].as_array().context("no components")?;
    ensure!(
        kinds.iter().any(|each| each["component"] == "collection"),
        "{answer}"
    );
    run.event("turn_ended")?;
    run.result(
        "say",
        &say(json!([{"kind": "html", "html": "<b>hello</b>"}])),
    )?;
    let refused = run.event("tree_refused")?;
    assert_eq!(refused["error"]["code"], "tree_refused");
    ensure!(!refused.to_string().contains("<b>"), "{refused}");
    run.event("turn_ended")?;
    Ok(())
}

fn a_save_that_does_not_build_names_its_file(project: &Project, run: &mut Run) -> Result<()> {
    let tool = project.folder.join("aikuora/tools/add-note.ts");
    let saved = std::fs::read_to_string(&tool)?;
    std::fs::write(&tool, format!("import \"../gone.ts\";\n{saved}"))?;
    let failed = run.told("deploy", &json!({"state": "failed"}))?;
    assert_eq!(failed["file"]["path"], "aikuora/tools/add-note.ts");
    assert_eq!(failed["file"]["line"], 1);
    let output = failed["output"].as_str().context("no output")?;
    ensure!(output.contains("gone.ts"), "{output}");
    std::fs::write(&tool, saved)?;
    run.told("clear", &json!({}))?;
    Ok(())
}

/// Once its key is entered, a connector's calls go to its real host, the one that waits too; what the engine printed until
/// then.
fn a_key_is_entered(project: &Project, run: &mut Run) -> Result<String> {
    // A key in the place of a name is not said back.
    run.refused("key", &json!({"name": KEY, "key": KEY}), -32000)?;
    run.refused("say", &json!({"text": "hello", "agent": KEY}), -32000)?;
    let shown = run.write("more")?;
    let before = run.read;
    let goes = run.result("key", &json!({"name": "notes", "key": KEY}))?;
    assert_eq!(goes["goes"], "its real address");
    // The write that waits is asked again, before or after that result.
    run.read = before;
    let question = run.told("question", &json!({"kind": "call"}))?;
    assert_eq!(question["goes"]["to"], "real_system");
    run.told("settled", &json!({"question": shown}))?;
    // A yes to what was on screen before does not send it to the real system.
    let answer = json!({"question": shown, "approve": true});
    run.refused("answer", &answer, -32004)?;
    let answer = json!({"question": question["id"], "approve": true});
    run.result("answer", &answer)?;
    assert_eq!(run.event("tool_result")?["state"], "failed");
    let logs = Command::new("docker")
        .args(["compose", "--project-name", &project.engine()?, "logs"])
        .output()?;
    ensure!(logs.status.success(), "the engine's logs were not read");
    Ok(String::from_utf8_lossy(&logs.stdout).into_owned())
}

/// Whether no file of the project, its engine's and its logs included, holds the key.
fn holds_no_key(folder: &Path) -> Result<()> {
    for entry in std::fs::read_dir(folder)? {
        let path = entry?.path();
        if path.is_dir() && !path.is_symlink() {
            if !path.ends_with("node_modules") {
                holds_no_key(&path)?;
            }
        } else if let Ok(bytes) = std::fs::read(&path) {
            let held = bytes.windows(KEY.len()).any(|part| part == KEY.as_bytes());
            ensure!(!held, "{} holds the key", path.display());
        }
    }
    Ok(())
}
