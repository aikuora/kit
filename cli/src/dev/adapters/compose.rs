//! Docker Compose, which runs the engine: every command names one project's Compose project and
//! file, so nothing else on the machine is ever touched. Its output is shown only when it fails.

use std::path::Path;
use std::process::Stdio;
use std::time::Duration;

use tokio::io::{AsyncBufReadExt, AsyncRead, BufReader, Lines};
use tokio::process::Command;

/// The services that keep running; the others run once, before them.
const SERVICES: [&str; 7] = [
    "conductor",
    "vault",
    "egress",
    "sandbox",
    "issuer",
    "model",
    "standin",
];
/// The service every build and run needs, which ends when it cannot isolate the project's process.
const SANDBOX: &str = "sandbox";
/// How often to look whether it ended.
const LOOKED_AT: Duration = Duration::from_secs(1);
/// How many of its last lines say why.
const LAST_LINES: &str = "20";
/// The port each local tool listens at for whoever runs it, inside its container.
const CONTROL_PORT: &str = "8081";
/// Downloads every image the engine runs that this machine lacks.
const DOWNLOAD: [&str; 5] = ["--profile", "keys", "pull", "--policy", "missing"];
/// The last key the key maker writes.
const AUTHORITY: &str = "keys/ca.pem";
/// What `conductor-install` prints the operator's credential after.
const CREDENTIAL: &str = "operator credential: ";
/// The first Compose that reads the engine's file as it is meant: an earlier one ends a setting's
/// default at its first brace, and `egress` does not start.
const OLDEST: [u32; 3] = [2, 24, 7];
/// The first Docker Engine that asks for health at one pace while a service starts and at another
/// after, as the engine's file does. On an earlier one, Compose refuses the file or drops the second
/// pace without a word.
const OLDEST_ENGINE: [u32; 1] = [25];

#[derive(Debug, thiserror::Error)]
pub enum ComposeError {
    #[error(
        "Docker is not running, or not installed: aikuora dev runs the engine in Docker Engine 25 or later, with Compose 2.24.7 or later (https://docs.docker.com/get-started/get-docker/)"
    )]
    NoDocker,
    #[error(
        "Docker Compose here is {0}, and aikuora dev needs 2.24.7 or later: update Docker (https://docs.docker.com/compose/install/)"
    )]
    Old(String),
    #[error(
        "Docker Engine here is {0}, and aikuora dev needs 25 or later: update Docker (https://docs.docker.com/engine/install/)"
    )]
    OldEngine(String),
    #[error("docker compose {command} failed:\n{output}")]
    Failed { command: String, output: String },
    #[error(
        "Docker cannot write in this project's folder: use a folder it shares, such as one in your home folder"
    )]
    NotShared,
    #[error(
        "the engine's first start did not say its operator credential, which is shown only once: run aikuora dev --reset, then aikuora dev"
    )]
    NoCredential,
    #[error("the engine's sandbox ended, so nothing of this project can run. It said:\n{0}")]
    SandboxEnded(String),
}

/// One project's engine: its Compose project, its file and the settings the file reads.
pub struct Compose<'a> {
    pub docker: &'a Path,
    pub name: &'a str,
    pub file: &'a Path,
    pub settings: Vec<(String, String)>,
}

/// Whether Docker answers and can run the engine, asked before anything else so what is missing is
/// said plainly.
pub async fn available() -> Result<(), ComposeError> {
    let engine = version(&["info", "--format", "{{.ServerVersion}}"]).await;
    let compose = version(&["compose", "version", "--short"]).await;
    let (Some(engine), Some(compose)) = (engine, compose) else {
        return Err(ComposeError::NoDocker);
    };
    recent(engine, compose)
}

/// What `docker` prints when asked for a version this way; `None` when it fails.
async fn version(asked: &[&str]) -> Option<String> {
    let answered = Command::new("docker")
        .args(asked)
        .stdin(Stdio::null())
        .stderr(Stdio::null())
        .kill_on_drop(true)
        .output()
        .await
        .ok()
        .filter(|answered| answered.status.success())?;
    Some(String::from_utf8_lossy(&answered.stdout).trim().to_owned())
}

/// Whether both can run the engine.
fn recent(engine: String, compose: String) -> Result<(), ComposeError> {
    if old(&engine, &OLDEST_ENGINE) {
        return Err(ComposeError::OldEngine(engine));
    }
    if old(&compose, &OLDEST) {
        return Err(ComposeError::Old(compose));
    }
    Ok(())
}

/// Whether `version`, as Docker says it, is before `oldest`. One that is not written as numbers, a
/// build of its own, is not.
fn old(version: &str, oldest: &[u32]) -> bool {
    let numbers: Vec<u32> = version
        .trim_start_matches('v')
        .split(|character: char| !character.is_ascii_digit())
        .take(oldest.len())
        .map_while(|number| number.parse().ok())
        .collect();
    numbers.len() == oldest.len() && numbers.as_slice() < oldest
}

/// The address of this machine a container reaches it at and nothing else on its network does: the
/// loopback where Docker runs in a virtual machine, and Docker's own bridge where it runs here.
pub async fn this_machine() -> String {
    const LOOPBACK: &str = "127.0.0.1";
    if !cfg!(target_os = "linux") {
        return LOOPBACK.to_owned();
    }
    let gateway = "{{(index .IPAM.Config 0).Gateway}}";
    let bridge = Command::new("docker")
        .args(["network", "inspect", "bridge", "--format", gateway])
        .stdin(Stdio::null())
        .stderr(Stdio::null())
        .output()
        .await;
    let bridge = bridge.map(|found| String::from_utf8_lossy(&found.stdout).trim().to_owned());
    bridge
        .ok()
        .filter(|address| std::net::TcpListener::bind((address.as_str(), 0)).is_ok())
        .unwrap_or_else(|| LOOPBACK.to_owned())
}

impl Compose<'_> {
    /// Makes the installation's keys that `folder` does not hold yet. A Docker that runs in a
    /// virtual machine writes them there, unseen, when the folder is not one it shares.
    pub async fn make_keys(&self, folder: &Path) -> Result<(), ComposeError> {
        let made = self.run(&["run", "--rm", "--no-deps", "keys"]).await;
        if folder.join(AUTHORITY).is_file() {
            return made.map(|_| ());
        }
        made.and(Err(ComposeError::NotShared))
    }

    /// Whether every image the engine runs is on this machine.
    pub async fn downloaded(&self) -> Result<bool, ComposeError> {
        let named = self
            .run(&["--profile", "keys", "config", "--images"])
            .await?;
        let held = Command::new(self.docker)
            .args(["image", "inspect", "--format", "{{.Id}}"])
            .args(named.split_whitespace())
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status()
            .await;
        Ok(held.is_ok_and(|status| status.success()))
    }

    /// Downloads every image this machine lacks, its progress shown.
    pub async fn download(&self) -> Result<(), ComposeError> {
        let status = self.command(&DOWNLOAD).status().await;
        match status {
            Ok(status) if status.success() => Ok(()),
            _ => Err(not_downloaded()),
        }
    }

    /// Downloads as `download` does, each line of its progress given to `tell` in place of the terminal.
    pub async fn download_telling(&self, mut tell: impl FnMut(String)) -> Result<(), ComposeError> {
        let failed = |error: std::io::Error| ComposeError::Failed {
            command: "pull".to_owned(),
            output: error.to_string(),
        };
        let mut child = self
            .command(&DOWNLOAD)
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(failed)?;
        let (mut out, mut err) = (lines(child.stdout.take()), lines(child.stderr.take()));
        while let Some(line) = tokio::select! {
            Some(line) = next(&mut out) => Some(line),
            Some(line) = next(&mut err) => Some(line),
            else => None,
        } {
            tell(line + "\n");
        }
        if child.wait().await.map_err(failed)?.success() {
            return Ok(());
        }
        Err(not_downloaded())
    }

    /// Starts the engine and waits until every part of it is healthy.
    pub async fn start(&self) -> Result<(), ComposeError> {
        let mut arguments = vec!["up", "--detach", "--wait"];
        arguments.extend(SERVICES);
        let Err(error) = self.run(&arguments).await else {
            return Ok(());
        };
        // Compose says only that a container ended, and not why. Both are said, since the one that
        // ended may be of an earlier start.
        match (error, self.why_sandbox_ended().await) {
            (ComposeError::Failed { command, output }, Some(ended)) => Err(ComposeError::Failed {
                command,
                output: format!("{output}\n{ended}"),
            }),
            (error, _) => Err(error),
        }
    }

    /// Stops `egress` alone, so no call leaves until it starts again.
    pub async fn stop_egress(&self) -> Result<(), ComposeError> {
        self.run(&["stop", "egress"]).await?;
        Ok(())
    }

    /// Starts `egress` with the settings now given, leaving every other part as it is.
    pub async fn start_egress(&self) -> Result<(), ComposeError> {
        self.run(&["up", "--detach", "--wait", "--no-deps", "egress"])
            .await?;
        Ok(())
    }

    /// Stops the engine and keeps its containers, with what they printed, and its data. Parts of it that do not end when asked are given two
    /// seconds instead of ten: they keep nothing that PostgreSQL has not already written.
    pub async fn stop(&self) -> Result<(), ComposeError> {
        self.run(&["stop", "--timeout", "2"]).await?;
        Ok(())
    }

    /// Stops the engine, keeps its data, which is in its volumes, and gives back its networks: Docker
    /// has room for few, and a project that is not running needs none.
    pub async fn rest(&self) -> Result<(), ComposeError> {
        self.run(&["down", "--timeout", "2"]).await?;
        Ok(())
    }

    /// Removes every container, volume and network of this Compose project.
    pub async fn remove(&self) -> Result<(), ComposeError> {
        self.run(&["--profile", "keys", "down", "--volumes", "--remove-orphans"])
            .await?;
        Ok(())
    }

    /// The operator's credential, which the engine prints at its first start alone.
    pub async fn operator(&self) -> Result<String, ComposeError> {
        let logs = ["logs", "--no-log-prefix", "--no-color", "conductor-install"];
        let printed = self.run(&logs).await?;
        credential(&printed).ok_or(ComposeError::NoCredential)
    }

    /// Waits until `sandbox` ends, for whoever waits for something only it does; what it said.
    pub async fn sandbox_ended(&self) -> ComposeError {
        loop {
            tokio::time::sleep(LOOKED_AT).await;
            if let Some(ended) = self.why_sandbox_ended().await {
                return ended;
            }
        }
    }

    /// What `sandbox` said, if it ended; Docker not answering now says nothing of it.
    async fn why_sandbox_ended(&self) -> Option<ComposeError> {
        let ended = ["ps", "--all", "--status", "exited", "--quiet", SANDBOX];
        let id = self.run(&ended).await.ok()?;
        if id.trim().is_empty() {
            return None;
        }
        Some(ComposeError::SandboxEnded(self.last_of(SANDBOX).await))
    }

    /// The last lines `service` printed, on either output.
    async fn last_of(&self, service: &str) -> String {
        let logs = [
            "logs",
            "--no-log-prefix",
            "--no-color",
            "--tail",
            LAST_LINES,
            service,
        ];
        let Ok(output) = self.command(&logs).output().await else {
            return String::new();
        };
        let printed = [output.stdout, output.stderr].concat();
        String::from_utf8_lossy(&printed).trim().to_owned()
    }

    /// The address of `service`'s control port on this machine.
    pub async fn control(&self, service: &str) -> Result<String, ComposeError> {
        let address = self.run(&["port", service, CONTROL_PORT]).await?;
        Ok(format!("http://{}", address.trim()))
    }

    fn command(&self, arguments: &[&str]) -> Command {
        let mut command = Command::new(self.docker);
        command
            .args(["compose", "--project-name", self.name, "--file"])
            .arg(self.file)
            .args(arguments)
            .envs(self.settings.iter().map(|(name, value)| (name, value)))
            .stdin(Stdio::null())
            .kill_on_drop(true);
        command
    }

    /// Runs Compose with `arguments`; what it printed.
    async fn run(&self, arguments: &[&str]) -> Result<String, ComposeError> {
        let output = self
            .command(arguments)
            .output()
            .await
            .map_err(|_| ComposeError::NoDocker)?;
        if output.status.success() {
            return Ok(String::from_utf8_lossy(&output.stdout).into_owned());
        }
        Err(ComposeError::Failed {
            command: arguments.first().copied().unwrap_or_default().to_owned(),
            output: String::from_utf8_lossy(&output.stderr).trim().to_owned(),
        })
    }
}

fn not_downloaded() -> ComposeError {
    ComposeError::Failed {
        command: "pull".to_owned(),
        output: "its output is above".to_owned(),
    }
}

fn lines<T: AsyncRead>(output: Option<T>) -> Option<Lines<BufReader<T>>> {
    output.map(|output| BufReader::new(output).lines())
}

/// The next line of `lines`, or `None` once they ended.
async fn next<T: AsyncRead + Unpin>(lines: &mut Option<Lines<BufReader<T>>>) -> Option<String> {
    let next = lines.as_mut()?.next_line().await.ok().flatten();
    if next.is_none() {
        *lines = None;
    }
    next
}

/// The operator's credential in what `conductor-install` printed. Compose 2.26, which Debian 13 has,
/// starts each line with the code that clears it, even when told to use no color.
fn credential(printed: &str) -> Option<String> {
    printed
        .lines()
        .find_map(|line| line.split_once(CREDENTIAL))
        .map(|(_, credential)| credential.trim().to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    /// What is said of a Docker of these versions; empty when it can run the engine.
    fn said(engine: &str, compose: &str) -> String {
        let recent = recent(engine.to_owned(), compose.to_owned());
        recent.map_or_else(|error| error.to_string(), |()| String::new())
    }

    #[test]
    fn only_a_docker_that_can_run_the_engines_file_is_used() {
        for version in ["2.23.1", "v2.24.6", "2.24.6-desktop.1", "1.29.2"] {
            let said = said("29.5.2", version);
            assert!(
                said.contains(&format!("Compose here is {version},")),
                "{said}"
            );
        }
        for version in ["24.0.9", "20.10.27+dfsg1", "v23.0.0-ce"] {
            let said = said(version, "2.40.0");
            assert!(
                said.contains(&format!("Engine here is {version},")),
                "{said}"
            );
        }
        for (engine, compose) in [
            ("25.0.0", "2.24.7"),
            ("26.1.5+dfsg1", "2.26.1-4"),
            ("29.5.2", "v2.40.0"),
            ("dev", "5.0.1"),
            ("29.5.2", "dev"),
            ("", ""),
        ] {
            assert_eq!(said(engine, compose), "", "{engine} {compose}");
        }
    }

    #[test]
    fn the_credential_is_found_whatever_compose_puts_before_it() {
        for before in ["", "\u{1b}[2K"] {
            let printed = format!("{before}{CREDENTIAL}a-credential\n{before}It is shown once.\n");
            assert_eq!(credential(&printed).as_deref(), Some("a-credential"));
        }
        assert_eq!(credential("nothing of it\n"), None);
    }
}
