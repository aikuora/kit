//! A builder's project for the end-to-end tests of `aikuora dev`: a copy of a template in a folder of
//! its own, and the engine it runs on.

use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::Duration;

use anyhow::{Context, Result};
use link::Link;
use serde_json::Value;

use crate::repository::repository;

/// The images `engine.sh images` builds from the engine's checkout.
pub const IMAGES: &str = "aikuora-kit-e2e/{name}:local";
/// Names the folder to keep the projects in, for the run with no network: a project is one
/// `aikuora dev` already ran in, so its packages are installed.
const KEPT: &str = "AIKUORA_E2E_PROJECTS";
/// The first start prepares the engine's database and keys, and installs the project's packages.
pub const STARTED_WITHIN: Duration = Duration::from_secs(300);
pub const ANSWERED_WITHIN: Duration = Duration::from_secs(60);
/// Some of the variables that coding agents set for what they run (`cli/src/dev/domain/agents.rs`).
pub const AGENT_MARKS: [&str; 5] = [
    "AI_AGENT",
    "CLAUDECODE",
    "CODEX_THREAD_ID",
    "CURSOR_AGENT",
    "OPENCODE",
];

/// A copy of a template in a folder of its own, its engine removed with it when dropped.
pub struct Project {
    pub folder: PathBuf,
    /// Whether the folder stays for the next run of this test, with the packages it installed.
    kept: bool,
    pub images: &'static str,
}

impl Project {
    /// In the home folder, as a developer's is: outside this repository, whose pnpm workspace would
    /// take the project in, and where a Docker that runs in a virtual machine shares it.
    pub fn of(template: &str) -> Result<Self> {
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
    pub fn aikuora(&self, program: &str) -> Command {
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
    pub fn engine(&self) -> Result<String> {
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
    pub async fn received(&self) -> Result<Vec<Value>> {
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
