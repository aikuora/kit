//! Whom the messages of a run go to, and what answers for each of the project's agents.

use super::super::domain::{Answers, News};
use super::Run;

impl Run<'_> {
    /// Tells whom messages go to, and what answers for each agent.
    pub(super) fn tell_agent(&mut self) {
        let news = self.agent_news();
        self.front.tell(&news);
    }

    /// Tells a program again when something else answers for one of the agents. A person at a terminal
    /// is told at their next message.
    pub(super) fn tell_answers(&mut self) {
        if self.answers != self.answers_now() {
            let news = self.agent_news();
            self.front.tell_program(&news);
        }
    }

    fn agent_news(&mut self) -> News {
        self.answers = self.answers_now();
        News::Agent {
            name: self.agent.clone(),
            answers: self.answers.clone(),
        }
    }

    fn answers_now(&self) -> Vec<Answers> {
        // While `egress` is stopped after a change that failed, nothing answers.
        let known = self.back.is_none() && self.versions.sure() && !self.arriving;
        let routes = known.then_some(&self.local.state.routes);
        let declared = self.declared.as_ref();
        declared.map_or_else(Vec::new, |declared| declared.answers(routes))
    }

    /// Whether a real model answers for `agent`: the calls of its provider's kind go to the official address.
    /// While it is not known which version runs, none is said to.
    pub(super) fn real(&self, agent: &str) -> bool {
        let declared = self.declared.as_ref();
        let kind = declared.and_then(|declared| declared.kind(agent));
        kind.is_some_and(|kind| self.versions.sure() && self.local.state.routes.real(kind))
    }

    /// Talks to the agent `name` from now on, or lists them all.
    pub(super) fn choose(&mut self, name: Option<&str>) {
        let text = match name.map(|name| (name, self.talk_to(name))) {
            Some((name, Ok(()))) => format!("Messages go to the agent {name}.\n"),
            Some((_, Err(error))) => format!("{error}\n"),
            None => format!("The agents: {}\n", self.agents().join(", ")),
        };
        self.front.note(&text);
    }

    /// Talks to the agent `name` from now on, in a session of its own.
    pub(super) fn talk_to(&mut self, name: &str) -> anyhow::Result<()> {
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
    pub(super) fn agents(&self) -> Vec<&str> {
        let declared = self.declared.iter();
        let agents = declared.flat_map(|declared| &declared.agents);
        agents.map(|agent| agent.name.as_str()).collect()
    }
}
