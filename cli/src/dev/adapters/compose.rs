//! Docker Compose, which runs the engine: every command names one project's Compose project and
//! file, so nothing else on the machine is ever touched. Its output is shown only when it fails.

use std::path::Path;
use std::process::Stdio;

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
/// The port each local tool listens at for whoever runs it, inside its container.
const CONTROL_PORT: &str = "8081";
/// The last key the key maker writes.
const AUTHORITY: &str = "keys/ca.pem";
/// What `conductor-install` prints the operator's credential after.
const CREDENTIAL: &str = "operator credential: ";

#[derive(Debug, thiserror::Error)]
pub enum ComposeError {
    #[error(
        "Docker is not running, or not installed: aikuora dev runs the engine in Docker, with Compose 2.23.1 or later (https://docs.docker.com/get-started/get-docker/)"
    )]
    NoDocker,
    #[error("docker compose {command} failed:\n{output}")]
    Failed { command: String, output: String },
    #[error(
        "Docker cannot write in this project's folder: use a folder it shares, such as one in your home folder"
    )]
    NotShared,
    #[error("the engine did not say {0}")]
    Missing(&'static str),
}

/// One project's engine: its Compose project, its file and the settings the file reads.
pub struct Compose<'a> {
    pub name: &'a str,
    pub file: &'a Path,
    pub settings: Vec<(String, String)>,
}

/// Whether Docker answers, asked before anything else so its absence is said plainly.
pub async fn available() -> Result<(), ComposeError> {
    let answered = Command::new("docker")
        .args(["info", "--format", "{{.ServerVersion}}"])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status()
        .await
        .is_ok_and(|status| status.success());
    answered.then_some(()).ok_or(ComposeError::NoDocker)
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
        let held = Command::new("docker")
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
        let status = self
            .command(&["--profile", "keys", "pull", "--policy", "missing"])
            .status()
            .await;
        match status {
            Ok(status) if status.success() => Ok(()),
            _ => Err(ComposeError::Failed {
                command: "pull".to_owned(),
                output: "its output is above".to_owned(),
            }),
        }
    }

    /// Starts the engine and waits until every part of it is healthy.
    pub async fn start(&self) -> Result<(), ComposeError> {
        let mut arguments = vec!["up", "--detach", "--wait"];
        arguments.extend(SERVICES);
        self.run(&arguments).await?;
        Ok(())
    }

    /// Runs `egress` again with the settings now given, leaving every other part as it is.
    pub async fn restart_egress(&self) -> Result<(), ComposeError> {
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
        credential(&printed).ok_or(ComposeError::Missing("its operator credential"))
    }

    /// The address of `service`'s control port on this machine.
    pub async fn control(&self, service: &str) -> Result<String, ComposeError> {
        let address = self.run(&["port", service, CONTROL_PORT]).await?;
        Ok(format!("http://{}", address.trim()))
    }

    fn command(&self, arguments: &[&str]) -> Command {
        let mut command = Command::new("docker");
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

    #[test]
    fn the_credential_is_found_whatever_compose_puts_before_it() {
        for before in ["", "\u{1b}[2K"] {
            let printed = format!("{before}{CREDENTIAL}a-credential\n{before}It is shown once.\n");
            assert_eq!(credential(&printed).as_deref(), Some("a-credential"));
        }
        assert_eq!(credential("nothing of it\n"), None);
    }
}
