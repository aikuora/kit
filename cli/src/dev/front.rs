//! Who a run talks to: a person at its terminal, or the program that runs it.

use std::fs::File;

use super::adapters::application::Application;
use super::adapters::terminal::Terminal;
use super::adapters::transcript::Transcript;
use super::domain::{Answer, Done, Id, News, Refusal, Request};
use crate::talk::Event;

pub struct Front {
    who: Who,
    /// What keeps the same words, whoever they are for.
    transcript: Transcript,
}

enum Who {
    Terminal(Terminal),
    Application(Application),
}

/// What came in.
pub enum Asked {
    Line(String),
    Request(Id, Request),
}

impl Front {
    pub fn terminal() -> Self {
        Self::of(Who::Terminal(Terminal::open()))
    }

    /// The program that runs this command, over its standard input and output.
    pub fn application() -> Self {
        let command = env!("CARGO_PKG_VERSION");
        Self::of(Who::Application(Application::open(command)))
    }

    /// A program that is told in `to`.
    #[cfg(test)]
    pub fn told_in(to: impl std::io::Write + Send + 'static) -> Self {
        Self::of(Who::Application(Application::told_in("test", to)))
    }

    fn of(who: Who) -> Self {
        Self {
            who,
            transcript: Transcript::default(),
        }
    }

    /// Waits until the run may start; whether it may.
    pub async fn agreed(&mut self) -> bool {
        match &mut self.who {
            Who::Terminal(_) => true,
            Who::Application(application) => application.agreed().await,
        }
    }

    /// Waits until whoever it talks to asks to stop, by other means than a signal.
    pub fn stopped(&self) -> impl Future<Output = ()> + use<> {
        let asked = match &self.who {
            Who::Terminal(_) => None,
            Who::Application(application) => Some(application.stopped()),
        };
        async {
            match asked {
                Some(asked) => asked.await,
                None => std::future::pending().await,
            }
        }
    }

    /// Keeps in `file` the words of this run from now on.
    pub fn keep(&mut self, file: File) {
        self.transcript.start(file);
    }

    /// Whether a program is told, and not a person at a terminal.
    pub fn is_application(&self) -> bool {
        matches!(self.who, Who::Application(_))
    }

    /// Whether a person is there to answer: at a terminal, or behind a program no coding agent runs.
    pub fn person(&self) -> bool {
        match &self.who {
            Who::Terminal(terminal) => terminal.person(),
            Who::Application(application) => application.agent().is_none(),
        }
    }

    /// The mark of the coding agent that started this run, if one did.
    pub fn agent(&self) -> Option<&'static str> {
        match &self.who {
            Who::Terminal(terminal) => terminal.agent(),
            Who::Application(application) => application.agent(),
        }
    }

    /// Tells what happened.
    pub fn tell(&mut self, news: &News) {
        let words = news.words();
        match &mut self.who {
            Who::Application(application) => application.tell(news),
            // What was typed is on the screen already, and what has no words is not seen there.
            Who::Terminal(terminal) if words.is_empty() || terminal.echoes() && typed(news) => {
                return;
            }
            Who::Terminal(terminal) => terminal.write(&words),
        }
        self.transcript.write(&words);
    }

    /// Tells a program what changed that has no words of its own, so no other place shows it.
    pub fn tell_program(&mut self, news: &News) {
        if let Who::Application(application) = &mut self.who {
            application.tell(news);
        }
    }

    /// Says `words` at a terminal. They are about what is typed there, or were told already, so a
    /// program is not told them.
    pub fn note(&mut self, words: &str) {
        if let Who::Terminal(terminal) = &mut self.who {
            terminal.write(words);
        }
        self.transcript.write(words);
    }

    /// Shows `question`, or the message prompt, at a terminal.
    pub fn prompt(&mut self, question: Option<&str>) {
        if let Who::Terminal(terminal) = &mut self.who
            && terminal.prompt(question)
            && let Some(question) = question
        {
            self.transcript.write(&format!("{question}\n"));
        }
    }

    /// What is asked next, or `None` once the input ended. Giving up the wait loses nothing.
    pub async fn asked(&mut self) -> Option<Asked> {
        match &mut self.who {
            Who::Terminal(terminal) => {
                let line = terminal.line().await?;
                self.transcript.write(&format!("> {line}\n"));
                Some(Asked::Line(line))
            }
            Who::Application(application) => {
                let (id, request) = application.request().await?;
                Some(Asked::Request(id, request))
            }
        }
    }

    /// Gives a program the outcome of its request `id`.
    pub fn answer(&mut self, id: &Id, outcome: Result<Answer, Refusal>) {
        if let Who::Application(application) = &mut self.who {
            application.answer(id, outcome);
        }
    }

    /// Answers whatever a program still waits for, once the run ended as `ended` says.
    pub fn end(&mut self, ended: &anyhow::Result<()>) {
        if let Who::Application(application) = &mut self.who {
            application.end(match ended {
                Ok(()) => Ok(Answer::Done(Done {})),
                Err(error) => Err(Refusal::failed(error.to_string())),
            });
        }
    }
}

/// Whether `news` is a message this run sent itself.
fn typed(news: &News) -> bool {
    matches!(
        news,
        News::Step {
            own: true,
            event: Event::Message { .. },
            ..
        }
    )
}
