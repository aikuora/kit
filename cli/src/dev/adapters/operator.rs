//! What a local run does as its engine's operator: makes the project, and reads which sessions the
//! engine's feed of events names.

use std::collections::BTreeSet;

use link::Link;
use serde::Deserialize;
use serde_json::json;

use crate::platform::{self, PlatformError, Request};
use crate::session::Session;

const ANSWERED: u16 = 200;
const CREATED: u16 = 201;
/// The most events one page of the feed gives.
const PAGE: usize = 500;
/// The engine's own client id at the local issuer, which no app may have.
const ENGINE_CLIENT: &str = "aikuora";

/// More than the trace of a session with thousands of calls weighs.
const TRACE_MAX_BYTES: usize = 32 * 1024 * 1024;

pub struct Operator<'a> {
    pub platform: &'a Link,
    pub session: &'a Session,
}

#[derive(Deserialize)]
struct ProjectBody {
    id: String,
}

#[derive(Deserialize)]
struct PageBody {
    events: Vec<EventBody>,
    next: String,
}

#[derive(Deserialize)]
struct EventBody {
    data: DataBody,
}

#[derive(Deserialize)]
struct DataBody {
    #[serde(default)]
    session: Option<String>,
}

#[derive(Deserialize)]
struct TraceBody {
    turns: Vec<TurnBody>,
}

#[derive(Deserialize)]
struct TurnBody {
    steps: Vec<StepBody>,
}

#[derive(Deserialize)]
struct StepBody {
    run_state: Option<String>,
    calls: Option<Vec<CallBody>>,
}

#[derive(Deserialize)]
struct CallBody {
    state: String,
}

/// What the calls of a session are doing: its tools, and what their scripts ask for.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Leaving {
    /// One runs or is about to, even one its script no longer waits for.
    Now,
    /// None does, and one waits for a person, who may approve it at any moment.
    Waiting,
    Nothing,
}

impl TraceBody {
    fn leaving(&self) -> Leaving {
        let steps = || self.turns.iter().flat_map(|turn| &turn.steps);
        let runs = steps().filter_map(|step| step.run_state.as_deref());
        let calls = steps().flat_map(|step| step.calls.iter().flatten());
        let states: Vec<&str> = runs.chain(calls.map(|call| call.state.as_str())).collect();
        if states
            .iter()
            .any(|state| matches!(*state, "queued" | "running"))
        {
            Leaving::Now
        } else if states.contains(&"waiting") {
            Leaving::Waiting
        } else {
            Leaving::Nothing
        }
    }
}

impl Operator<'_> {
    pub async fn leaving(&self, project: &str, session: &str) -> Result<Leaving, PlatformError> {
        let request = Request {
            method: "GET",
            path: &format!("/v1/projects/{project}/sessions/{session}/trace"),
            bearer: self.session.credential.expose(),
            body: None,
            expected: ANSWERED,
        };
        let platform = self.platform.clone().with_answer_limit(TRACE_MAX_BYTES);
        let answer = platform::exchange(&platform, request).await?;
        Ok(platform::read::<TraceBody>(&answer)?.leaving())
    }

    /// Makes a project the people of `issuer` govern, and whose apps sign people in there.
    pub async fn create_project(&self, name: &str, issuer: &str) -> Result<String, PlatformError> {
        let project = json!({
            "name": name,
            "team": true,
            "oidc": [{"issuer": issuer, "client_id": ENGINE_CLIENT}],
        });
        let request = Request {
            method: "POST",
            path: "/v1/projects",
            bearer: self.session.credential.expose(),
            body: Some(platform::json(&project)?),
            expected: CREATED,
        };
        let answer = platform::exchange(self.platform, request).await?;
        Ok(platform::read::<ProjectBody>(&answer)?.id)
    }

    /// The sessions `project`'s feed names after `after`, and the place it reached.
    pub async fn named(
        &self,
        project: &str,
        after: u64,
    ) -> Result<(BTreeSet<String>, u64), PlatformError> {
        let mut sessions = BTreeSet::new();
        let mut reached = after;
        loop {
            let path = format!("/v1/projects/{project}/events?after={reached}&limit={PAGE}");
            let request = Request {
                method: "GET",
                path: &path,
                bearer: self.session.credential.expose(),
                body: None,
                expected: ANSWERED,
            };
            let answer = platform::exchange(self.platform, request).await?;
            let page: PageBody = platform::read(&answer)?;
            reached = page.next.parse().unwrap_or(reached);
            let last = page.events.len() < PAGE;
            let named = page.events.into_iter().filter_map(|each| each.data.session);
            sessions.extend(named);
            if last {
                return Ok((sessions, reached));
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    const OPERATION: &str = include_str!("../../../../contracts/engine/operation.openapi.json");

    /// A field with another name would read as absent, so as if nothing were leaving.
    #[test]
    fn a_trace_is_read_as_the_contract_writes_it() {
        let document: serde_json::Value = serde_json::from_str(OPERATION).unwrap();
        let example = &document["components"]["schemas"]["SessionTrace"]["examples"][0];
        let text = example.to_string();
        let trace = |text: &str| serde_json::from_str::<TraceBody>(text).unwrap();
        assert_eq!(trace(&text).leaving(), Leaving::Nothing);
        let step = &example["turns"][0]["steps"][0];
        assert_eq!(step["run_state"], "succeeded");
        assert_eq!(step["calls"][0]["state"], "succeeded");
        for (from, to) in [
            (r#""run_state":"succeeded""#, r#""run_state":"queued""#),
            (
                r#","state":"succeeded","tool":"list_notes""#,
                r#","state":"running","tool":"list_notes""#,
            ),
        ] {
            assert!(text.contains(from), "{text}");
            assert_eq!(
                trace(&text.replace(from, to)).leaving(),
                Leaving::Now,
                "{to}"
            );
        }
    }

    #[test]
    fn a_call_that_leaves_after_its_script_ended_is_still_seen() {
        let trace = |run_state: &str, calls: Option<[&str; 2]>| -> TraceBody {
            let calls =
                calls.map(|calls| calls.map(|state| json!({"tool": "save", "state": state})));
            let steps = [
                json!({"kind": "model", "run_state": null, "calls": null}),
                json!({"kind": "tool", "run_state": run_state, "calls": calls}),
            ];
            serde_json::from_value(json!({"turns": [{"turn": 1, "steps": steps}]})).unwrap()
        };
        for (run_state, calls, leaving) in [
            ("rejected", Some(["succeeded", "queued"]), Leaving::Now),
            ("waiting", Some(["running", "waiting"]), Leaving::Now),
            ("queued", None, Leaving::Now),
            ("waiting", Some(["succeeded", "waiting"]), Leaving::Waiting),
            ("waiting", None, Leaving::Waiting),
            ("rejected", Some(["failed", "rejected"]), Leaving::Nothing),
        ] {
            assert_eq!(trace(run_state, calls).leaving(), leaving, "{run_state}");
        }
    }
}
