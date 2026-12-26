//! The developer's terminal: the lines typed in it, read on a thread of their own since a read of
//! standard input cannot be given up, and what is written to it around the prompt.

use std::fs::File;
use std::io::{BufRead, IsTerminal, Write};

use tokio::sync::mpsc::{UnboundedReceiver, unbounded_channel};

use super::super::domain::{coding_agent, plain};

/// What the terminal shows while it waits for a message.
const READY: &str = "> ";

pub struct Terminal {
    lines: UnboundedReceiver<String>,
    /// What waits at the end of the screen for a line.
    prompt: Option<String>,
    /// Whether a person types the lines and sees what is written: both are a terminal, not a pipe or
    /// a file.
    person: bool,
    /// The mark of a coding agent in the environment, whose terminal is not a person's.
    agent: Option<&'static str>,
    /// The file that keeps what is shown and typed, for a coding agent that works beside this run.
    kept: Option<File>,
    /// The question last kept, so one that is drawn again is kept once.
    asked: Option<String>,
}

impl Terminal {
    pub fn open() -> Self {
        let (sender, lines) = unbounded_channel();
        std::thread::spawn(move || {
            let lines = std::io::stdin().lock().lines();
            lines
                .map_while(Result::ok)
                .all(|line| sender.send(line).is_ok())
        });
        Self {
            lines,
            prompt: None,
            person: std::io::stdin().is_terminal() && std::io::stdout().is_terminal(),
            agent: coding_agent(|mark| {
                std::env::var_os(mark).is_some_and(|value| !value.is_empty())
            }),
            kept: None,
            asked: None,
        }
    }

    /// Keeps in `file` what is shown and typed from now on.
    pub fn keep(&mut self, file: File) {
        self.kept = Some(file);
    }

    fn keep_text(&mut self, text: &str) {
        if let Some(file) = &mut self.kept {
            let _ = file.write_all(text.as_bytes());
        }
    }

    /// Whether a person is there to answer, who sees what is asked and what they type: only their
    /// lines may approve anything.
    pub fn person(&self) -> bool {
        self.person && self.agent.is_none()
    }

    /// The mark of the coding agent whose terminal this is, if it is one's.
    pub fn agent(&self) -> Option<&'static str> {
        self.agent.filter(|_| self.person)
    }

    /// Whether what is typed is on the screen already.
    pub fn echoes(&self) -> bool {
        self.person
    }

    /// The next line, or `None` once its input ended. Giving up the wait loses no line.
    pub async fn line(&mut self) -> Option<String> {
        let line = self.lines.recv().await;
        if let Some(line) = &line {
            self.asked = None;
            self.keep_text(&format!("{READY}{}\n", plain(line)));
        }
        if self.prompt.take().is_some() && !self.person {
            self.show("\n");
        }
        line
    }

    /// Writes `text`, in place of the prompt when one waits. Whatever would move the cursor, hide or
    /// reorder what is on screen is written as its code: a model or an external system chose some of
    /// this text, and what a person approves must be what they see.
    pub fn write(&mut self, text: &str) {
        self.keep_text(&plain(text));
        self.show(text);
    }

    fn show(&mut self, text: &str) {
        let mut out = std::io::stdout().lock();
        if self.prompt.take().is_some() {
            let cleared = if self.person { "\r\x1b[K" } else { "\n" };
            let _ = out.write_all(cleared.as_bytes());
        }
        let _ = out.write_all(plain(text).as_bytes());
        let _ = out.flush();
    }

    fn keep_question(&mut self, question: &str) {
        if self.asked.as_deref() != Some(question) {
            self.keep_text(&format!("{question}\n"));
            self.asked = Some(question.to_owned());
        }
    }

    /// Drops the lines typed before a question is on screen, which cannot be its answer.
    fn forget_typed(&mut self) {
        while self.lines.try_recv().is_ok() {}
    }

    /// Shows `question`, or the message prompt, unless it already waits there.
    pub fn prompt(&mut self, question: Option<&str>) {
        let wanted = question.unwrap_or(READY);
        if self.prompt.as_deref() != Some(wanted) {
            if let Some(question) = question {
                self.forget_typed();
                self.keep_question(question);
            }
            self.show(wanted);
            self.prompt = Some(wanted.to_owned());
        }
    }
}
