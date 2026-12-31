//! What a run says and does when Docker, the platform or the disk fails for a moment, on stand-ins of
//! the three.

use std::fs;
use std::io::Write;
use std::os::unix::fs::PermissionsExt;
use std::path::{Path, PathBuf};
use std::sync::Mutex as Shared;

use axum::extract::{Path as Asked, State as Kept};
use axum::http::StatusCode;
use axum::routing::{get, post};
use axum::{Json, Router};
use link::Link;
use serde_json::{Value, json};

use super::*;
use crate::session::{Address, Credential, Session};

const PROJECT: &str = "0b0e7f4e-7c55-4c4e-9d55-6b1d2f0c9a01";
const APPROVAL: &str = "approval-1";

/// The versions a stand-in platform was sent.
#[derive(Default)]
struct Versions {
    sent: u32,
    /// Whether the one it was just sent, whose answer is lost, is not there yet.
    late: bool,
    /// What it answers when it was sent one, instead of its number.
    fails: Option<StatusCode>,
    /// Whether it can say how a version stands, and what it says.
    silent: bool,
    state: &'static str,
    /// Where it writes that it was asked for anything else, such as the keys that are missing.
    asked: Option<Told>,
}

type Platform = Arc<Shared<Versions>>;

/// What a program was told, in one text.
#[derive(Clone, Default)]
struct Told(Arc<Shared<Vec<u8>>>);

impl Write for Told {
    fn write(&mut self, piece: &[u8]) -> std::io::Result<usize> {
        self.0.lock().unwrap().extend_from_slice(piece);
        Ok(piece.len())
    }

    fn flush(&mut self) -> std::io::Result<()> {
        Ok(())
    }
}

/// Writes that it was asked, once what the run had told by then was surely written.
async fn other(Kept(platform): Kept<Platform>) -> StatusCode {
    let asked = platform.lock().unwrap().asked.clone();
    if let Some(mut asked) = asked {
        tokio::time::sleep(Duration::from_millis(300)).await;
        asked.write_all(b"{\"method\":\"asked\"}\n").unwrap();
    }
    StatusCode::NOT_FOUND
}

/// Every deploy, trouble and answer `run` told, in order.
async fn told(run: &mut Run<'_>, told: &Told) -> Vec<String> {
    run.front.tell(&News::Conversation {});
    loop {
        let text = String::from_utf8(told.0.lock().unwrap().clone()).unwrap();
        if text.contains("\"conversation\"") {
            return text.lines().filter_map(briefly).collect();
        }
        tokio::time::sleep(Duration::from_millis(5)).await;
    }
}

fn briefly(line: &str) -> Option<String> {
    let told: Value = serde_json::from_str(line).unwrap();
    let params = &told["params"];
    match told["method"].as_str()? {
        "deploy" => Some(params["state"].as_str()?.to_owned()),
        method @ ("trouble" | "asked") => Some(method.to_owned()),
        "agent" => {
            let each = params["answers"].as_array()?.iter();
            let each = each.map(|each| format!("{}: {}", each["agent"], each["by"]));
            Some(each.collect::<Vec<_>>().join(", ").replace('"', ""))
        }
        _ => None,
    }
}

async fn upload(Kept(platform): Kept<Platform>) -> (StatusCode, Json<Value>) {
    let mut versions = platform.lock().unwrap();
    versions.sent += 1;
    if let Some(status) = versions.fails {
        return (status, Json(json!({"error": "no"})));
    }
    versions.late = false;
    (
        StatusCode::ACCEPTED,
        Json(json!({"version": versions.sent})),
    )
}

async fn version(
    Kept(platform): Kept<Platform>,
    Asked((_, number)): Asked<(String, u32)>,
) -> (StatusCode, Json<Value>) {
    let versions = platform.lock().unwrap();
    if versions.silent {
        return (StatusCode::BAD_GATEWAY, Json(json!({"error": "silent"})));
    }
    if number > versions.sent - u32::from(versions.late) {
        return (
            StatusCode::NOT_FOUND,
            Json(json!({"error": "no such version"})),
        );
    }
    let state = versions.state;
    let version = json!({"version": number, "state": state, "refusal": "no", "changes": [], "project_admins": 1});
    (StatusCode::OK, Json(version))
}

/// A program in `folder` that does what `does` says, there.
fn script(folder: &Path, name: &str, does: &str) -> PathBuf {
    let path = folder.join(name);
    fs::write(
        &path,
        format!("#!/bin/sh\ncd \"$(dirname \"$0\")\"\n{does}\n"),
    )
    .unwrap();
    fs::set_permissions(&path, PermissionsExt::from_mode(0o755)).unwrap();
    path
}

/// A project with an engine that is not there: `docker` and `pnpm` are scripts, and the platform a
/// stand-in.
struct Project {
    folder: PathBuf,
    local: Local,
    reached: Reached,
    platform: Platform,
    programs: Programs,
    front: Front,
    told: Told,
}

impl Project {
    async fn of(test: &str) -> Self {
        let name = format!("aikuora-run-{}-{test}", std::process::id());
        let folder = std::env::temp_dir().join(name);
        let project = folder.join("aikuora");
        fs::create_dir_all(&project).unwrap();
        fs::write(project.join("package.json"), "{}").unwrap();
        let mut local = Local::open(&project).unwrap();
        local.tools.docker = script(
            &folder,
            "docker",
            "case \" $* \" in *' up '*) if [ -e down ]; then rm down; echo 'no docker' >&2; exit 1; fi;; esac",
        );
        local.tools.pnpm = script(
            &folder,
            "pnpm",
            "if [ \"$1\" = exec ]; then mkdir -p aikuora/.aikuora/build; cp bundle.js aikuora/.aikuora/build/project.js; fi",
        );
        let platform = Platform::default();
        platform.lock().unwrap().state = "active";
        let router = Router::new()
            .route(
                "/v1/projects/{project}/events",
                get(async || Json(json!({"events": [], "next": "0"}))),
            )
            .route(
                "/v1/projects/{project}/deploy-credentials",
                post(async || (StatusCode::CREATED, Json(json!({"credential": "deploy"})))),
            )
            .route("/v1/projects/{project}/versions", post(upload))
            .route("/v1/projects/{project}/versions/{number}", get(version))
            .fallback(other)
            .with_state(platform.clone());
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let address = format!("http://{}", listener.local_addr().unwrap());
        tokio::spawn(async move { axum::serve(listener, router).await });
        let told = Told::default();
        let link = Link::new(&address).unwrap();
        let reached = Reached {
            platform: link.clone(),
            issuer: link,
            session: Session {
                address: Address::parse(&address).unwrap(),
                credential: Credential::parse("operator").unwrap(),
            },
            project: PROJECT.to_owned(),
        };
        Self {
            folder,
            local,
            reached,
            platform,
            programs: Programs::default(),
            front: Front::told_in(told.clone()),
            told,
        }
    }

    /// The next build makes a project that declares this.
    fn builds(&self, declares: &Value) {
        write_bundle(&self.folder.join("bundle.js"), declares);
    }

    fn run(&mut self) -> Run<'_> {
        let others = (&mut self.programs, &mut self.front);
        Run::new(&mut self.local, &self.reached, others)
    }
}

impl Drop for Project {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.folder);
    }
}

/// Writes at `path` a bundle that declares this.
fn write_bundle(path: &Path, declares: &Value) {
    let bundle = format!("export const manifest = () => {:?};", declares.to_string());
    fs::write(path, bundle).unwrap();
}

/// A project with one connector, and an agent on a model of each of `kinds`.
fn declares(kinds: &[&str]) -> Value {
    let each = |of: fn(&str) -> Value| kinds.iter().copied().map(of).collect::<Vec<_>>();
    json!({
        "connectors": [{"name": "records", "host": "records.example", "endpoints": {}}],
        "tools": [],
        "agents": each(|kind| json!({"name": format!("on-{kind}"), "description": "Helps", "model": kind, "tools": []})),
        "models": each(|kind| json!({"name": kind, "provider": kind, "id": "a-model"})),
        "providers": each(|kind| json!({"name": kind, "kind": kind})),
    })
}

fn declared(kinds: &[&str]) -> Declared {
    serde_json::from_value(declares(kinds)).unwrap()
}

/// Whether each agent is told to be answered by this.
fn answered(run: &Run<'_>, by: &[(&str, &str)]) -> bool {
    let each = by
        .iter()
        .map(|(agent, by)| json!({"agent": agent, "by": by}));
    serde_json::to_value(&run.answers).unwrap() == Value::from_iter(each)
}

/// A run whose version declares an agent on each of `kinds`.
async fn goes_on<'a>(project: &'a mut Project, kinds: &[&str]) -> Run<'a> {
    let mut run = project.run();
    run.watch
        .deployed(super::super::adapters::files::files(&run.local.project));
    let version = declared(kinds);
    run.connect(&version).await.unwrap();
    run.meet(&version);
    run.versions.runs(0);
    run.declared = Some(version);
    run.tell_agent();
    run
}

/// A write to `records` waits, and is asked about.
fn a_write_waits(run: &mut Run<'_>) {
    let event: Event = serde_json::from_value(json!({
        "type": "tool_waiting", "tool_call_id": "1", "approval_id": APPROVAL,
        "tree": {"id": "tree", "version": 1, "root": {"kind": "effect", "id": "effect", "tool": "save",
            "connector": "records", "host": "records.example", "method": "POST", "path": "/records",
            "write": true, "children": [
                {"kind": "text", "id": "description", "text": "Saves a record."},
                {"kind": "action", "id": "yes", "action": "approve"},
                {"kind": "action", "id": "no", "action": "reject"}]}}
    }))
    .unwrap();
    run.waiting.wait("session", &event);
    run.ask_call(&event);
}

/// The question about that write that says where it goes now.
fn asks_where_it_goes(run: &Run<'_>) -> String {
    let goes = run.local.state.routes.goes("records", "records.example");
    goes.unwrap().question(APPROVAL)
}

#[tokio::test]
async fn a_write_is_asked_again_though_the_disk_fails() {
    let mut project = Project::of("disk").await;
    let kept = project.folder.join("aikuora/.aikuora/dev/state.json");
    let mut run = project.run();
    let version = declared(&["anthropic"]);
    run.connect(&version).await.unwrap();
    a_write_waits(&mut run);
    let before = asks_where_it_goes(&run);
    assert_eq!(run.desk.waiting(), std::slice::from_ref(&before));
    run.local.keyed("records", true).unwrap();
    fs::remove_file(&kept).unwrap();
    fs::create_dir_all(kept.join("full")).unwrap();
    run.connect(&version).await.unwrap_err();
    let after = asks_where_it_goes(&run);
    assert_ne!(before, after, "its calls go to the real system");
    assert_eq!(run.desk.waiting(), [after]);
}

#[tokio::test]
async fn what_answers_is_unknown_until_it_is_known_which_version_runs() {
    let mut project = Project::of("silent").await;
    let platform = project.platform.clone();
    let program = project.told.clone();
    project.builds(&declares(&["openai"]));
    project.local.keyed("openai", true).unwrap();
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    assert!(answered(&run, &[("on-anthropic", "test_model")]));
    platform.lock().unwrap().silent = true;
    run.deploy().await.unwrap();
    assert_eq!(platform.lock().unwrap().sent, 1);
    assert!(answered(&run, &[("on-anthropic", "unknown")]));
    // It is asked again, each time later, and goes on not being known.
    let first = run.asks_after;
    run.catch_up().await.unwrap();
    assert_eq!(run.asks_after, first * 2);
    assert!(answered(&run, &[("on-anthropic", "unknown")]));

    platform.lock().unwrap().silent = false;
    run.asks_at = None;
    let _ = run.catch_up().await;
    assert!(answered(&run, &[("on-openai", "real_model")]));
    assert_eq!(run.agent.as_deref(), Some("on-openai"));
    assert_eq!(
        told(&mut run, &program).await,
        [
            "on-anthropic: test_model",
            "started",
            "failed",
            "on-anthropic: unknown",
            "deployed",
            "on-openai: real_model",
        ]
    );
}

#[tokio::test]
async fn what_answers_is_unknown_while_a_deploy_changes_addresses() {
    let mut project = Project::of("changes").await;
    let program = project.told.clone();
    project.builds(&declares(&["openai"]));
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    run.local.keyed("openai", true).unwrap();
    let _ = run.deploy().await;
    // The next one changes none.
    let _ = run.deploy().await;
    assert_eq!(
        told(&mut run, &program).await,
        [
            "on-anthropic: test_model",
            "started",
            "deployed",
            "on-anthropic: unknown",
            "on-openai: real_model",
            "started",
            "deployed",
        ]
    );
}

#[tokio::test]
async fn what_answers_is_unknown_as_soon_as_a_deploy_changes_it() {
    let mut project = Project::of("same-addresses").await;
    let program = project.told.clone();
    // The key was there before, so the version that uses it changes no address.
    project.local.keyed("openai", true).unwrap();
    let mut second = declares(&["openai"]);
    second["agents"][0]["name"] = json!("on-anthropic");
    project.builds(&second);
    project.platform.lock().unwrap().asked = Some(program.clone());
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    let _ = run.deploy().await;
    assert_eq!(
        told(&mut run, &program).await,
        [
            "on-anthropic: test_model",
            "started",
            "deployed",
            "on-anthropic: unknown",
            "asked",
            "on-anthropic: real_model",
        ]
    );
}

#[tokio::test]
async fn a_version_whose_answer_was_lost_is_found_again() {
    let mut project = Project::of("lost").await;
    let platform = project.platform.clone();
    project.builds(&declares(&["openai"]));
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    platform.lock().unwrap().fails = Some(StatusCode::BAD_GATEWAY);
    run.deploy().await.unwrap();
    assert!(answered(&run, &[("on-anthropic", "unknown")]));
    let _ = run.catch_up().await;
    assert!(answered(&run, &[("on-openai", "test_model")]));
}

#[tokio::test]
async fn a_version_the_platform_did_not_take_leaves_the_one_before() {
    let mut project = Project::of("not-taken").await;
    let platform = project.platform.clone();
    project.builds(&declares(&["openai"]));
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    platform.lock().unwrap().fails = Some(StatusCode::BAD_REQUEST);
    run.deploy().await.unwrap();
    assert!(answered(&run, &[("on-anthropic", "test_model")]));
}

#[tokio::test]
async fn that_it_will_not_be_known_which_version_runs_is_told_once() {
    let mut project = Project::of("two-lost").await;
    let platform = project.platform.clone();
    let program = project.told.clone();
    project.builds(&declares(&["openai"]));
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    platform.lock().unwrap().fails = Some(StatusCode::BAD_GATEWAY);
    run.deploy().await.unwrap();
    run.deploy().await.unwrap();
    run.catch_up().await.unwrap();
    run.asks_at = None;
    run.catch_up().await.unwrap();
    let told = told(&mut run, &program).await;
    let told: Vec<&str> = told.iter().map(String::as_str).collect();
    let deploys = [
        "started",
        "failed",
        "on-anthropic: unknown",
        "started",
        "failed",
    ];
    assert_eq!(told[0], "on-anthropic: test_model");
    assert_eq!(told[1..], [&deploys[..], &["trouble"]].concat());
}

#[tokio::test]
async fn a_version_that_is_refused_later_leaves_the_one_before() {
    let mut project = Project::of("refused").await;
    let platform = project.platform.clone();
    project.builds(&declares(&["openai"]));
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    platform.lock().unwrap().silent = true;
    run.deploy().await.unwrap();
    {
        let mut versions = platform.lock().unwrap();
        versions.silent = false;
        versions.state = "refused";
    }
    run.catch_up().await.unwrap();
    assert!(answered(&run, &[("on-anthropic", "test_model")]));
}

#[tokio::test]
async fn no_address_changes_while_it_is_not_known_which_version_runs() {
    let mut project = Project::of("held").await;
    let platform = project.platform.clone();
    project.builds(&declares(&["openai"]));
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    platform.lock().unwrap().silent = true;
    run.deploy().await.unwrap();
    let before = run.local.state.routes.clone();
    run.local.keyed("records", true).unwrap();
    run.catch_up().await.unwrap();
    assert_eq!(run.local.state.routes, before);
}

#[tokio::test]
async fn an_added_agent_is_told_though_egress_failed_once_to_start() {
    let mut project = Project::of("egress").await;
    project.builds(&declares(&["anthropic", "openai"]));
    let docker_fails_once = project.folder.join("down");
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    // Its addresses change too, so `egress` starts again.
    run.local.keyed("anthropic", true).unwrap();
    fs::write(docker_fails_once, "").unwrap();
    run.deploy().await.unwrap_err();
    let both = |by| [("on-anthropic", by), ("on-openai", by)];
    assert!(answered(&run, &both("unknown")));
    let _ = run.catch_up().await;
    run.tell_answers();
    assert!(answered(&run, &both("test_model")));
}

#[tokio::test]
async fn a_key_that_failed_once_is_not_refused_the_next_time() {
    let mut project = Project::of("again").await;
    let docker_fails_once = project.folder.join("down");
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    let set = |run: &mut Run<'_>, set| run.local.keyed("records", set).unwrap();
    let real = |run: &Run<'_>| run.local.state.routes.keyed.contains("records");
    set(&mut run, true);
    fs::write(docker_fails_once, "").unwrap();
    run.catch_up().await.unwrap_err();
    // `egress` goes back, and the same addresses are not tried on and on.
    run.catch_up().await.unwrap();
    assert!(run.back.is_none() && !real(&run));
    // As `keys set` leaves it when it gives up, and when it is run again.
    set(&mut run, false);
    run.catch_up().await.unwrap();
    set(&mut run, true);
    run.catch_up().await.unwrap();
    assert!(real(&run));
}

#[tokio::test]
async fn a_version_whose_manifest_cannot_be_read_is_never_made() {
    let mut project = Project::of("manifest").await;
    let platform = project.platform.clone();
    fs::write(project.folder.join("bundle.js"), "export const other = 1;").unwrap();
    let mut run = goes_on(&mut project, &["anthropic"]).await;
    run.deploy().await.unwrap();
    assert_eq!(platform.lock().unwrap().sent, 0);
    assert!(answered(&run, &[("on-anthropic", "test_model")]));
}

mod unchanged;
