//! Governing a project as its project admin, through the governance API: reading what waits, and
//! each act, asked for, signed in for again and performed. Its public interface is what this file
//! re-exports.

mod adapters;
mod domain;

pub use adapters::governance::Governance;
pub use domain::{Asking, Credential, Waiting, Wants};
