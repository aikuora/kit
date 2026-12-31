//! What a local run is made of and the rules it follows: its names and ports, its settings, what its
//! terminal asks and how a line answers, and which sessions it follows. No I/O.

mod added;
mod agents;
mod blame;
mod calls;
mod desk;
mod engine;
mod following;
mod images;
mod news;
mod routes;
mod rpc;
mod screen;
mod taking;
mod versions;
mod watch;

pub use added::{Added, App, Engine, Origin};
pub use agents::coding_agent;
pub use blame::{Blamed, blamed, tail};
pub use calls::{Calls, unsettled};
pub use desk::{Desk, Order, Question};
pub use engine::{
    Answers, Connector, Declared, Installation, Last, State, Talk, environment, first_port,
    project_name,
};
pub use following::Following;
pub use images::Images;
pub use news::{Asked, AskedCall, ConnectorGoes, Deploy, EngineState, News, ProgramState};
pub use routes::{Beside, Goes, Routes};
pub use rpc::{
    Answer, Answered, Done, Exchange, Heard, Id, JsonRpc, Key, Keyed, Notice, Offered, Refusal,
    Request, Response, Said, line,
};
pub use screen::plain;
pub use versions::{Stands, Versions};
pub use watch::{Files, Watch};

/// The person the local issuer signs in, the only one of a local run.
pub const DEVELOPER: &str = "developer";
/// What is entered for a connector or a model provider the developer set no key for. The stand-in
/// system, the test systems and the test model take it.
pub const TEST_KEY: &str = "test-key"; // betterleaks:allow -- opens nothing: only stand-ins receive it
/// The command's id as a governance client.
pub const GOVERNANCE_CLIENT: &str = "aikuora-cli";
/// The command's id as an app of the project, at the local issuer.
pub const TERMINAL_APP: &str = "aikuora-terminal";
