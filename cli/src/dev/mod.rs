//! A project running on the developer's own machine, `aikuora dev`: the engine in Docker, a deploy,
//! the approval of what a version may do, and a conversation with its agents, all in one terminal,
//! with the apps and the real keys another terminal adds. `running`, `starting`, `beside` and `adding` wire the adapters together, as `commands` does for the other modules;
//! the rules they follow are in `domain`. Its public interface is what this file re-exports.

mod adapters;
mod adding;
mod beside;
mod domain;
mod running;
mod starting;

pub use adding::{add_app, set_key};
pub use domain::Origin;
pub use running::{dev, reset};
