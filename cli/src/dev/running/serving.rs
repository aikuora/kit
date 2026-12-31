//! What a run does for the program that runs it: each request reaches what a line typed in a terminal
//! does, and gets its result or its reason.

use super::super::adding::{Undeclared, set_key};
use super::super::domain::{
    Answer, Answered, Id, Key, Keyed, News, Offered, Question, Refusal, Request, Said,
};
use super::Run;

impl Run<'_> {
    /// Does what the request `id` asks for. A key's is answered later, by `keyed`, since the run has
    /// to go on for its calls to go to the real system.
    pub(super) async fn serve(&mut self, id: Id, request: Request) {
        let outcome = match request {
            Request::Say { text, agent } => self.say_to(&text, agent.as_deref()).await,
            Request::Answer {
                question,
                approve,
                taken_out,
            } => self.take_answer(&question, (approve, taken_out)).await,
            Request::Key { name, key } => match self.guard() {
                Ok(()) => return self.enter_key(id, name, key),
                Err(refusal) => Err(refusal),
            },
            Request::Offer {} => self.offer_all().await,
            // Both are taken as they are read, before the run sees them.
            Request::Initialize { .. } | Request::Stop {} => Err(Refusal::failed("already done")),
        };
        self.front.answer(&id, outcome);
    }

    /// Only a person answers and enters keys: whatever a coding agent runs is refused.
    fn guard(&self) -> Result<(), Refusal> {
        match self.front.agent() {
            Some(mark) => Err(Refusal::only_a_person(mark)),
            None => Ok(()),
        }
    }

    async fn say_to(&mut self, text: &str, agent: Option<&str>) -> Result<Answer, Refusal> {
        if let Some(name) = agent {
            self.turn_to(name)?;
        }
        let session = self.say(text).await?;
        Ok(Answer::Said(Said { session }))
    }

    /// Talks to the agent `name` from now on, in a new session. A name no agent has is not repeated: it
    /// may be a key in the wrong place.
    fn turn_to(&mut self, name: &str) -> Result<(), Refusal> {
        let left = self.session().map(str::to_owned);
        if self.talk_to(name).is_err() {
            let agents = self.agents().join(", ");
            let reason = format!("no agent has this name; there are: {agents}");
            return Err(Refusal::failed(reason));
        }
        self.left.extend(left);
        let name = Some(name.to_owned());
        self.front.tell(&News::Agent { name });
        Ok(())
    }

    async fn take_answer(
        &mut self,
        id: &str,
        given: (bool, Option<Vec<String>>),
    ) -> Result<Answer, Refusal> {
        self.guard()?;
        let (question, approved) = self.desk.take(id, given)?;
        if let Err(error) = self.decide(&question, approved).await {
            // A call that still waits was asked about again already.
            if matches!(question, Question::Changes(_)) {
                self.desk.ask(question);
            }
            return Err(error.into());
        }
        Ok(Answer::Answered(Answered { approved }))
    }

    async fn offer_all(&mut self) -> Result<Answer, Refusal> {
        self.offer().await?;
        self.ask_calls_again();
        let questions = self.desk.waiting();
        Ok(Answer::Offered(Offered { questions }))
    }

    /// Enters `key` as another terminal would, beside this run, which first sends the calls of `name`
    /// to where the key belongs. One key at a time, since each waits for that.
    fn enter_key(&mut self, id: Id, name: String, key: Key) {
        let project = self.local.project.clone();
        let entering = self.entering.clone();
        self.keys.spawn(async move {
            let _turn = entering.lock().await;
            let set = set_key(&project, &name, move |_| Ok(key.expose())).await;
            (id, set)
        });
    }

    /// Answers the request of a key that was entered, or that could not be.
    pub(super) fn keyed(&mut self, (id, set): (Id, anyhow::Result<String>)) {
        let outcome = set.map(|goes| Answer::Keyed(Keyed { goes }));
        self.front.answer(&id, outcome.map_err(unnamed));
    }
}

/// Why a key was not entered. A name nothing has is not repeated: it may be a key in the wrong place.
fn unnamed(error: anyhow::Error) -> Refusal {
    match error.downcast_ref::<Undeclared>() {
        Some(undeclared) => Refusal::failed(undeclared.unnamed()),
        None => error.into(),
    }
}
