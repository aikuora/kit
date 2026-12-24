//! Templates: starting a project, its `aikuora/` with the apps and the test systems it comes with,
//! from one of the examples on `main` of `aikuora/kit`. Its public interface is what this file re-exports.

mod adapters;
mod application;
mod domain;
mod ports;

pub use adapters::archive::{BASE, GitHubArchive};
pub use adapters::choose::TerminalChoose;
pub use adapters::folder::LocalFolder;
pub use application::{Outcome, Pick, Ports, init};
pub use domain::{TemplateName, created, list};
