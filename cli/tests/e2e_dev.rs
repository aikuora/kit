//! `aikuora dev` end to end, as a developer uses it: the starter in a folder of its own, the engine
//! in Docker from images built at its pinned commit, and a pseudo-terminal, since only a terminal's
//! lines may approve anything. The developer refuses what the version may do, is asked again and
//! approves it; the agent then asks to send a write, which leaves once when approved and never when
//! rejected, as the stand-in system's own record of what it received says. A start with a pipe in
//! place of the terminal approves nothing, whatever the pipe says. A save is deployed, an app
//! is added, a real key sends a connector's calls to its real host, and `--reset` removes the engine.
//! A second test runs the notes template, with its app and its test system, and a third an engine
//! whose `sandbox` ends at its start. `moon run repo:e2e` runs it.

mod repository;

use std::io::{Read, Write};
use std::os::unix::fs::PermissionsExt;
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc::{Receiver, channel};
use std::time::{Duration, Instant};

use anyhow::{Context, Result, ensure};
use link::Link;
use repository::repository;
use serde_json::{Value, json};

/// The images `engine.sh images` builds from the engine's checkout.
const IMAGES: &str = "aikuora-kit-e2e/{name}:local";
/// The same images, but for a `sandbox` that ends as it does when it cannot isolate a project.
const ENDING: &str = "aikuora-kit-e2e-ending/{name}:local";
const REASON: &str = "Error: a wall around a project's process could not be raised";
/// Names the folder to keep the projects in, for the run with no network: a project is one
/// `aikuora dev` already ran in, so its packages are installed.
const KEPT: &str = "AIKUORA_E2E_PROJECTS";
/// The first start prepares the engine's database and keys, and installs the project's packages.
const STARTED_WITHIN: Duration = Duration::from_secs(300);
const ANSWERED_WITHIN: Duration = Duration::from_secs(60);
/// Some of the variables that coding agents set for what they run (`cli/src/dev/domain/agents.rs`).
const AGENT_MARKS: [&str; 5] = [
    "AI_AGENT",
    "CLAUDECODE",
    "CODEX_THREAD_ID",
    "CURSOR_AGENT",
    "OPENCODE",
];
const CTRL_C: &str = "\u{3}";

/// A copy of a template in a folder of its own, its engine removed with it when dropped.
struct Project {
    folder: PathBuf,
    /// Whether the folder stays for the next run of this test, with the packages it installed.
    kept: bool,
    images: &'static str,
}

impl Project {
    /// In the home folder, as a developer's is: outside this repository, whose pnpm workspace would
    /// take the project in, and where a Docker that runs in a virtual machine shares it.
    fn of(template: &str) -> Result<Self> {
        let kept = std::env::var_os(KEPT);
        let folder = match &kept {
            Some(kept) => PathBuf::from(kept).join(template),
            None => std::env::home_dir()
                .context("no home folder")?
                .join(format!(".aikuora-e2e-{}-{template}", std::process::id())),
        };
        let kept = kept.is_some();
        if kept && folder.is_dir() {
            return Ok(Self {
                folder,
                kept,
                images: IMAGES,
            });
        }
        std::fs::create_dir_all(&folder)?;
        let project = Self {
            folder,
            kept,
            images: IMAGES,
        };
        let example = repository().join("examples").join(template);
        for part in ["aikuora", "apps", "systems"] {
            if example.join(part).is_dir() {
                copy(&example.join(part), &project.folder.join(part))?;
            }
        }
        // Where Node and pnpm come from proto, they run only in a folder that says which ones.
        let pinned = std::fs::read_to_string(repository().join(".prototools"))?;
        let tools = pinned
            .lines()
            .filter(|line| line.starts_with("node =") || line.starts_with("pnpm ="))
            .fold(String::new(), |tools, line| tools + line + "\n");
        std::fs::write(project.folder.join(".prototools"), tools)?;
        Ok(project)
    }

    /// The command run in the folder, with the test's images.
    fn aikuora(&self, program: &str) -> Command {
        let mut command = Command::new(program);
        command
            .current_dir(&self.folder)
            .env("AIKUORA_DEV_ENGINE_IMAGES", self.images);
        // The test plays a person, even when a coding agent runs it.
        for mark in AGENT_MARKS {
            command.env_remove(mark);
        }
        command
    }

    /// The Compose project `aikuora dev` started here, as Docker lists it by its file.
    fn engine(&self) -> Result<String> {
        let listed = Command::new("docker")
            .args(["compose", "ls", "--all", "--format", "json"])
            .output()?;
        let listed: Vec<Value> = serde_json::from_slice(&listed.stdout)?;
        let file = self.folder.canonicalize()?.join("aikuora/.aikuora/dev");
        let file = file.to_string_lossy().into_owned();
        listed
            .iter()
            .find(|each| {
                each["ConfigFiles"]
                    .as_str()
                    .is_some_and(|at| at.starts_with(&file))
            })
            .and_then(|each| each["Name"].as_str())
            .map(str::to_owned)
            .context("Docker lists no engine of this folder")
    }

    /// Every call the stand-in system received, its method, path and body.
    async fn received(&self) -> Result<Vec<Value>> {
        let port = Command::new("docker")
            .args(["port", &format!("{}-standin-1", self.engine()?), "8081"])
            .output()?;
        let address = String::from_utf8(port.stdout)?;
        let control = Link::new(&format!("http://{}", address.trim()))?;
        let answer = control
            .send(link::Outgoing {
                method: "GET",
                path: "/received",
                bearer: None,
                body: None,
            })
            .await?;
        Ok(answer.json()?)
    }
}

/// Copies a folder without what its tools wrote in it.
fn copy(from: &Path, to: &Path) -> Result<()> {
    std::fs::create_dir(to)?;
    for entry in std::fs::read_dir(from)? {
        let entry = entry?;
        let name = entry.file_name();
        if entry.file_type()?.is_file() {
            std::fs::copy(entry.path(), to.join(name))?;
        } else if name != "node_modules" && name != "dist" && name != ".aikuora" {
            copy(&entry.path(), &to.join(name))?;
        }
    }
    Ok(())
}

impl Drop for Project {
    fn drop(&mut self) {
        let _ = self
            .aikuora(env!("CARGO_BIN_EXE_aikuora"))
            .args(["dev", "--reset"])
            .output();
        if !self.kept {
            let _ = std::fs::remove_dir_all(&self.folder);
        }
    }
}

/// A run of `aikuora dev`: what it showed so far, and where the next expected words are looked for.
struct Dev {
    child: Child,
    input: ChildStdin,
    pieces: Receiver<String>,
    shown: String,
    read: usize,
}

impl Dev {
    /// Runs it in a pseudo-terminal, which the system's own `script` makes.
    fn in_terminal(project: &Project) -> Result<Self> {
        Self::started(Self::terminal(project))
    }

    /// Runs it in a pseudo-terminal that a coding agent opened.
    fn in_an_agents_terminal(project: &Project) -> Result<Self> {
        let mut command = Self::terminal(project);
        command.env(AGENT_MARKS[0], "1");
        Self::started(command)
    }

    fn terminal(project: &Project) -> Command {
        let binary = env!("CARGO_BIN_EXE_aikuora");
        let mut command = project.aikuora("script");
        if cfg!(target_os = "macos") {
            command.args(["-q", "/dev/null", binary, "dev"]);
        } else {
            command.args(["-qec", &format!("{binary} dev"), "/dev/null"]);
        }
        command
    }

    /// Runs it with a pipe as its standard input.
    fn in_pipe(project: &Project) -> Result<Self> {
        let mut command = project.aikuora(env!("CARGO_BIN_EXE_aikuora"));
        command.arg("dev");
        Self::started(command)
    }

    fn started(mut command: Command) -> Result<Self> {
        let mut child = command
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::inherit())
            .spawn()?;
        let input = child.stdin.take().context("no standard input")?;
        let mut output = child.stdout.take().context("no standard output")?;
        let (sender, pieces) = channel();
        std::thread::spawn(move || {
            let mut piece = [0; 4096];
            while let Ok(count @ 1..) = output.read(&mut piece) {
                let text = String::from_utf8_lossy(&piece[..count]).into_owned();
                let _ = sender.send(text);
            }
        });
        Ok(Self {
            child,
            input,
            pieces,
            shown: String::new(),
            read: 0,
        })
    }

    /// Waits until `words` are shown after the last ones waited for; what was shown up to them.
    fn until(&mut self, words: &str, within: Duration) -> Result<String> {
        let started = Instant::now();
        loop {
            self.shown.extend(self.pieces.try_iter());
            if let Some(at) = self.shown[self.read..].find(words) {
                let end = self.read + at + words.len();
                let found = self.shown[self.read..end].to_owned();
                self.read = end;
                return Ok(found);
            }
            ensure!(
                started.elapsed() < within && self.child.try_wait()?.is_none(),
                "never showed {words:?}, only: {}",
                self.shown
            );
            std::thread::sleep(Duration::from_millis(100));
        }
    }

    fn type_in(&mut self, text: &str) -> Result<()> {
        self.input.write_all(text.as_bytes())?;
        Ok(self.input.flush()?)
    }

    fn line(&mut self, text: &str) -> Result<()> {
        self.type_in(&format!("{text}\n"))
    }

    /// Waits until it ends on its own.
    fn ended(mut self, within: Duration) -> Result<()> {
        let started = Instant::now();
        while self.child.try_wait()?.is_none() {
            ensure!(started.elapsed() < within, "it never ended: {}", self.shown);
            std::thread::sleep(Duration::from_millis(100));
        }
        Ok(())
    }

    /// Ends it as a person does, and waits until it let go of the project, so another can start.
    fn stop(mut self) -> Result<()> {
        self.type_in(CTRL_C)?;
        self.until("Its data is kept", ANSWERED_WITHIN)?;
        self.child.wait()?;
        Ok(())
    }
}

impl Drop for Dev {
    fn drop(&mut self) {
        let _ = self.type_in(CTRL_C);
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

#[tokio::test]
async fn a_starter_runs_governed_on_one_machine() -> Result<()> {
    let project = Project::of("starter")?;
    let connector = project.folder.join("aikuora/connectors/records.ts");
    let declared = std::fs::read_to_string(&connector)?;
    pipes_approve_nothing(&project)?;
    an_agents_terminal_approves_nothing(&project)?;
    let mut dev = Dev::in_terminal(&project)?;
    let changes = dev.until("Approve these changes? [y/N] ", STARTED_WITHIN)?;
    for said in [
        "The tool save wants to write to records.example.",
        "It will send: text",
        "The call: POST /records, with text in the body (records.create)",
    ] {
        ensure!(changes.contains(said), "{said:?} is not in: {changes}");
    }
    dev.line("n")?;
    dev.until("Not approved", ANSWERED_WITHIN)?;
    dev.line("/approve")?;
    dev.until("Approve these changes? [y/N] ", ANSWERED_WITHIN)?;
    dev.line("y")?;
    dev.until("Approved: version", ANSWERED_WITHIN)?;

    dev.line("save my first record")?;
    let waiting = dev.until("Approve this call? [y/N] ", ANSWERED_WITHIN)?;
    let call = r#"POST /records {"text":"my first record"}"#;
    ensure!(waiting.contains(call), "{call} is not in: {waiting}");
    let goes = "If you approve it, it goes to a stand-in system, never to records.example.";
    ensure!(waiting.contains(goes), "{goes} is not in: {waiting}");
    assert_eq!(project.received().await?, [] as [Value; 0]);
    dev.line("y")?;
    let sent = dev.until("turn ended: answered", ANSWERED_WITHIN)?;
    ensure!(sent.contains("tool succeeded"), "{sent}");

    dev.line("save a second one")?;
    dev.until("Approve this call? [y/N] ", ANSWERED_WITHIN)?;
    dev.line("n")?;
    let rejected = dev.until("turn ended", ANSWERED_WITHIN)?;
    ensure!(rejected.contains("tool failed"), "{rejected}");
    let received = project.received().await?;
    assert_eq!(received.len(), 1, "{received:?}");
    assert_eq!(received[0]["path"], "/records");
    assert_eq!(received[0]["body"], json!({"text": "my first record"}));

    // A save is deployed on its own; what was approved stays approved.
    let tool = project.folder.join("aikuora/tools/save.ts");
    let saved = std::fs::read_to_string(&tool)? + "// saved\n";
    std::fs::write(&tool, saved)?;
    dev.until("Nothing waits for your approval", ANSWERED_WITHIN)?;
    what_a_save_adds_is_asked_as_new(&project, &mut dev)?;

    an_app_gets_its_settings(&project)?;
    a_set_key_ends_the_stand_in(&project, &mut dev).await?;

    let engine = project.engine()?;
    dev.line("save a fourth one")?;
    dev.until("Approve this call? [y/N] ", ANSWERED_WITHIN)?;
    dev.stop()?;
    a_start_that_cannot_deploy_says_where_a_call_goes(&project)?;
    ensure!(
        project.engine().is_err(),
        "its containers remain once stopped"
    );
    reset_removes_its_engine_alone(&project, &engine)?;
    // A folder that is kept starts the next run as this one.
    std::fs::write(&connector, declared)?;
    Ok(())
}

/// A template with an app and a test system: both start, the app's page answers, and an approved
/// write reaches the test system and not the stand-in.
#[tokio::test]
async fn a_templates_app_and_test_system_start_with_it() -> Result<()> {
    let project = Project::of("notes")?;
    let mut dev = Dev::in_terminal(&project)?;
    let changes = dev.until("Approve these changes? [y/N] ", STARTED_WITHIN)?;
    ensure!(changes.contains("the test system notes"), "{changes}");
    dev.line("y")?;
    dev.until("apps/web runs: open ", STARTED_WITHIN)?;
    let address = dev.until("\n", ANSWERED_WITHIN)?;
    let page = Link::new(address.trim())?
        .send(link::Outgoing {
            method: "GET",
            path: "/",
            bearer: None,
            body: None,
        })
        .await?;
    assert_eq!(page.status, 200);
    dev.line("add a note buy bread")?;
    dev.until("Approve this call? [y/N] ", ANSWERED_WITHIN)?;
    dev.line("y")?;
    let sent = dev.until("turn ended: answered", ANSWERED_WITHIN)?;
    ensure!(sent.contains("tool succeeded"), "{sent}");
    dev.line("list my notes")?;
    let listed = dev.until("turn ended: answered", ANSWERED_WITHIN)?;
    ensure!(listed.contains("buy bread"), "{listed}");
    assert_eq!(project.received().await?, [] as [Value; 0]);
    // A real model starts afresh. What it answers is not waited for: the key opens nothing.
    set_key(&project, "anthropic")?;
    dev.line("hello")?;
    dev.until("this starts a new conversation", ANSWERED_WITHIN)?;
    dev.type_in(CTRL_C)?;
    dev.until("Its data is kept", ANSWERED_WITHIN)?;
    Ok(())
}

/// An engine whose `sandbox` ends says why, instead of waiting for a build that never comes.
#[tokio::test]
async fn a_sandbox_that_ends_says_why() -> Result<()> {
    let mut project = Project::of("starter")?;
    project.images = ENDING;
    let says_why = |after: u32| {
        ending_images(after)?;
        let mut dev = Dev::in_terminal(&project)?;
        dev.until("the engine's sandbox ended", STARTED_WITHIN)?;
        dev.until(REASON, ANSWERED_WITHIN)?;
        anyhow::Ok(dev)
    };
    // While the engine starts, which ends the run, and once it started, when a build waits.
    says_why(0)?.ended(ANSWERED_WITHIN)?;
    says_why(5)?.stop()
}

/// Makes the images of `ENDING` from those of `IMAGES`, with a `sandbox` that ends after `seconds`.
fn ending_images(seconds: u32) -> Result<()> {
    let named = |pattern: &str, name: &str| pattern.replace("{name}", name);
    for name in [
        "conductor",
        "vault",
        "egress",
        "model",
        "issuer",
        "keys",
        "standin",
    ] {
        let tagged = Command::new("docker")
            .args(["tag", &named(IMAGES, name), &named(ENDING, name)])
            .status()?;
        ensure!(tagged.success(), "{name} was not tagged");
    }
    let mut build = Command::new("docker")
        .args(["build", "--quiet", "--tag", &named(ENDING, "sandbox"), "-"])
        .stdin(Stdio::piped())
        .spawn()?;
    let script = format!("sleep {seconds}; echo \\\"{REASON}\\\" >&2; exit 1");
    write!(
        build.stdin.take().context("no standard input")?,
        "FROM {}\nENTRYPOINT [\"sh\", \"-c\", \"{script}\"]\n",
        named(IMAGES, "sandbox")
    )?;
    ensure!(build.wait()?.success(), "the ending sandbox was not built");
    Ok(())
}

/// A save that sends more waits again, with what is new marked beside what was approved.
fn what_a_save_adds_is_asked_as_new(project: &Project, dev: &mut Dev) -> Result<()> {
    let connector = project.folder.join("aikuora/connectors/records.ts");
    let declared = std::fs::read_to_string(&connector)?;
    let more = r#"facts: { author: { in: "body" }, text:"#;
    std::fs::write(&connector, declared.replace("facts: { text:", more))?;
    let changes = dev.until("Approve these changes? [y/N] ", ANSWERED_WITHIN)?;
    for said in [
        "The tool save wants to write to records.example.",
        "It will send: author (new), text",
        "Approved until now: POST /records to records.example, with text in the body",
    ] {
        ensure!(changes.contains(said), "{said:?} is not in: {changes}");
    }
    dev.line("y")?;
    dev.until("Approved: version", ANSWERED_WITHIN)?;
    Ok(())
}

/// `apps add` writes settings only this user reads, and the same ones when asked again.
fn an_app_gets_its_settings(project: &Project) -> Result<()> {
    let settings = || -> Result<String> {
        let added = project
            .aikuora(env!("CARGO_BIN_EXE_aikuora"))
            .args(["apps", "add", "http://localhost:3000"])
            .output()?;
        ensure!(added.status.success(), "apps add failed");
        let file = project
            .folder
            .join("aikuora/.aikuora/dev/apps/app-localhost-3000.env");
        ensure!(file.metadata()?.permissions().mode() & 0o077 == 0);
        let text = std::fs::read_to_string(file)?;
        let said = String::from_utf8_lossy(&added.stdout).into_owned();
        for line in text.lines().filter(|line| line.contains("SECRET=")) {
            let secret = line.rsplit('=').next().unwrap_or_default();
            ensure!(secret.len() > 20 && !said.contains(secret), "{said}");
        }
        Ok(text)
    };
    let first = settings()?;
    ensure!(first.contains("PORT=3000\n"), "the port is not in {first}");
    assert_eq!(first, settings()?);
    Ok(())
}

/// Sets a key that opens nothing, from standard input.
fn set_key(project: &Project, name: &str) -> Result<()> {
    let mut set = project
        .aikuora(env!("CARGO_BIN_EXE_aikuora"))
        .args(["keys", "set", name])
        .stdin(Stdio::piped())
        .spawn()?;
    let mut input = set.stdin.take().context("no standard input")?;
    writeln!(input, "a real key")?;
    drop(input);
    ensure!(set.wait()?.success(), "keys set failed");
    Ok(())
}

/// Once its key is set, a connector's calls go to the host it declares, which does not exist here,
/// and no more to the stand-in, which never saw the key.
async fn a_set_key_ends_the_stand_in(project: &Project, dev: &mut Dev) -> Result<()> {
    let before = project.received().await?.len();
    set_key(project, "records")?;
    dev.line("save a third one")?;
    let asked = dev.until("Approve this call? [y/N] ", ANSWERED_WITHIN)?;
    ensure!(asked.contains("records.example itself"), "{asked}");
    dev.line("y")?;
    let failed = dev.until("turn ended", ANSWERED_WITHIN)?;
    ensure!(failed.contains("tool failed"), "{failed}");
    assert_eq!(project.received().await?.len(), before);
    Ok(())
}

/// A call that waited for the real system is still said to go there when the code no longer builds,
/// so nothing new was deployed.
fn a_start_that_cannot_deploy_says_where_a_call_goes(project: &Project) -> Result<()> {
    let entry = project.folder.join("aikuora/index.ts");
    let declared = std::fs::read_to_string(&entry)?;
    std::fs::write(&entry, "not a project")?;
    let mut dev = Dev::in_terminal(project)?;
    let asked = dev.until("Approve this call? [y/N] ", STARTED_WITHIN)?;
    ensure!(asked.contains("a fourth one"), "{asked}");
    ensure!(asked.contains("records.example itself"), "{asked}");
    dev.line("n")?;
    dev.until("turn ended", ANSWERED_WITHIN)?;
    std::fs::write(&entry, declared)?;
    dev.until("Nothing waits for your approval", ANSWERED_WITHIN)?;
    dev.type_in(CTRL_C)?;
    dev.until("Its data is kept", ANSWERED_WITHIN)?;
    Ok(())
}

/// `--reset` leaves nothing of the engine, and the developer's code as it was.
fn reset_removes_its_engine_alone(project: &Project, engine: &str) -> Result<()> {
    let reset = project
        .aikuora(env!("CARGO_BIN_EXE_aikuora"))
        .args(["dev", "--reset"])
        .status()?;
    ensure!(reset.success(), "--reset failed");
    let volumes = Command::new("docker")
        .args(["volume", "ls", "--quiet", "--filter"])
        .arg(format!("label=com.docker.compose.project={engine}"))
        .output()?;
    ensure!(volumes.stdout.is_empty(), "its data remains");
    ensure!(!project.folder.join("aikuora/.aikuora/dev").exists());
    ensure!(project.folder.join("aikuora/tools/save.ts").is_file());
    Ok(())
}

/// A coding agent that opens a terminal is no person either, and reads what happened in the file the
/// run keeps, which nobody else may read.
fn an_agents_terminal_approves_nothing(project: &Project) -> Result<()> {
    let mut dev = Dev::in_an_agents_terminal(project)?;
    let shown = dev.until("This waits for a person", STARTED_WITHIN)?;
    ensure!(
        shown.contains("A coding agent started this run: AI_AGENT"),
        "{shown}"
    );
    dev.line("y")?;
    dev.line("/approve")?;
    let shown = dev.until("This waits for a person", ANSWERED_WITHIN)?;
    ensure!(!shown.contains("Approved"), "{shown}");
    let kept = project.folder.join("aikuora/.aikuora/dev/output/dev.log");
    ensure!(kept.metadata()?.permissions().mode() & 0o077 == 0);
    let kept = std::fs::read_to_string(kept)?;
    for said in [
        "The tool save wants to write",
        "This waits for a person",
        "> /approve\n",
    ] {
        ensure!(kept.contains(said), "{said:?} is not in: {kept}");
    }
    dev.stop()
}

/// With a pipe where the terminal would be, a yes is no approval: the changes go on waiting.
fn pipes_approve_nothing(project: &Project) -> Result<()> {
    let mut dev = Dev::in_pipe(project)?;
    dev.line("y")?;
    let shown = dev.until("This waits for a person", STARTED_WITHIN)?;
    ensure!(!shown.contains("[y/N]"), "{shown}");
    dev.line("/approve")?;
    dev.until("This waits for a person", ANSWERED_WITHIN)?;
    dev.line("y")?;
    dev.line("/approve")?;
    let shown = dev.until("This waits for a person", ANSWERED_WITHIN)?;
    ensure!(!shown.contains("Approved"), "{shown}");
    Ok(())
}
