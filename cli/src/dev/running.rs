//! One run of `aikuora dev`, from its start to Ctrl-C: it deploys, asks, talks, and shows every run
//! of the project, whoever started it. What goes wrong in one of them is said and the run goes on.

mod deploying;
mod reading;

use std::collections::BTreeMap;
use std::path::Path;
use std::time::Duration;

use tokio::signal::ctrl_c;
#[cfg(unix)]
use tokio::signal::unix::{SignalKind, signal};

use super::adapters::compose;
use super::adapters::folder;
use super::adapters::terminal::Terminal;
use super::beside::Programs;
use super::domain::{
    Calls, Declared, Desk, Following, Order, Origin, Question, Routes, Talk, Watch,
};
use super::starting::{Local, Reached};
use crate::talk::{Event, Kept, Talking, shown};

/// How often the sessions are read while nothing is typed.
const TICK: Duration = Duration::from_millis(400);
/// Said in place of a question when nobody is there to answer: a pipe or a file never approves.
const ONLY_A_PERSON: &str = "This waits for a person, who answers it from a terminal: stop this run, then run \
     aikuora dev in a terminal and answer there.\n";
/// Said in place of a question when the call would not go where it says, or that is not known.
const NOT_OFFERED: &str = "This call is not offered for approval: aikuora dev cannot tell that it would go to that \
     host. It is asked about once its connector reaches it again.\n";
/// Said before the first message a real model answers where the test model did until then.
const ANOTHER_MODEL: &str = "A real model answers now, so this starts a new conversation, without the test model's answers.\n";
const HELP: &str = "Type a message to the agent, or:\n  \
    /approve       show again what waits for your approval\n  \
    /agent [NAME]  list the agents, or talk to another\n  \
    Ctrl-C         stop the engine and keep its data\n";

/// Runs the project in `project` until Ctrl-C or the end of its input, each connector in `given`
/// pointed at the developer's own server.
pub async fn dev(project: &Path, given: BTreeMap<String, Origin>) -> anyhow::Result<()> {
    anyhow::ensure!(
        project.join("package.json").is_file(),
        "no project here: run aikuora dev in the folder that holds aikuora/, or make one with aikuora init"
    );
    compose::available().await?;
    let mut terminal = Terminal::open();
    let mut local = Local::open(project)?;
    terminal.keep(local.transcript()?);
    local.beside.given = given;
    let mut programs = Programs::default();
    let started = tokio::select! {
        reached = local.start(&mut terminal) => reached.map(Some),
        () = stopped() => Ok(None),
    };
    let ended = match started {
        Ok(Some(reached)) => {
            tokio::select! {
                ended = run(&mut local, &reached, (&mut programs, &mut terminal)) => ended,
                () = stopped() => Ok(()),
            }
        }
        Ok(None) => Ok(()),
        Err(error) => Err(error),
    };
    terminal.write("Stopping the engine...\n");
    programs.stop().await;
    local.stop().await?;
    ended?;
    terminal.write("Stopped. Its data is kept: run aikuora dev to go on.\n");
    Ok(())
}

async fn run(
    local: &mut Local,
    reached: &Reached,
    (programs, terminal): (&mut Programs, &mut Terminal),
) -> anyhow::Result<()> {
    programs.start(local, reached, terminal).await;
    Run::new(local, reached, (programs, terminal)).run().await
}

/// Removes the engine of the project in `project`: its containers, its data and what the runs
/// remembered, with the keys entered in it. Nothing of the project's own is touched.
pub async fn reset(project: &Path) -> anyhow::Result<()> {
    if !folder::exists(project) {
        return Ok(());
    }
    compose::available().await?;
    let local = Local::open(project)?;
    local.compose().remove().await?;
    local.forget()
}

/// Waits until this run is asked to stop, from the keyboard, by the system or by closing its terminal.
async fn stopped() {
    #[cfg(unix)]
    if let (Ok(mut terminated), Ok(mut closed)) = (
        signal(SignalKind::terminate()),
        signal(SignalKind::hangup()),
    ) {
        tokio::select! {
            _ = ctrl_c() => {}
            _ = terminated.recv() => {}
            _ = closed.recv() => {}
        }
        return;
    }
    let _ = ctrl_c().await;
}

struct Run<'a> {
    local: &'a mut Local,
    reached: &'a Reached,
    terminal: &'a mut Terminal,
    programs: &'a mut Programs,
    talking: Talking,
    desk: Desk,
    following: Following,
    declared: Option<Declared>,
    watch: Watch,
    waiting: Calls,
    /// The routes `egress` could not start with, so they are not tried again and again.
    refused: Option<Routes>,
    /// The agent messages go to. The terminal's own session with it is opened by the first message
    /// and goes on at the next start.
    agent: Option<String>,
    /// The last thing that failed while reading sessions, so it is said once.
    failing: Option<String>,
}

impl<'a> Run<'a> {
    fn new(
        local: &'a mut Local,
        reached: &'a Reached,
        (programs, terminal): (&'a mut Programs, &'a mut Terminal),
    ) -> Self {
        Self {
            talking: local.talking(reached),
            local,
            reached,
            terminal,
            programs,
            desk: Desk::default(),
            following: Following::default(),
            declared: None,
            watch: Watch::default(),
            waiting: Calls::default(),
            refused: None,
            agent: None,
            failing: None,
        }
    }

    async fn run(&mut self) -> anyhow::Result<()> {
        let deployed = self.deploy().await;
        self.say_failure(deployed);
        let resumed = self.resume().await;
        self.say_failure(resumed);
        loop {
            let answering = self
                .session()
                .is_some_and(|session| self.following.follows(session));
            let question = self.desk.prompt();
            if question.is_some() || !answering {
                self.terminal.prompt(question);
            }
            tokio::select! {
                line = self.terminal.line() => {
                    let Some(line) = line else { return Ok(()) };
                    let done = self.obey(&line).await;
                    self.say_failure(done);
                }
                () = tokio::time::sleep(TICK) => {
                    self.programs.tell(self.terminal);
                    self.follow().await;
                    let caught_up = self.catch_up().await;
                    self.say_failure(caught_up);
                }
            }
        }
    }

    /// The terminal's own session.
    fn session(&self) -> Option<&str> {
        let talk = self.local.state.talk.as_ref();
        talk.map(|talk| talk.session.as_str())
    }

    /// Asks again about a call that still waits in the terminal's session since an earlier run.
    async fn resume(&mut self) -> anyhow::Result<()> {
        let Some(session) = self.session().map(str::to_owned) else {
            return Ok(());
        };
        let mut last = None;
        let mut after = 0;
        while let Some(kept) = self.talking.events(&session, after).await? {
            let Some(end) = kept.last() else { break };
            after = end.seq;
            last = Some(end.clone());
        }
        // As it was left: what is read next is only what came after.
        self.following.read(&session, last.as_slice());
        if let Some(Kept { event, seq }) = last
            && matches!(event, Event::ToolWaiting { .. })
            && self.local.state.shown.get(&session) >= Some(&seq)
        {
            self.terminal.write(&shown(&event));
            self.waiting.wait(&session, &event);
            self.ask_call(&event);
        }
        Ok(())
    }

    /// Asks `question` when a person is there to answer it; it goes on waiting otherwise.
    fn ask(&mut self, question: Question) {
        if self.terminal.person() {
            self.desk.ask(question);
        } else {
            if let Some(mark) = self.terminal.agent() {
                self.terminal.write(&format!(
                    "A coding agent started this run: {mark} is set in its environment.\n"
                ));
            }
            self.terminal.write(ONLY_A_PERSON);
        }
    }

    fn ask_call(&mut self, event: &Event) {
        if let Event::ToolWaiting { approval_id, tree } = event
            && let Some(effect) = tree.effect()
        {
            let routes = &self.local.state.routes;
            let Some(said) = routes.said(&effect.connector, &effect.host) else {
                self.terminal.write(NOT_OFFERED);
                return;
            };
            self.terminal
                .write(&format!("If you approve it, it goes {said}.\n"));
            self.ask(Question::Call {
                approval: approval_id.clone(),
                tree: tree.clone(),
                effect,
            });
        }
    }

    /// Asks anew about each call that still waits, with where it goes now.
    fn ask_calls_again(&mut self) {
        self.desk.settle_calls();
        for event in self.waiting.all() {
            self.terminal.write(&shown(&event));
            self.ask_call(&event);
        }
    }

    fn say_failure(&mut self, done: anyhow::Result<()>) {
        if let Err(error) = done {
            self.terminal.write(&format!("{error}\n"));
        }
    }

    /// Does what a typed line asks for.
    async fn obey(&mut self, line: &str) -> anyhow::Result<()> {
        match self.desk.read(line) {
            Order::Decide(question, approved) => self.decide(&question, approved).await,
            Order::Say(text) => self.say(&text).await,
            Order::Offer => {
                self.offer().await?;
                self.ask_calls_again();
                Ok(())
            }
            Order::Agent(name) => {
                self.choose(name.as_deref());
                Ok(())
            }
            Order::Help => {
                self.terminal.write(HELP);
                Ok(())
            }
            Order::Unclear => {
                self.terminal.write("Answer y or n.\n");
                Ok(())
            }
            Order::Nothing => Ok(()),
        }
    }

    async fn decide(&mut self, question: &Question, approved: bool) -> anyhow::Result<()> {
        let said = match question {
            Question::Changes(waiting) if approved => {
                self.reached.governance().approve(waiting).await?;
                format!("Approved: version {} may do this.\n", waiting.version)
            }
            Question::Changes(_) => {
                "Not approved: a tool that needs this is refused. /approve asks again.\n".to_owned()
            }
            Question::Call {
                approval,
                tree,
                effect,
            } => {
                let answered = self.talking.answer(approval, (tree, effect), approved);
                if let Err(error) = answered.await {
                    self.ask_calls_again();
                    return Err(error.into());
                }
                if let Some(session) = self.waiting.answered(approval) {
                    self.following.go_on(&session);
                }
                if approved {
                    "Approved: it is sent.\n".to_owned()
                } else {
                    "Rejected: nothing is sent.\n".to_owned()
                }
            }
        };
        self.terminal.write(&said);
        // The call asked about next was shown before this question, not beside its own.
        if let Some(effect) = self.desk.call() {
            let call = format!("waits: {} (host {})\n", effect.call, effect.host);
            self.terminal.write(&call);
        }
        Ok(())
    }

    async fn say(&mut self, text: &str) -> anyhow::Result<()> {
        let Some(agent) = &self.agent else {
            anyhow::bail!("this version declares no agent to talk to");
        };
        let real = self.real(agent);
        let state = &mut self.local.state;
        // While its turn is open, a call of it may wait or come: only there would it be asked about.
        if let Some(talk) = &state.talk
            && talk.ends(real)
            && !self.following.follows(&talk.session)
        {
            self.terminal.write(ANOTHER_MODEL);
            state.talk = None;
        }
        let mut talk = match state.talk.take() {
            Some(talk) => talk,
            None => Talk {
                agent: agent.clone(),
                session: self.talking.open(agent).await?,
                real,
            },
        };
        talk.real &= real;
        let session = talk.session.clone();
        state.talk = Some(talk);
        self.local.remember()?;
        self.talking.say(&session, text).await?;
        self.following.wake(&session);
        Ok(())
    }

    /// Whether a real model answers for `agent`: the developer set the key of its provider's kind.
    fn real(&self, agent: &str) -> bool {
        let declared = self.declared.as_ref();
        let kind = declared.and_then(|declared| declared.kind(agent));
        kind.is_some_and(|kind| self.local.state.routes.keyed.contains(kind))
    }

    /// Talks to the agent `name` from now on, in a session of its own, or lists them all.
    fn choose(&mut self, name: Option<&str>) {
        let agents = self.declared.as_ref().map(|declared| &declared.agents);
        let names: Vec<&str> = agents
            .into_iter()
            .flatten()
            .map(|agent| agent.name.as_str())
            .collect();
        let text = match name {
            Some(name) if names.contains(&name) => {
                self.agent = Some(name.to_owned());
                self.local.state.talk = None;
                format!("Messages go to the agent {name}.\n")
            }
            Some(name) => format!("No agent {name}; there are: {}\n", names.join(", ")),
            None => format!("The agents: {}\n", names.join(", ")),
        };
        self.terminal.write(&text);
    }
}
