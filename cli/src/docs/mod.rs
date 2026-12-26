//! The guide: the pages of `aikuora` itself, which its program carries, and those of the packages a
//! project has installed, each in the version it has there. It uses no network. Its public interface
//! is what this file re-exports.

mod adapters;
mod domain;

pub use adapters::guide;
#[cfg(test)]
pub use domain::command_pages;
