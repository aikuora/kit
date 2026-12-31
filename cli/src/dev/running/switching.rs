//! How a run changes where calls go without sending one a person approved for one system to another:
//! `egress` is stopped, what may be leaving is looked at while nothing can leave, and only then does
//! it start with the new addresses.

use std::collections::BTreeSet;

use super::super::adapters::operator::Operator;
use super::super::domain::{News, Routes, State};
use super::Run;

/// The only way out of the engine, and what may be leaving through it.
pub(super) trait Egress {
    async fn stop(&mut self) -> anyhow::Result<()>;
    /// Whether a call may still be leaving.
    async fn calling(&mut self) -> bool;
    async fn start(&mut self, routes: Routes) -> anyhow::Result<()>;
}

/// Sends calls to `after`, and no more to `before`; whether it did. An app may have approved a call since
/// it was last looked: that call waits in the engine while `egress` is stopped, and then goes where it
/// would have gone.
pub(super) async fn switch(
    egress: &mut impl Egress,
    before: Routes,
    after: Routes,
) -> anyhow::Result<bool> {
    egress.stop().await?;
    let calling = egress.calling().await;
    egress.start(if calling { before } else { after }).await?;
    Ok(!calling)
}

impl Egress for Run<'_> {
    async fn stop(&mut self) -> anyhow::Result<()> {
        Ok(self.local.compose().stop_egress().await?)
    }

    /// A call a person approved outlives the turn that asked for it when a no to another list ended its
    /// script. While that cannot be known, it is taken to be leaving, and why is told once.
    async fn calling(&mut self) -> bool {
        let operator = self.reached.operator();
        let project = &self.reached.project;
        let open = self.following.open();
        let read = read_leaving(&operator, project, &mut self.local.state, open).await;
        let untraced = read.as_ref().err().map(ToString::to_string);
        if let Some(news) = untold(self.untraced.as_ref(), untraced.as_ref()) {
            self.front.tell(&news);
        }
        self.untraced = untraced;
        read.unwrap_or(true)
    }

    async fn start(&mut self, routes: Routes) -> anyhow::Result<()> {
        self.local.state.routes = routes;
        Ok(self.local.compose().start_egress().await?)
    }
}

/// Leaves in `leaving` only the sessions with a call that runs or is about to; whether there is any. It
/// looks too at the `open` ones, those that waited in an app, and those the feed named since it was last
/// read, as during a build: a person may have approved there.
async fn read_leaving(
    operator: &Operator<'_>,
    project: &str,
    state: &mut State,
    open: Vec<String>,
) -> anyhow::Result<bool> {
    let (named, _): (BTreeSet<String>, u64) = operator.named(project, state.feed).await?;
    state.leaving.extend(named);
    state.leaving.extend(state.waits.keys().cloned());
    state.leaving.extend(open);
    for session in state.leaving.clone() {
        if !operator.calling(project, &session).await? {
            state.leaving.remove(&session);
        }
    }
    Ok(!state.leaving.is_empty())
}

/// What to tell when what may be leaving cannot be known for the reason `now`, unless it was the reason
/// `last` time too.
fn untold(last: Option<&String>, now: Option<&String>) -> Option<News> {
    let reason = now.filter(|_| last != now)?;
    Some(News::Trouble {
        reason: format!(
            "aikuora dev cannot tell whether an approved call is still leaving: {reason}. Until it can, \
             calls keep going where they go now, and a new key or address does not take effect. It tries \
             again by itself. If this goes on, aikuora dev --reset deletes this engine, with its sessions \
             and keys, and the next aikuora dev starts a new one"
        ),
    })
}

#[cfg(test)]
mod tests;
