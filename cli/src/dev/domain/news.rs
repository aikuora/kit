//! What happens in a run, piece by piece: each one is what a program that runs this command is told,
//! and the words a terminal shows for it are made from it, so neither can say what the other lacks.

use std::fmt::Write;

use schemars::JsonSchema;
use serde::Serialize;

use super::{Answers, Blamed, Declared, Goes};
use crate::deploy;
use crate::govern::Wants;
use crate::talk::{Event, shown};

/// How much of a session's id names it on screen.
const SHORT_ID: usize = 8;
/// The folder of the project's own apps, whose addresses a person opens.
const APPS: &str = "apps/";
/// Said beside a question when nobody is there to answer: a pipe or a file never approves.
const ONLY_A_PERSON: &str = "This waits for a person, who answers it from a terminal: stop this run, then run \
     aikuora dev in a terminal and answer there.\n";
/// Said in place of a question when the call would not go where it says, or that is not known.
const NOT_OFFERED: &str = "This call is not offered for approval: aikuora dev cannot tell that it would go to that \
     host. It is asked about once its connector reaches it again.\n";
/// Said before the first message a real model answers where the test model did until then.
const ANOTHER_MODEL: &str = "A real model answers now, so this starts a new conversation, without the test model's answers.\n";

/// One thing that happened.
#[derive(Debug, Clone, PartialEq, Serialize, JsonSchema)]
#[serde(tag = "method", content = "params", rename_all = "snake_case")]
pub enum News {
    /// Where the engine is between its start and its end.
    Engine(EngineState),
    /// Where a deploy of the project is; every save starts one.
    Deploy(Deploy),
    /// The agent messages go to from now on; none when the version declares none. Sent again too when
    /// what answers for one of the agents changes, which starts no new conversation.
    Agent {
        #[serde(skip_serializing_if = "Option::is_none")]
        name: Option<String>,
        /// What answers for each agent of the version, in place of what was said before.
        #[serde(default, skip_serializing_if = "Vec::is_empty")]
        answers: Vec<Answers>,
    },
    /// Something waits for a person's answer. One sent again with the same id replaces the one
    /// before.
    Question(Asked),
    /// This question no longer waits for an answer: it was answered, here or elsewhere, or replaced,
    /// or its call is held.
    Settled { question: String },
    /// This version runs, and nothing of it waits for approval.
    Clear { version: u32 },
    /// The question just sent waits for a person, who is not here.
    NeedsPerson {
        /// The mark of the coding agent that started this run, when one did.
        #[serde(skip_serializing_if = "Option::is_none")]
        agent: Option<String>,
    },
    /// This call is not offered for approval, since where it would go is not known.
    Held { approval: String },
    /// An event of one of the project's sessions, whoever started it.
    Step {
        session: String,
        /// Whether the session is this run's own; an app's otherwise.
        own: bool,
        /// Its place among the session's events. One sent again has the same.
        seq: u64,
        event: Event,
    },
    /// What became of a write that waited in an app's session, once it was answered there.
    Approval {
        session: String,
        approval: String,
        state: String,
    },
    /// A real model answers where the test model did, so the next message starts a new session.
    Conversation {},
    /// One of the project's apps or test systems.
    Program {
        /// Its folder, such as `apps/web`.
        name: String,
        #[serde(flatten)]
        state: ProgramState,
    },
    /// What an app, a test system or `docker`, while it downloads the engine, printed.
    Printed { program: String, text: String },
    /// The real key of a connector or a model provider has to be entered again.
    KeyNeeded {
        /// The connector or the model provider, as the project declares it.
        name: String,
        /// What its key is entered for: the connector, or the provider's kind.
        key: String,
    },
    /// Something else failed, and the run goes on.
    Trouble { reason: String },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum EngineState {
    /// Its images are being downloaded, only once on a machine.
    Downloading,
    Starting,
    Running,
    Stopping,
    /// It stopped, and its data is kept.
    Stopped,
    /// The run ended for this reason.
    Failed {
        reason: String,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum Deploy {
    Started,
    /// The version runs, and declares this.
    Deployed {
        version: u32,
        declares: Declared,
    },
    /// The engine refused the version; the one before goes on.
    Refused {
        version: u32,
        reason: String,
    },
    /// No version was made; the one before goes on.
    Failed {
        reason: String,
        /// What the build printed.
        output: String,
        /// The project's file that caused it, when the build names it.
        #[serde(skip_serializing_if = "Option::is_none")]
        file: Option<Blamed>,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum ProgramState {
    /// It listens at this address.
    Ready { address: String },
    /// It ended; what it printed is in this file.
    Ended { output: String },
    /// It could not be started.
    Failed { reason: String },
}

/// What waits for a person's answer, by the id an answer names.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Asked {
    /// What a version may not do until it is approved.
    Changes {
        id: String,
        version: u32,
        #[serde(flatten)]
        wants: Wants,
        /// Where the calls of each connector it adds go on this machine.
        goes: Vec<ConnectorGoes>,
    },
    /// One write, which leaves once if it is approved.
    Call {
        /// Asked again with another place to go, it has another id: an answer holds only for the place
        /// that was shown.
        id: String,
        /// The id of its approval, which the session's event also names.
        approval: String,
        connector: String,
        /// The host it goes to in an environment that is not local.
        host: String,
        /// The call as it leaves: its method, its path with its values, and its body.
        call: String,
        /// Where it goes on this machine.
        goes: Goes,
    },
    /// Several writes answered once. Each leaves once if they are approved, but those the answer takes
    /// out, and an answer that approves says which, even none.
    Calls {
        /// Asked again with another place to go, it has another id, and each of its calls the same: an
        /// answer holds only for the place that was shown.
        id: String,
        /// The id of the approval of the list, which the session's event also names.
        approval: String,
        /// Which list it is, of how many that wait together.
        number: u32,
        of: u32,
        /// How many calls it holds, and how many every list of them holds together.
        count: usize,
        total_count: u32,
        /// What the project says that the tool does.
        description: String,
        connector: String,
        /// The host they go to in an environment that is not local.
        host: String,
        /// Where they go on this machine.
        goes: Goes,
        /// Each call, in the order they leave.
        calls: Vec<AskedCall>,
    },
}

/// One write of several that are answered once.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct AskedCall {
    /// What an answer takes it out by.
    pub id: String,
    /// The call as it leaves: its method, its path with its values, and its body.
    pub call: String,
}

/// Where a connector's calls go on this machine.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct ConnectorGoes {
    pub connector: String,
    /// Absent while it is not settled: each call says it when it is asked about.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub goes: Option<Goes>,
}

impl News {
    /// The words a terminal shows for it; none for what a person there sees otherwise.
    pub fn words(&self) -> String {
        match self {
            Self::Engine(engine) => engine.words().to_owned(),
            Self::Deploy(deploy) => deploy.words(),
            Self::Question(asked) => asked.words(),
            Self::Program { name, state } => state.words(name),
            Self::Step {
                session,
                own: false,
                event,
                ..
            } => of_an_app(session, &shown(event)),
            Self::Step { event, .. } => shown(event),
            Self::Settled { .. } | Self::Printed { .. } => String::new(),
            other => other.line(),
        }
    }

    /// The words of what is said in one or two lines.
    fn line(&self) -> String {
        match self {
            Self::Agent {
                name: Some(agent), ..
            } => {
                format!("Messages go to the agent {agent}. /help says what else to type.\n")
            }
            Self::Agent { name: None, .. } => {
                "This version declares no agent to talk to.\n".to_owned()
            }
            Self::Clear { version } => {
                format!("Version {version} runs. Nothing waits for your approval.\n")
            }
            Self::NeedsPerson { agent } => needs_person(agent.as_deref()),
            Self::Held { .. } => NOT_OFFERED.to_owned(),
            Self::Approval { session, state, .. } => {
                of_an_app(session, &format!("approval: {state}\n"))
            }
            Self::Conversation {} => ANOTHER_MODEL.to_owned(),
            Self::KeyNeeded { name, key } => {
                format!("{name} needs its key again: aikuora keys set {key}\n")
            }
            Self::Trouble { reason } => format!("{reason}\n"),
            _ => String::new(),
        }
    }
}

impl EngineState {
    fn words(&self) -> &'static str {
        match self {
            Self::Downloading => "Downloading the engine, only this once...\n",
            Self::Starting => "Starting the engine...\n",
            Self::Stopping => "Stopping the engine...\n",
            Self::Stopped => "Stopped. Its data is kept: run aikuora dev to go on.\n",
            // Why it failed is the command's own last word.
            Self::Running | Self::Failed { .. } => "",
        }
    }
}

impl Deploy {
    fn words(&self) -> String {
        match self {
            Self::Started => "Deploying...\n".to_owned(),
            // What it declares is seen by what it asks and whom messages go to.
            Self::Deployed { .. } => String::new(),
            Self::Refused { version, reason } => deploy::refused(*version, reason),
            Self::Failed { reason, .. } => format!("{reason}\n"),
        }
    }
}

impl ProgramState {
    fn words(&self, name: &str) -> String {
        match self {
            Self::Ready { address } if name.starts_with(APPS) => {
                format!("{name} runs: open {address}\n")
            }
            Self::Ready { .. } => String::new(),
            Self::Ended { output } => {
                format!("{name} ended. What it printed is in {output}\n")
            }
            Self::Failed { reason } => format!("{name} did not start: {reason}\n"),
        }
    }
}

impl Asked {
    /// The words shown above the question.
    fn words(&self) -> String {
        match self {
            Self::Changes {
                version,
                wants,
                goes,
                ..
            } => {
                let goes: String = goes.iter().map(ConnectorGoes::words).collect();
                format!(
                    "Version {version} runs. Until you approve this, it may not:\n{}\n{goes}",
                    wants.words()
                )
            }
            Self::Call { goes, .. } => format!("If you approve it, it goes {}.\n", goes.words),
            Self::Calls { goes, .. } => {
                format!("If you approve them, they go {}.\n", goes.words)
            }
        }
    }
}

impl ConnectorGoes {
    fn words(&self) -> String {
        let name = &self.connector;
        self.goes.as_ref().map_or_else(
            || format!("Where calls to {name} go is not settled yet: each one says it when it is asked about.\n"),
            |goes| format!("On this machine, calls to {name} go {}.\n", goes.words),
        )
    }
}

fn needs_person(agent: Option<&str>) -> String {
    let started = agent.map_or_else(String::new, |mark| {
        format!("A coding agent started this run: {mark} is set in its environment.\n")
    });
    started + ONLY_A_PERSON
}

/// `words`, each line of them marked with the app's session they are of.
fn of_an_app(session: &str, words: &str) -> String {
    let id = session.get(..SHORT_ID).unwrap_or(session);
    words.lines().fold(String::new(), |mut text, line| {
        let _ = writeln!(text, "[app session {id}] {line}");
        text
    })
}

#[cfg(test)]
pub mod tests;
