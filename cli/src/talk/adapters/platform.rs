//! The platform API for one person of an app: the app signs the person in at the issuer, trades
//! their ID token for a platform token, and opens, continues, follows and answers their sessions.

use std::sync::Mutex;

use link::{Answer, Basic, Link};
use serde::Deserialize;
use serde::de::DeserializeOwned;
use serde_json::{Value, json};

use super::super::domain::{Effect, Kept, Tree};
use crate::platform::{self, PlatformError, Request};
use crate::sign_in::{Proof, REDIRECT, SignInError, redirected, returned, uuid, with_query};

/// The events asked for at once: few, since each may hold a whole screen.
const PAGE: usize = 16;
/// More than the largest event weighs: a screen of 512 KiB, beside the same as text.
const EVENT_MAX_BYTES: usize = 2 * 1024 * 1024;

const ANSWERED: u16 = 200;
const CREATED: u16 = 201;
const ACCEPTED: u16 = 202;
const UNAUTHORIZED: u16 = 401;
const NOT_FOUND: u16 = 404;

#[derive(Debug, thiserror::Error)]
pub enum TalkError {
    #[error(transparent)]
    SignIn(#[from] SignInError),
    #[error(transparent)]
    Platform(#[from] PlatformError),
}

/// An app of the project: its client at the issuer, and what it proves itself with.
pub struct App {
    pub client_id: String,
    pub client_secret: String,
    /// Its secret at the platform.
    pub secret: String,
}

/// One person's use of a project through an app.
pub struct Talking {
    pub platform: Link,
    pub issuer: Link,
    pub project: String,
    pub app: App,
    /// The person's subject at the issuer.
    pub person: String,
    /// The platform token in use, made again once the platform refuses it.
    token: Mutex<Option<String>>,
}

impl Talking {
    /// `app`'s use of `project` for `person`, who is signed in at the first call.
    pub fn new((platform, issuer): (Link, Link), project: &str, app: App, person: &str) -> Self {
        Self {
            platform: platform.with_answer_limit(PAGE * EVENT_MAX_BYTES),
            issuer,
            project: project.to_owned(),
            app,
            person: person.to_owned(),
            token: Mutex::new(None),
        }
    }
}

#[derive(Deserialize)]
struct IdTokenBody {
    id_token: String,
}

#[derive(Deserialize)]
struct PlatformTokenBody {
    access_token: String,
}

#[derive(Deserialize)]
struct SessionBody {
    id: String,
}

#[derive(Deserialize)]
struct EventsBody {
    events: Vec<Kept>,
}

#[derive(Deserialize)]
struct ApprovalBody {
    state: String,
}

impl Talking {
    /// Opens a session with `agent`; its id.
    pub async fn open(&self, agent: &str) -> Result<String, TalkError> {
        let asked = json!({"agent": agent});
        let answer = self.post("sessions", &asked, CREATED).await?;
        Ok(platform::read::<SessionBody>(&answer)?.id)
    }

    pub async fn say(&self, session: &str, text: &str) -> Result<(), TalkError> {
        let message = json!({"id": uuid().map_err(SignInError::from)?, "text": text});
        self.post(&format!("sessions/{session}/messages"), &message, ACCEPTED)
            .await?;
        Ok(())
    }

    /// All that `session` kept after `after`; `None` for a session that is another person's.
    pub async fn events(&self, session: &str, after: u64) -> Result<Option<Vec<Kept>>, TalkError> {
        let mut kept: Vec<Kept> = Vec::new();
        loop {
            let after = kept.last().map_or(after, |last| last.seq);
            let path = format!("sessions/{session}/events?after={after}&limit={PAGE}");
            let Some(body) = self.read::<EventsBody>(&path).await? else {
                return Ok(None);
            };
            let last = body.events.len() < PAGE;
            kept.extend(body.events);
            if last {
                return Ok(Some(kept));
            }
        }
    }

    /// Where the approval `id` stands, as the platform API names it; `None` for another person's.
    pub async fn stands(&self, id: &str) -> Result<Option<String>, TalkError> {
        let body = self
            .read::<ApprovalBody>(&format!("approvals/{id}"))
            .await?;
        Ok(body.map(|body| body.state))
    }

    /// Answers the approval `id`, shown as `tree`, with the node that approves or rejects it.
    pub async fn answer(
        &self,
        id: &str,
        (tree, effect): (&Tree, &Effect),
        approved: bool,
    ) -> Result<(), TalkError> {
        let answer = json!({"tree_version": tree.version, "node": effect.node(approved)});
        self.post(&format!("approvals/{id}/answer"), &answer, ANSWERED)
            .await?;
        Ok(())
    }

    /// What is at `below`; `None` when there is nothing this person may read.
    async fn read<T: DeserializeOwned>(&self, below: &str) -> Result<Option<T>, TalkError> {
        match self.exchange("GET", below, None, ANSWERED).await {
            Ok(answer) => Ok(Some(platform::read(&answer)?)),
            Err(TalkError::Platform(PlatformError::Refused {
                status: NOT_FOUND, ..
            })) => Ok(None),
            Err(error) => Err(error),
        }
    }

    async fn post(&self, below: &str, body: &Value, expected: u16) -> Result<Answer, TalkError> {
        self.exchange("POST", below, Some(platform::json(body)?), expected)
            .await
    }

    /// One exchange with the token in use, and once more with a new one when it is refused.
    async fn exchange(
        &self,
        method: &str,
        below: &str,
        body: Option<Vec<u8>>,
        expected: u16,
    ) -> Result<Answer, TalkError> {
        let path = self.path(below);
        let held = self.held();
        let mut renewable = held.is_some();
        let mut token = match held {
            Some(token) => token,
            None => self.signed_in().await?,
        };
        loop {
            let request = Request {
                method,
                path: &path,
                bearer: &token,
                body: body.clone(),
                expected,
            };
            match platform::exchange(&self.platform, request).await {
                Err(PlatformError::Refused {
                    status: UNAUTHORIZED,
                    ..
                }) if renewable => {
                    renewable = false;
                    token = self.signed_in().await?;
                }
                answered => return Ok(answered?),
            }
        }
    }

    fn path(&self, below: &str) -> String {
        format!("/v1/projects/{}/{below}", self.project)
    }

    fn held(&self) -> Option<String> {
        self.token.lock().ok().and_then(|held| held.clone())
    }

    /// Signs the person in at the issuer as the app does, and trades their ID token for a platform
    /// token, which is kept.
    async fn signed_in(&self) -> Result<String, TalkError> {
        let id_token = self.id_token().await?;
        let basic = Basic {
            user: &self.app.client_id,
            password: &self.app.secret,
        };
        let fields = [
            (
                "grant_type",
                "urn:ietf:params:oauth:grant-type:token-exchange",
            ),
            ("subject_token", id_token.as_str()),
            (
                "subject_token_type",
                "urn:ietf:params:oauth:token-type:id_token",
            ),
        ];
        let traded = (&self.platform, self.path("token"));
        let body: PlatformTokenBody = form(&traded, &fields, basic).await?;
        if let Ok(mut held) = self.token.lock() {
            *held = Some(body.access_token.clone());
        }
        Ok(body.access_token)
    }

    async fn id_token(&self) -> Result<String, TalkError> {
        let proof = Proof::new()?;
        let asked = [
            ("client_id", self.app.client_id.as_str()),
            ("redirect_uri", REDIRECT),
            ("response_type", "code"),
            ("scope", "openid"),
            ("state", &proof.state),
            ("nonce", &proof.state),
            ("code_challenge", &proof.challenge),
            ("code_challenge_method", "S256"),
            ("login_hint", &self.person),
        ];
        let path = with_query(&self.issuer, "/authorize", &asked).map_err(SignInError::from)?;
        let back = redirected(&self.issuer, &path, None).await?;
        let code = returned(&back.location, &proof.state)?;
        let basic = Basic {
            user: &self.app.client_id,
            password: &self.app.client_secret,
        };
        let fields = [
            ("grant_type", "authorization_code"),
            ("code", code.as_str()),
            ("redirect_uri", REDIRECT),
            ("code_verifier", &proof.verifier),
        ];
        let traded = (&self.issuer, "/token".to_owned());
        Ok(form::<IdTokenBody>(&traded, &fields, basic).await?.id_token)
    }
}

/// A token endpoint's answer to `fields` from the client `basic` names.
async fn form<T: DeserializeOwned>(
    (link, path): &(&Link, String),
    fields: &[(&str, &str)],
    basic: Basic<'_>,
) -> Result<T, TalkError> {
    let answer = link
        .post_form(path, fields, Some(basic))
        .await
        .map_err(SignInError::from)?;
    if answer.status != ANSWERED {
        return Err(SignInError::Answered {
            step: path.clone(),
            status: answer.status,
        }
        .into());
    }
    Ok(platform::read(&answer)?)
}

#[cfg(test)]
mod tests;
