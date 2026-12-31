//! Talking to a project's agents through the platform API, as an app of the project does for the
//! person it signed in, and what each run shows. Its public interface is what this file re-exports.

mod adapters;
mod domain;

pub use adapters::platform::{App, Talking};
#[cfg(test)]
pub use domain::listed;
pub use domain::{Effect, Event, Kept, List, Reply, Tree, shown};
