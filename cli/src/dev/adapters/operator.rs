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

impl Operator<'_> {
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
