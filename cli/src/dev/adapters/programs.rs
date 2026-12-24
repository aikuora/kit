//! The project's own programs beside the engine: a template's apps and test systems, each its
//! package's `dev` script, run apart from the terminal with what they print kept in a file.

use std::fs::File;
use std::net::{SocketAddr, TcpStream, ToSocketAddrs};
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::time::Duration;

use serde::Deserialize;
use tokio::process::{Child, Command};

/// Installs what the package needs, which does nothing and needs no network once it is there.
const WITH_PACKAGES: &str = "pnpm install && exec pnpm run dev";
const ALONE: &str = "exec pnpm run dev";
const CONNECT_WITHIN: Duration = Duration::from_millis(50);
/// How long a program told to stop is given before it is ended.
const STOP_WITHIN: Duration = Duration::from_secs(3);

/// A program that was started, and what is known of it.
pub struct Program {
    /// Its folder, as the project names it, such as `apps/web`.
    pub name: String,
    pub address: String,
    pub output: PathBuf,
    child: Child,
    listens: (String, u16),
    state: Running,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Running {
    Starting,
    Ready,
    Ended,
}

/// What just became true of a program.
pub enum News {
    Ready,
    Ended,
}

/// How to start a program.
pub struct Start<'a> {
    pub folder: &'a Path,
    pub name: String,
    /// Where it listens.
    pub host: String,
    pub port: u16,
    pub settings: Vec<(String, String)>,
    pub output: PathBuf,
}

#[derive(Deserialize)]
struct Package {
    #[serde(default)]
    scripts: Scripts,
    #[serde(default)]
    dependencies: serde_json::Map<String, serde_json::Value>,
    #[serde(default, rename = "devDependencies")]
    dev_dependencies: serde_json::Map<String, serde_json::Value>,
}

#[derive(Default, Deserialize)]
struct Scripts {
    dev: Option<String>,
}

fn package(folder: &Path) -> Option<Package> {
    let text = std::fs::read_to_string(folder.join("package.json")).ok()?;
    serde_json::from_str(&text).ok()
}

/// The names of the folders in `within` that hold a package with a `dev` script, in order.
pub fn found(within: &Path) -> Vec<String> {
    let entries = std::fs::read_dir(within).into_iter().flatten().flatten();
    let mut names: Vec<String> = entries
        .filter(|entry| package(&entry.path()).is_some_and(|package| package.scripts.dev.is_some()))
        .filter_map(|entry| entry.file_name().into_string().ok())
        .collect();
    names.sort();
    names
}

impl Program {
    pub fn start(start: Start<'_>) -> std::io::Result<Self> {
        let needs = package(start.folder).is_some_and(|package| {
            !package.dependencies.is_empty() || !package.dev_dependencies.is_empty()
        });
        let output = File::create(&start.output)?;
        let mut command = Command::new("sh");
        command
            .args(["-c", if needs { WITH_PACKAGES } else { ALONE }])
            .current_dir(start.folder)
            .envs(start.settings)
            .env("HOST", &start.host)
            .env("PORT", start.port.to_string())
            .stdin(Stdio::null())
            .stdout(output.try_clone()?)
            .stderr(output)
            .kill_on_drop(true);
        // In a group of its own: a Ctrl-C in the terminal does not reach it, and stopping it stops
        // whatever it started.
        #[cfg(unix)]
        command.process_group(0);
        Ok(Self {
            name: start.name,
            address: format!("http://localhost:{}", start.port),
            output: start.output,
            child: command.spawn()?,
            listens: (start.host, start.port),
            state: Running::Starting,
        })
    }

    /// What changed since the last time it was asked.
    pub fn news(&mut self) -> Option<News> {
        if self.state != Running::Ended && matches!(self.child.try_wait(), Ok(Some(_))) {
            self.state = Running::Ended;
            return Some(News::Ended);
        }
        if self.state == Running::Starting && self.listening() {
            self.state = Running::Ready;
            return Some(News::Ready);
        }
        None
    }

    fn listening(&self) -> bool {
        let addresses = (self.listens.0.as_str(), self.listens.1).to_socket_addrs();
        let answers =
            |address: SocketAddr| TcpStream::connect_timeout(&address, CONNECT_WITHIN).is_ok();
        addresses.is_ok_and(|mut found| found.any(answers))
    }

    /// Stops the program with everything it started.
    pub async fn stop(&mut self) {
        self.tell("-TERM").await;
        if tokio::time::timeout(STOP_WITHIN, self.child.wait())
            .await
            .is_err()
        {
            self.tell("-KILL").await;
            let _ = self.child.kill().await;
        }
    }

    async fn tell(&self, signal: &str) {
        let Some(group) = self.child.id() else {
            return;
        };
        let _ = Command::new("kill")
            .args([signal, "--", &format!("-{group}")])
            .stderr(Stdio::null())
            .status()
            .await;
    }
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;

    #[test]
    fn only_a_folder_with_a_dev_script_is_a_program() {
        let within = std::env::temp_dir().join(format!("aikuora-dev-found-{}", std::process::id()));
        for (name, text) in [
            ("web", r#"{"scripts": {"dev": "node main.ts"}}"#),
            ("built", r#"{"scripts": {"build": "vp build"}}"#),
            ("broken", "{"),
        ] {
            std::fs::create_dir_all(within.join(name)).unwrap();
            std::fs::write(within.join(name).join("package.json"), text).unwrap();
        }
        std::fs::create_dir_all(within.join("empty")).unwrap();
        assert_eq!(found(&within), ["web"]);
        assert_eq!(found(&within.join("nowhere")), Vec::<String>::new());
        std::fs::remove_dir_all(within).unwrap();
    }
}
