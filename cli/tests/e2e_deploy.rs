//! A deploy end to end: the engine at its pinned commit in Docker, and `aikuora` signing in,
//! creating a project that trusts the engine's Dex with the platform's client secret there on
//! standard input, stored sealed in `vault`, and deploying the end-to-end project three times:
//! first, unchanged, and with its host changed, each version active with the component its build
//! kept, and reads that it has no agent session yet; then each example in `examples/*/aikuora` as a
//! project of its own, with this repository's SDK.
//! `moon run repo:e2e` runs it; it needs Docker, pnpm, the system's keychain and a few minutes.
//! `aikuora`'s configuration folder is a scratch folder, and the operator credential `aikuora
//! login` keeps in the keychain, under the stack's address, new each run, is removed when the test
//! ends, even when it fails, by `aikuora logout`: the binary that made the entry, which the
//! keychain never asks about.

mod repository;
mod stack;

use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};

use anyhow::{Context, Result, ensure};
use link::Link;
use repository::repository;
use stack::Stack;

/// The project the deploys build, whose connector's host its build reads.
const PROJECT_FOLDER: &str = "cli/tests/deployed";
const WAIT: Duration = Duration::from_secs(120);

fn is_uuid(word: &str) -> bool {
    word.len() == 36
        && word.char_indices().all(|(index, c)| {
            if [8, 13, 18, 23].contains(&index) {
                c == '-'
            } else {
                c.is_ascii_hexdigit()
            }
        })
}

/// The first UUID on a line that names the operator's credential, as `conductor install` prints it.
fn operator_credential(printed: &str) -> Option<String> {
    printed
        .lines()
        .filter(|line| line.contains("credential"))
        .flat_map(|line| line.split(|c: char| !(c.is_ascii_alphanumeric() || c == '-')))
        .find(|word| is_uuid(word))
        .map(str::to_owned)
}

/// The engine's Dex, which every project of the test trusts: its issuer, and the platform's client
/// id and secret there, which only `vault` may hold, and only sealed.
struct Provider {
    issuer: String,
    client_id: String,
    client_secret: String,
}

impl Provider {
    /// The provider as `run.sh up` prints how to sign in, one `label: value` line each.
    fn printed(printed: &str) -> Result<Self> {
        let value = |label: &str| {
            printed
                .lines()
                .find_map(|line| line.strip_prefix(&format!("{label}: ")))
                .map(str::to_owned)
                .with_context(|| format!("run.sh up printed no {label}"))
        };
        Ok(Self {
            issuer: value("issuer")?,
            client_id: value("client id")?,
            client_secret: value("client secret")?,
        })
    }
}

/// `aikuora` run in `folder`, with its configuration folder in `folder/config`: whether it
/// succeeded, and both its streams.
struct Aikuora {
    folder: PathBuf,
}

impl Aikuora {
    fn run(&self, arguments: &[&str], input: &str, host: Option<&str>) -> Result<(bool, String)> {
        let mut command = Command::new(env!("CARGO_BIN_EXE_aikuora"));
        command
            .args(arguments)
            .current_dir(&self.folder)
            .env("XDG_CONFIG_HOME", self.folder.join("config"))
            .env_remove("AIKUORA_PUBLIC_NOTES_HOST")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());
        if let Some(host) = host {
            command.env("AIKUORA_PUBLIC_NOTES_HOST", host);
        }
        let mut child = command.spawn()?;
        child
            .stdin
            .take()
            .context("no standard input")?
            .write_all(input.as_bytes())?;
        let output = child.wait_with_output()?;
        let text = format!(
            "{}{}",
            String::from_utf8_lossy(&output.stdout),
            String::from_utf8_lossy(&output.stderr)
        );
        Ok((output.status.success(), text))
    }

    fn deploy(
        &self,
        folder: &Path,
        address: &str,
        project: &str,
        host: Option<&str>,
    ) -> Result<String> {
        let folder = folder
            .to_str()
            .context("the project's folder is not UTF-8")?;
        let arguments = [
            "deploy",
            folder,
            "--platform",
            address,
            "--project",
            project,
        ];
        let (succeeded, text) = self.run(&arguments, "", host)?;
        ensure!(succeeded, "aikuora deploy failed: {text}");
        Ok(text)
    }
}

/// Removes the operator credential of a platform from the keychain when dropped.
struct SignedIn<'a> {
    aikuora: &'a Aikuora,
    address: &'a str,
}

impl Drop for SignedIn<'_> {
    fn drop(&mut self) {
        let _ = self
            .aikuora
            .run(&["logout", "--operator", self.address], "", None);
    }
}

async fn listening(address: &str) -> Result<()> {
    let platform = Link::new(address)?;
    let started = Instant::now();
    while platform
        .post_json("/", &serde_json::Value::Null)
        .await
        .is_err()
    {
        ensure!(
            started.elapsed() < WAIT,
            "the platform listener never answered"
        );
        tokio::time::sleep(Duration::from_millis(200)).await;
    }
    Ok(())
}

/// Creates a project from a folder of its own, trusting `provider`, with its client secret on
/// standard input; the project's id.
fn create_project(
    aikuora: &Aikuora,
    address: &str,
    name: &str,
    provider: &Provider,
) -> Result<String> {
    let create = [
        "projects",
        "create",
        name,
        "--oidc",
        &provider.issuer,
        "--client-id",
        &provider.client_id,
    ];
    let input = format!("{}\n", provider.client_secret);
    let (created, text) = aikuora.run(&create, &input, None)?;
    ensure!(created, "aikuora projects create: {text}");
    // The answer is left out, since it would show the secret it holds.
    ensure!(
        !text.contains(&provider.client_secret),
        "the client secret was printed"
    );
    let file = std::fs::read_to_string(aikuora.folder.join("aikuora/.aikuora/project.json"))?;
    let held: serde_json::Value = serde_json::from_str(&file)?;
    let id = held["projects"][address]
        .as_str()
        .context("project.json holds no id for the platform")?
        .to_owned();
    ensure!(text.contains(&id), "the id was not printed: {text}");
    let invitation = text
        .lines()
        .skip_while(|line| !line.contains("this invitation"))
        .nth(1)
        .map_or("", str::trim);
    ensure!(is_uuid(invitation), "no invitation: {text}");
    Ok(id)
}

/// The project's client secret is stored, sealed: `conductor` marks it stored once `vault` took
/// it, `vault` holds one sealed entry for the issuer, and the secret is in neither database.
fn client_secret_stored(stack: &Stack, project: &str, provider: &Provider) -> Result<()> {
    let Provider {
        issuer, client_id, ..
    } = provider;
    let marked = stack.sql(&format!(
        "SELECT client_id || ' ' || client_secret_stored FROM trusted_provider \
         WHERE project_id = '{project}' AND issuer = '{issuer}'"
    ))?;
    ensure!(
        marked == format!("{client_id} true"),
        "conductor's provider: {marked:?}"
    );
    let sealed = stack.sql_in(
        "vault",
        &format!(
            "SELECT count(*) FROM sealed_credential WHERE project_id = '{project}' \
             AND purpose = 'oidc-client' AND name = '{issuer}'"
        ),
    )?;
    ensure!(
        sealed == "1",
        "{sealed} sealed client secrets in vault, not 1"
    );
    for (database, rows) in [
        (
            "postgres",
            "SELECT row_to_json(p)::text FROM trusted_provider p",
        ),
        (
            "vault",
            "SELECT row_to_json(s)::text FROM sealed_credential s",
        ),
    ] {
        let held = stack.sql_in(database, rows)?;
        ensure!(
            !held.contains(&provider.client_secret),
            "{database} holds the client secret in clear"
        );
    }
    Ok(())
}

/// Approves version 1's changes as a project admin would through the governance API, by writing,
/// as the superuser, the Grant that approval writes: approving takes a project admin's sign-in at
/// Dex in a browser, which this test does not drive.
fn first_version_approved(stack: &Stack, project: &str) -> Result<()> {
    stack.sql(&format!(
        "INSERT INTO tool_grant (project_id, tool, connector, endpoint, method, path, effect, \
         version_id, manifest_hash, host, credential, facts, approved_at) \
         SELECT project_id, 'add_note', 'notes', 'create', 'POST', '/notes', 'write', id, \
         manifest_hash, 'api.notes.example', 'bearer', '{{\"text\": \"body\"}}', now() \
         FROM version WHERE project_id = '{project}' AND number = 1"
    ))?;
    Ok(())
}

fn three_deploys(aikuora: &Aikuora, stack: &Stack, address: &str, project: &str) -> Result<()> {
    let folder = repository().join(PROJECT_FOLDER);
    let first = aikuora.deploy(&folder, address, project, None)?;
    ensure!(
        first.contains("Version 1 runs. 3 changes wait for a project admin:")
            && first.contains("connector notes → api.notes.example (credential: bearer)")
            && first.contains("This project has 1 project admin"),
        "the first deploy: {first}"
    );
    first_version_approved(stack, project)?;
    let unchanged = aikuora.deploy(&folder, address, project, None)?;
    ensure!(
        unchanged.contains("Version 2 runs. No change waits for a project admin."),
        "the unchanged deploy: {unchanged}"
    );
    let moved = aikuora.deploy(&folder, address, project, Some("api2.notes.example"))?;
    ensure!(
        moved.contains("Version 3 runs. 1 change waits for a project admin:")
            && moved.contains("connector notes → api2.notes.example (credential: bearer)"),
        "the deploy that changes the host: {moved}"
    );
    Ok(())
}

/// The examples, each the `aikuora/` folder of `examples/<name>`, with their names.
fn examples() -> Result<Vec<(String, PathBuf)>> {
    let mut found = Vec::new();
    for entry in std::fs::read_dir(repository().join("examples"))? {
        let entry = entry?;
        let project = entry.path().join("aikuora");
        if project.join("package.json").is_file() {
            let name = entry.file_name().to_string_lossy().into_owned();
            found.push((name, project));
        }
    }
    found.sort();
    ensure!(!found.is_empty(), "no example in examples/*/aikuora");
    Ok(found)
}

/// Each example deploys as a project of its own, and its first version runs.
fn every_example_deploys(aikuora: &Aikuora, address: &str, provider: &Provider) -> Result<()> {
    for (name, folder) in examples()? {
        let project = create_project(aikuora, address, &name, provider)?;
        let first = aikuora.deploy(&folder, address, &project, None)?;
        ensure!(
            first.contains("Version 1 runs.") && first.contains("wait for a project admin:"),
            "the example {name}: {first}"
        );
    }
    Ok(())
}

/// A project no app has talked to has no session, and a session it does not have has no trace.
fn no_session_yet(aikuora: &Aikuora, address: &str, project: &str) -> Result<()> {
    let chosen = ["--platform", address, "--project", project];
    let (listed, text) = aikuora.run(&[&["sessions"][..], &chosen].concat(), "", None)?;
    ensure!(
        listed && text == format!("Project {project} has no session yet.\n"),
        "aikuora sessions: {text}"
    );
    let unknown = "2c9d4e1f-7a3b-4c5d-8e6f-1a2b3c4d5e6f";
    let (traced, text) = aikuora.run(&[&["trace", unknown][..], &chosen].concat(), "", None)?;
    ensure!(
        !traced && text.contains("the platform refused (404)"),
        "aikuora trace: {text}"
    );
    Ok(())
}

#[tokio::test]
async fn projects_are_created_and_deployed() -> Result<()> {
    let (stack, printed) = Stack::up()?;
    let credential = operator_credential(&printed).context("no operator credential printed")?;
    let provider = Provider::printed(&printed)?;
    let address = format!("http://127.0.0.1:{}", stack.port("platform")?);
    listening(&address).await?;
    let folder = repository().join("target/e2e/deploy");
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(Path::new(&folder))?;
    let aikuora = Aikuora { folder };
    let _signed_in = SignedIn {
        aikuora: &aikuora,
        address: &address,
    };
    let input = format!("{credential}\n");
    let (signed_in, text) = aikuora.run(&["login", "--operator", &address], &input, None)?;
    ensure!(
        signed_in && text.contains(&address),
        "aikuora login: {text}"
    );
    let project = create_project(&aikuora, &address, "notes", &provider)?;
    client_secret_stored(&stack, &project, &provider)?;
    three_deploys(&aikuora, &stack, &address, &project)?;
    let active = stack.sql(&format!(
        "SELECT count(*) FROM version JOIN version_artifact artifact \
         ON (artifact.project_id, artifact.version_id) = (version.project_id, version.id) \
         WHERE version.project_id = '{project}' AND state = 'active'"
    ))?;
    ensure!(
        active == "3",
        "{active} versions are active with the component their build kept, not 3"
    );
    no_session_yet(&aikuora, &address, &project)?;
    every_example_deploys(&aikuora, &address, &provider)?;
    let (forgot, text) = aikuora.run(&["logout", "--operator", &address], "", None)?;
    ensure!(
        forgot && text.contains("Forgot the operator credential"),
        "aikuora logout: {text}"
    );
    Ok(())
}
