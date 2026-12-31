//! A person at a terminal where `aikuora dev` runs, for the end-to-end test of it.

use std::io::{Read, Write};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc::{Receiver, channel};
use std::time::{Duration, Instant};

use anyhow::{Context, Result, ensure};

use super::project::{AGENT_MARKS, ANSWERED_WITHIN, Project};

pub const CTRL_C: &str = "\u{3}";

/// A run of `aikuora dev`: what it showed so far, and where the next expected words are looked for.
pub struct Dev {
    child: Child,
    input: ChildStdin,
    pieces: Receiver<String>,
    shown: String,
    read: usize,
}

impl Dev {
    /// Runs it in a pseudo-terminal, which the system's own `script` makes.
    pub fn in_terminal(project: &Project) -> Result<Self> {
        Self::started(Self::terminal(project))
    }

    /// Runs it in a pseudo-terminal that a coding agent opened.
    pub fn in_an_agents_terminal(project: &Project) -> Result<Self> {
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
    pub fn in_pipe(project: &Project) -> Result<Self> {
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
    pub fn until(&mut self, words: &str, within: Duration) -> Result<String> {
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

    pub fn type_in(&mut self, text: &str) -> Result<()> {
        self.input.write_all(text.as_bytes())?;
        Ok(self.input.flush()?)
    }

    pub fn line(&mut self, text: &str) -> Result<()> {
        self.type_in(&format!("{text}\n"))
    }

    /// Waits until it ends on its own.
    pub fn ended(mut self, within: Duration) -> Result<()> {
        let started = Instant::now();
        while self.child.try_wait()?.is_none() {
            ensure!(started.elapsed() < within, "it never ended: {}", self.shown);
            std::thread::sleep(Duration::from_millis(100));
        }
        Ok(())
    }

    /// Ends it as a person does, and waits until it let go of the project, so another can start.
    pub fn stop(mut self) -> Result<()> {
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
