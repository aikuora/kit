//! The program that runs this command, on the other side of its standard input and output: its
//! requests, read on a thread of their own since a read of standard input cannot be given up, and
//! what it is told. Nothing else is ever written to standard output here.

use std::io::{BufRead, Read, Write};
use std::sync::Arc;
use std::time::Duration;

use serde::Serialize;
use tokio::sync::mpsc::error::TrySendError;
use tokio::sync::mpsc::{Receiver, Sender, channel};
use tokio::sync::watch;

use super::super::domain::{
    Answer, Exchange, Heard, Id, JsonRpc, News, Notice, Refusal, Request, Response, line,
};
use super::agents::coding_agent_here;
use super::outbox::Outbox;

/// The longest message a program may send, in bytes.
const MESSAGE_MAX_BYTES: usize = 1024 * 1024;
/// How many requests may wait while the run is busy.
const WAITING_REQUESTS: usize = 256;
/// How long the last messages may take to be read, once the run ended.
const LAST_READ_WITHIN: Duration = Duration::from_secs(5);
const ENDED: &str = "the run ended before this was done";

/// What a program asked to end with: `stop`, by its id, or the end of its input.
type Stop = Option<Id>;

pub struct Application {
    requests: Receiver<Received>,
    line: Line,
    /// The mark of a coding agent in the environment: whoever runs this is no person.
    agent: Option<&'static str>,
    /// The requests taken and not answered yet.
    open: Vec<Id>,
}

enum Received {
    Agreed,
    Asked(Id, Request),
}

/// What the run and the reader share: the way to the program, and whether the run was asked to stop.
#[derive(Clone)]
struct Line {
    outbox: Outbox,
    asked_to_stop: Arc<watch::Sender<Option<Stop>>>,
}

impl Line {
    /// Writes one message whole, whoever else is writing. A program that lets too much wait is taken
    /// for gone, as when its input ends: it would never learn what it was not told.
    fn send(&self, message: &impl Serialize) {
        if let Ok(line) = line(message)
            && !self.outbox.send(line)
        {
            self.stop(None);
        }
    }

    /// Asks the run to stop; whether nobody had, nor had it ended.
    fn stop(&self, stop: Stop) -> bool {
        self.asked_to_stop.send_if_modified(|asked| {
            let first = asked.is_none();
            if first {
                *asked = Some(stop);
            }
            first
        })
    }
}

impl Application {
    pub fn open(command: &'static str) -> Self {
        Self::told_in(command, std::io::stdout())
    }

    /// One that is told in `to`.
    pub fn told_in(command: &'static str, to: impl Write + Send + 'static) -> Self {
        let agent = coding_agent_here();
        let (sender, requests) = channel(WAITING_REQUESTS);
        let line = Line {
            outbox: Outbox::to(to),
            asked_to_stop: Arc::new(watch::Sender::new(None)),
        };
        let shared = line.clone();
        let exchange = Exchange::new(command, agent);
        std::thread::spawn(move || {
            Reader {
                exchange,
                sender,
                line: shared,
            }
            .read();
        });
        Self {
            requests,
            line,
            agent,
            open: Vec::new(),
        }
    }

    /// Waits until both sides agree on a version; whether they did before its input ended.
    pub async fn agreed(&mut self) -> bool {
        matches!(self.requests.recv().await, Some(Received::Agreed))
    }

    pub fn agent(&self) -> Option<&'static str> {
        self.agent
    }

    /// Waits until the program asks to stop, or is gone.
    pub fn stopped(&self) -> impl Future<Output = ()> + use<> {
        let mut stop = self.line.asked_to_stop.subscribe();
        async move {
            let _ = stop.wait_for(Option::is_some).await;
        }
    }

    /// The next request, or `None` once its input ended. Giving up the wait loses none.
    pub async fn request(&mut self) -> Option<(Id, Request)> {
        loop {
            if let Received::Asked(id, request) = self.requests.recv().await? {
                self.open.push(id.clone());
                return Some((id, request));
            }
        }
    }

    pub fn answer(&mut self, id: &Id, outcome: Result<Answer, Refusal>) {
        if let Some(at) = self.open.iter().position(|open| open == id) {
            self.open.remove(at);
        }
        self.line.send(&Response::new(Some(id.clone()), outcome));
    }

    /// Tells the program what happened.
    pub fn tell(&self, news: &News) {
        self.line.send(&Notice {
            jsonrpc: JsonRpc::Two,
            news,
        });
    }

    /// Answers what waits once the run ended: what asked it to stop, with how that went, and
    /// everything it had no time for. The reader refuses what comes later.
    pub fn end(&mut self, ended: Result<Answer, Refusal>) {
        self.requests.close();
        while let Ok(received) = self.requests.try_recv() {
            if let Received::Asked(id, _) = received {
                self.open.push(id);
            }
        }
        for id in std::mem::take(&mut self.open) {
            let refusal = Refusal::failed(ENDED);
            self.line.send(&Response::new(Some(id), Err(refusal)));
        }
        let asked = self.line.asked_to_stop.send_replace(Some(None));
        if let Some(Some(id)) = asked {
            self.line.send(&Response::new(Some(id), ended));
        }
        self.line.outbox.flush(LAST_READ_WITHIN);
    }
}

/// What reads the program's messages until its input ends.
struct Reader {
    exchange: Exchange,
    sender: Sender<Received>,
    line: Line,
}

impl Reader {
    fn read(mut self) {
        let mut input = std::io::stdin().lock();
        while let Some(message) = next(&mut input) {
            match message {
                Ok(message) => self.hear(&message),
                Err(refusal) => self.line.send(&Response::new(None, Err(refusal))),
            }
        }
        self.line.stop(None);
    }

    fn hear(&mut self, message: &[u8]) {
        match self.exchange.hear(message) {
            Heard::Agreed(id, welcome) => {
                let welcome = Ok(Answer::Welcome(welcome));
                self.line.send(&Response::new(Some(id), welcome));
                let _ = self.sender.blocking_send(Received::Agreed);
            }
            Heard::Asked(id, request) => {
                let asked = Received::Asked(id.clone(), request);
                let reason = match self.sender.try_send(asked) {
                    Ok(()) => return,
                    Err(TrySendError::Full(_)) => "too many requests wait: ask again later",
                    Err(TrySendError::Closed(_)) => ENDED,
                };
                let refusal = Refusal::failed(reason);
                self.line.send(&Response::new(Some(id), Err(refusal)));
            }
            Heard::Stop(id) => {
                if !self.line.stop(Some(id.clone())) {
                    let refusal = Refusal::failed("the run is stopping already");
                    self.line.send(&Response::new(Some(id), Err(refusal)));
                }
            }
            Heard::Refused(id, refusal) => self.line.send(&Response::new(id, Err(refusal))),
            Heard::Nothing => {}
        }
    }
}

/// The next line of `input`, a refusal for one that is too long, or `None` once it ended.
fn next(input: &mut impl BufRead) -> Option<Result<Vec<u8>, Refusal>> {
    let mut message = Vec::new();
    let most = u64::try_from(MESSAGE_MAX_BYTES).unwrap_or(u64::MAX);
    let read = input.take(most + 1).read_until(b'\n', &mut message);
    if read.ok()? == 0 {
        return None;
    }
    if message.len() <= MESSAGE_MAX_BYTES || message.ends_with(b"\n") {
        return Some(Ok(message));
    }
    input.skip_until(b'\n').ok()?;
    Some(Err(Refusal::too_long(MESSAGE_MAX_BYTES)))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_message_is_a_line_and_one_too_long_is_refused_without_losing_the_next() {
        let long = "a".repeat(MESSAGE_MAX_BYTES + 1);
        let whole = "b".repeat(MESSAGE_MAX_BYTES);
        let text = format!("one\n{long}\n{whole}\nlast");
        let mut input = text.as_bytes();
        assert_eq!(next(&mut input), Some(Ok(b"one\n".to_vec())));
        assert_eq!(
            next(&mut input),
            Some(Err(Refusal::too_long(MESSAGE_MAX_BYTES)))
        );
        assert_eq!(
            next(&mut input),
            Some(Ok(format!("{whole}\n").into_bytes()))
        );
        assert_eq!(next(&mut input), Some(Ok(b"last".to_vec())));
        assert_eq!(next(&mut input), None);
    }
}
