//! `aikuora dev --stdio` before its engine is up, with a `docker` that never answers: a program that
//! stops it, that is gone or that never reads is obeyed at once, and is told why it cannot start.
#![cfg(unix)]

use std::io::{Read, Write};
use std::os::unix::fs::PermissionsExt;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::time::{Duration, Instant};

use anyhow::{Context, Result};
use serde_json::Value;

const START: &str = r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"versions":[1]}}"#;
const STOP: &str = r#"{"jsonrpc":"2.0","id":2,"method":"stop"}"#;
const ENDED_WITHIN: Duration = Duration::from_secs(20);

/// A project's folder, removed when dropped.
struct Folder(PathBuf);

impl Folder {
    fn of(test: &str) -> Result<Self> {
        let name = format!("aikuora-program-{}-{test}", std::process::id());
        let folder = std::env::temp_dir().join(name);
        let project = folder.join("aikuora");
        std::fs::create_dir_all(&project)?;
        std::fs::write(project.join("package.json"), "{}")?;
        let docker = folder.join("docker");
        std::fs::write(&docker, "#!/bin/sh\nexec /bin/sleep 60\n")?;
        std::fs::set_permissions(&docker, PermissionsExt::from_mode(0o755))?;
        Ok(Self(folder))
    }
}

impl Drop for Folder {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

fn run(folder: &Path) -> Result<Child> {
    let child = Command::new(env!("CARGO_BIN_EXE_aikuora"))
        .args(["dev", "--stdio"])
        .current_dir(folder)
        .env("PATH", folder)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()?;
    Ok(child)
}

/// Whether it ended well by itself, in time.
fn ended(child: &mut Child) -> Result<bool> {
    let started = Instant::now();
    while started.elapsed() < ENDED_WITHIN {
        if let Some(status) = child.try_wait()? {
            return Ok(status.success());
        }
        std::thread::sleep(Duration::from_millis(50));
    }
    child.kill()?;
    Ok(false)
}

#[test]
fn a_run_stops_while_docker_does_not_answer() -> Result<()> {
    let folder = Folder::of("stop")?;
    let mut child = run(&folder.0)?;
    let mut input = child.stdin.take().context("no pipe")?;
    writeln!(input, "{START}\n{STOP}")?;
    assert!(ended(&mut child)?);
    let mut said = String::new();
    child
        .stdout
        .take()
        .context("no pipe")?
        .read_to_string(&mut said)?;
    let said: Vec<Value> = said
        .lines()
        .map(serde_json::from_str)
        .collect::<Result<_, _>>()?;
    assert_eq!(said[0]["id"], 1);
    assert_eq!(said[1]["params"]["state"], "stopped");
    assert_eq!(said[2]["id"], 2);
    assert!(said[2].get("result").is_some(), "{said:?}");
    assert_eq!(said.len(), 3);
    Ok(())
}

#[test]
fn a_program_that_speaks_no_version_and_is_gone_is_told_first() -> Result<()> {
    let folder = Folder::of("version")?;
    // It would be lost only when the run ends before its last message is written.
    for _ in 0..20 {
        let mut child = run(&folder.0)?;
        let mut input = child.stdin.take().context("no pipe")?;
        writeln!(input, "{}", START.replace("[1]", "[2]"))?;
        drop(input);
        let said = child.wait_with_output()?.stdout;
        let said: Value = serde_json::from_slice(&said)?;
        assert_eq!(said["error"]["code"], -32001);
    }
    Ok(())
}

#[test]
fn a_program_that_never_reads_still_stops_its_run() -> Result<()> {
    for stop in [Some(STOP), None] {
        let folder = Folder::of("unread")?;
        let mut child = run(&folder.0)?;
        let mut input = child.stdin.take().context("no pipe")?;
        writeln!(input, "{START}")?;
        // Each is refused, with more than any pipe holds in all.
        for _ in 0..5_000 {
            writeln!(input, "nothing")?;
        }
        if let Some(stop) = stop {
            writeln!(input, "{stop}")?;
        } else {
            drop(input);
        }
        assert!(ended(&mut child)?);
    }
    Ok(())
}
