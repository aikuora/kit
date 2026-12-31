//! One run of `aikuora dev`, from its start to Ctrl-C: it deploys, asks, talks, and shows every run
//! of the project, whoever started it. What goes wrong in one of them is said and the run goes on.

mod asking;
mod deploying;
mod reading;
mod serving;
mod switching;

use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;
use std::sync::Arc;
use std::time::Duration;

use tokio::signal::ctrl_c;
#[cfg(unix)]
use tokio::signal::unix::{SignalKind, signal};
use tokio::sync::Mutex;
use tokio::task::JoinSet;

use super::adapters::compose;
use super::adapters::folder;
use super::beside::Programs;
use super::domain::{
    Calls, Declared, Desk, EngineState, Following, Id, News, Order, Origin, Routes, Talk, Watch,
    unsettled,
};
use super::front::{self, Front};
use super::starting::{Local, Reached};
use crate::talk::{Event, Kept, Talking};

/// How often the sessions are read while nothing is typed.
const TICK: Duration = Duration::from_millis(400);
const HELP: &str = "Type a message to the agent, or:\n  \
    /approve       show again what waits for your approval\n  \
    /agent [NAME]  list the agents, or talk to another\n  \
    Ctrl-C         stop the engine and keep its data\n";

/// Runs the project in `project` for the person at this terminal until Ctrl-C or the end of its input,
/// each connector in `given` pointed at the developer's own server.
pub async fn dev(project: &Path, given: BTreeMap<String, Origin>) -> anyhow::Result<()> {
    check(project).await?;
    whole(project, given, &mut Front::terminal()).await
}

/// Runs it for the program on the other side of the standard input and output, once both agree on
/// how to speak, until that program asks to stop or is gone.
pub async fn dev_for_application(
    project: &Path,
    given: BTreeMap<String, Origin>,
) -> anyhow::Result<()> {
    let mut front = Front::application();
    if !front.agreed().await {
        // Why they did not agree may not be written yet.
        front.end(&Ok(()));
        return Ok(());
    }
    let checked = tokio::select! {
        checked = check(project) => Some(checked),
        () = front.stopped() => None,
    };
    let ended = match checked {
        Some(Ok(())) => whole(project, given, &mut front).await,
        Some(Err(error)) => Err(error),
        None => {
            front.tell(&News::Engine(EngineState::Stopped));
            Ok(())
        }
    };
    if let Err(error) = &ended {
        let reason = error.to_string();
        front.tell(&News::Engine(EngineState::Failed { reason }));
    }
    front.end(&ended);
    ended
}

/// Whether there is a project in `project`, and a Docker to run it.
async fn check(project: &Path) -> anyhow::Result<()> {
    anyhow::ensure!(
        project.join("package.json").is_file(),
        "no project here: run aikuora dev in the folder that holds aikuora/, or make one with aikuora init"
    );
    Ok(compose::available().await?)
}

/// The run, from the engine's start to its end, told to `front`.
async fn whole(
    project: &Path,
    given: BTreeMap<String, Origin>,
    front: &mut Front,
) -> anyhow::Result<()> {
    let mut local = Local::open(project)?;
    front.keep(local.transcript()?);
    local.beside.given = given;
    let mut programs = Programs::default();
    let gone = front.stopped();
    let stopped = async {
        tokio::select! {
            () = stopped() => {}
            () = gone => {}
        }
    };
    let ended = tokio::select! {
        ended = run(&mut local, (&mut programs, front)) => ended,
        () = stopped => Ok(()),
    };
    front.tell(&News::Engine(EngineState::Stopping));
    programs.stop(front).await;
    local.stop().await?;
    ended?;
    front.tell(&News::Engine(EngineState::Stopped));
    Ok(())
}

async fn run(
    local: &mut Local,
    (programs, front): (&mut Programs, &mut Front),
) -> anyhow::Result<()> {
    let reached = local.start(front).await?;
    front.tell(&News::Engine(EngineState::Running));
    programs.start(local, &reached, front).await;
    Run::new(local, &reached, (programs, front)).run().await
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
    front: &'a mut Front,
    programs: &'a mut Programs,
    talking: Talking,
    desk: Desk,
    following: Following,
    declared: Option<Declared>,
    watch: Watch,
    waiting: Calls,
    /// The routes `egress` could not start with, so they are not tried again and again.
    refused: Option<Routes>,
    /// The routes `egress` goes back to while it is stopped, after a change that failed.
    back: Option<Routes>,
    /// Why `egress` could not go back, told once.
    stopped: Option<String>,
    /// The agent messages go to. The terminal's own session with it is opened by the first message
    /// and goes on at the next start.
    agent: Option<String>,
    /// The sessions left for another one with an agent that a program named, still this run's own: what
    /// waits in them is asked about too.
    left: BTreeSet<String>,
    /// The last thing that failed while reading sessions, so it is said once.
    failing: Option<String>,
    /// Why what may still be leaving could not be known, told once.
    untraced: Option<String>,
    /// The keys that are being entered, each with the request it answers, one after another.
    keys: JoinSet<(Id, anyhow::Result<String>)>,
    entering: Arc<Mutex<()>>,
}

impl<'a> Run<'a> {
    fn new(
        local: &'a mut Local,
        reached: &'a Reached,
        (programs, front): (&'a mut Programs, &'a mut Front),
    ) -> Self {
        Self {
            talking: local.talking(reached),
            local,
            reached,
            front,
            programs,
            desk: Desk::default(),
            following: Following::default(),
            declared: None,
            watch: Watch::default(),
            waiting: Calls::default(),
            refused: None,
            back: None,
            stopped: None,
            agent: None,
            left: BTreeSet::new(),
            failing: None,
            untraced: None,
            keys: JoinSet::new(),
            entering: Arc::default(),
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
                self.front.prompt(question.as_deref());
            }
            tokio::select! {
                asked = self.front.asked() => match asked {
                    Some(front::Asked::Line(line)) => {
                        let done = self.obey(&line).await;
                        self.say_failure(done);
                    }
                    Some(front::Asked::Request(id, request)) => self.serve(id, request).await,
                    None => return Ok(()),
                },
                Some(Ok(set)) = self.keys.join_next() => self.keyed(set),
                () = tokio::time::sleep(TICK) => {
                    self.programs.tell(self.front);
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

    /// Asks again about each call, or list of them, that still waits in the terminal's session since an
    /// earlier run.
    async fn resume(&mut self) -> anyhow::Result<()> {
        // The feed may be past one whose reading failed, and does not name it when a person approves.
        for session in &self.local.state.leaving {
            self.following.wake(session);
        }
        let Some(session) = self.session().map(str::to_owned) else {
            return Ok(());
        };
        let kept = self.talking.events(&session, 0).await?;
        let kept = kept.unwrap_or_default();
        // As it was left: what is read next is only what came after.
        self.following.read(&session, &kept);
        let seen = self.local.state.shown.get(&session).copied();
        for Kept { event, seq } in unsettled(kept) {
            let Event::ToolWaiting { approval_id, .. } = &event else {
                continue;
            };
            if seen < Some(seq) {
                continue;
            }
            // One that could not be read is asked about as if it waited: its answer says when it does not.
            match self.pending(approval_id).await {
                Ok(false) => continue,
                Ok(true) => {}
                Err(error) => self.say_failure(Err(error)),
            }
            self.front.tell(&News::Step {
                session: session.clone(),
                own: true,
                seq,
                event: event.clone(),
            });
            self.waiting.wait(&session, &event);
            self.ask_call(&event);
        }
        Ok(())
    }

    fn say_failure(&mut self, done: anyhow::Result<()>) {
        if let Err(error) = done {
            let reason = error.to_string();
            self.front.tell(&News::Trouble { reason });
        }
    }

    /// Does what a typed line asks for.
    async fn obey(&mut self, line: &str) -> anyhow::Result<()> {
        match self.desk.read(line) {
            Order::Decide(question, approved) => self.decide(&question, approved).await,
            Order::Say(text) => self.say(&text).await.map(|_| ()),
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
                self.front.note(HELP);
                Ok(())
            }
            Order::Unclear(answer) => {
                self.front.note(answer);
                Ok(())
            }
            // The question asked again says what is out.
            Order::Taken | Order::Nothing => Ok(()),
        }
    }

    /// Sends `text` to the agent; the session it went to.
    async fn say(&mut self, text: &str) -> anyhow::Result<String> {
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
            self.front.tell(&News::Conversation {});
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
        Ok(session)
    }

    /// Whether a real model answers for `agent`: the developer set the key of its provider's kind.
    fn real(&self, agent: &str) -> bool {
        let declared = self.declared.as_ref();
        let kind = declared.and_then(|declared| declared.kind(agent));
        kind.is_some_and(|kind| self.local.state.routes.keyed.contains(kind))
    }

    /// Talks to the agent `name` from now on, or lists them all.
    fn choose(&mut self, name: Option<&str>) {
        let text = match name.map(|name| (name, self.talk_to(name))) {
            Some((name, Ok(()))) => format!("Messages go to the agent {name}.\n"),
            Some((_, Err(error))) => format!("{error}\n"),
            None => format!("The agents: {}\n", self.agents().join(", ")),
        };
        self.front.note(&text);
    }

    /// Talks to the agent `name` from now on, in a session of its own.
    fn talk_to(&mut self, name: &str) -> anyhow::Result<()> {
        let agents = self.agents();
        anyhow::ensure!(
            agents.contains(&name),
            "No agent {name}; there are: {}",
            agents.join(", ")
        );
        self.agent = Some(name.to_owned());
        self.local.state.talk = None;
        Ok(())
    }

    /// The names of the agents the version declares.
    fn agents(&self) -> Vec<&str> {
        let declared = self.declared.iter();
        let agents = declared.flat_map(|declared| &declared.agents);
        agents.map(|agent| agent.name.as_str()).collect()
    }
}
