//! The governance API as a registered governance client on this machine reaches it: a sign-in at the
//! team issuer for each batch of reads, and another for each act, as the API asks.

use link::{Answer, Link};
use protocol::{ProviderKind, sealed_info};
use serde::Deserialize;
use serde_json::json;

use super::super::domain::{Act, Credential, Grant, Waiting};
use crate::platform::{self, PlatformError, Request};
use crate::projects::{PortError, Sealing, seal};
use crate::sign_in::{Proof, REDIRECT, SignInError, redirected, returned, with_query};

const ANSWERED: u16 = 200;
const CREATED: u16 = 201;

#[derive(Debug, thiserror::Error)]
pub enum GovernError {
    #[error(transparent)]
    SignIn(#[from] SignInError),
    #[error(transparent)]
    Platform(#[from] PlatformError),
    #[error(transparent)]
    Sealing(#[from] PortError),
    #[error("the platform performed the act but answered no {0}")]
    Missing(&'static str),
}

/// A project's governance, for one person at the team issuer.
pub struct Governance<'a> {
    pub platform: &'a Link,
    /// The team issuer, which asks this person for no password.
    pub issuer: &'a Link,
    pub project: &'a str,
    /// The governance client's id, as the installer registered it.
    pub client: &'a str,
    /// The person's subject at the issuer.
    pub person: &'a str,
}

#[derive(Deserialize)]
struct TokenBody {
    access_token: String,
}

/// The governance API's `Act`; the ticket and the key come only with an entry.
#[derive(Deserialize)]
struct ActBody {
    id: String,
    ticket: Option<String>,
    key: Option<String>,
    public_key: Option<String>,
}

#[derive(Deserialize)]
struct PerformedBody {
    #[serde(default)]
    secret: Option<String>,
}

#[derive(Deserialize)]
struct ConnectorsBody {
    connectors: Vec<ConnectorBody>,
}

#[derive(Deserialize)]
struct ConnectorBody {
    connector: String,
    state: String,
}

#[derive(Deserialize)]
struct GrantsBody {
    grants: Vec<Grant>,
}

#[derive(Deserialize)]
struct ModelProvidersBody {
    model_providers: Vec<ModelProviderBody>,
}

#[derive(Deserialize)]
struct ModelProviderBody {
    name: String,
    kind: String,
    key: String,
}

impl Governance<'_> {
    /// The changes of the newest version that wait for a project admin, and every Grant not revoked,
    /// oldest first.
    pub async fn waiting(&self) -> Result<(Waiting, Vec<Grant>), GovernError> {
        let token = self.token().await?;
        let waiting = self.get(&token, "changes").await?;
        let granted: GrantsBody = self.get(&token, "grants").await?;
        Ok((waiting, granted.grants))
    }

    /// Each connector and model provider the newest version declares that has no live credential.
    pub async fn missing(&self) -> Result<Vec<Credential>, GovernError> {
        let declared = self.declared().await?;
        let missing = declared.into_iter().filter(|(_, live)| !live);
        Ok(missing.map(|(credential, _)| credential).collect())
    }

    /// Each connector and model provider the newest version declares.
    pub async fn credentials(&self) -> Result<Vec<Credential>, GovernError> {
        let declared = self.declared().await?;
        Ok(declared.into_iter().map(|(each, _)| each).collect())
    }

    /// Each connector and model provider the newest version declares, with whether its credential is
    /// live.
    async fn declared(&self) -> Result<Vec<(Credential, bool)>, GovernError> {
        let token = self.token().await?;
        let connectors: ConnectorsBody = self.get(&token, "connectors").await?;
        let providers: ModelProvidersBody = self.get(&token, "model-providers").await?;
        let connectors = connectors.connectors.into_iter().map(|each| {
            let live = each.state == "live";
            let name = each.connector;
            (Credential::Connector { name }, live)
        });
        let providers = providers.model_providers.into_iter().filter_map(|each| {
            let kind = ProviderKind::parse(&each.kind)?;
            let live = each.key == "entered";
            let name = each.name;
            Some((Credential::Model { name, kind }, live))
        });
        Ok(connectors.chain(providers).collect())
    }

    /// Approves the changes `waiting` shows, and no others: its hash names them.
    pub async fn approve(&self, waiting: &Waiting) -> Result<(), GovernError> {
        self.perform(&Act::Approve(waiting), None).await?;
        Ok(())
    }

    /// Enters `secret` for `credential`, sealed so only the platform's credential store opens it.
    pub async fn enter(&self, credential: &Credential, secret: &str) -> Result<(), GovernError> {
        self.perform(&Act::Enter(credential), Some((credential, secret)))
            .await?;
        Ok(())
    }

    /// Lets the app `client_id` of `issuer` talk to the project; its secret, shown only now.
    pub async fn add_app(&self, issuer: &str, client_id: &str) -> Result<String, GovernError> {
        let performed = self
            .perform(&Act::AddApp { issuer, client_id }, None)
            .await?;
        performed.secret.ok_or(GovernError::Missing("app secret"))
    }

    fn path(&self, below: &str) -> String {
        format!("/v1/projects/{}/{below}", self.project)
    }

    async fn get<T: serde::de::DeserializeOwned>(
        &self,
        token: &str,
        below: &str,
    ) -> Result<T, GovernError> {
        let path = self.path(below);
        let request = Request {
            method: "GET",
            path: &path,
            bearer: token,
            body: None,
            expected: ANSWERED,
        };
        let answer = platform::exchange(self.platform, request).await?;
        Ok(platform::read(&answer)?)
    }

    async fn post(
        &self,
        (token, below): (&str, &str),
        body: &serde_json::Value,
        expected: u16,
    ) -> Result<Answer, GovernError> {
        let path = self.path(below);
        let request = Request {
            method: "POST",
            path: &path,
            bearer: token,
            body: Some(platform::json(body)?),
            expected,
        };
        Ok(platform::exchange(self.platform, request).await?)
    }

    /// Signs the person in through `authorize`, for `act` when the sign-in is an act's; the
    /// one-time code it brings back.
    async fn code(&self, act: Option<&str>, proof: &Proof) -> Result<String, SignInError> {
        let mut asked = vec![
            ("client_id", self.client),
            ("redirect_uri", REDIRECT),
            ("state", &proof.state),
            ("code_challenge", &proof.challenge),
            ("code_challenge_method", "S256"),
            ("login_hint", self.person),
        ];
        asked.extend(act.map(|act| ("act", act)));
        let path = with_query(self.platform, &self.path("authorize"), &asked)?;
        let started = redirected(self.platform, &path, None).await?;
        if started.location.starts_with(REDIRECT) {
            return returned(&started.location, &proof.state);
        }
        let at_issuer = self.issuer.path_of(&started.location)?;
        let signed_in = redirected(self.issuer, &at_issuer, None).await?;
        let callback = self.platform.path_of(&signed_in.location)?;
        let completed = redirected(self.platform, &callback, started.cookie.as_deref()).await?;
        returned(&completed.location, &proof.state)
    }

    /// A governance token of a new sign-in.
    async fn token(&self) -> Result<String, GovernError> {
        let proof = Proof::new()?;
        let code = self.code(None, &proof).await?;
        let fields = [
            ("grant_type", "authorization_code"),
            ("code", code.as_str()),
            ("redirect_uri", REDIRECT),
            ("client_id", self.client),
            ("code_verifier", &proof.verifier),
        ];
        let answer = self
            .platform
            .post_form(&self.path("governance/token"), &fields, None)
            .await
            .map_err(SignInError::from)?;
        if answer.status != ANSWERED {
            return Err(SignInError::Answered {
                step: "governance/token".to_owned(),
                status: answer.status,
            }
            .into());
        }
        Ok(platform::read::<TokenBody>(&answer)?.access_token)
    }

    /// Asks for `act`, signs in again for it, and performs it, with `entered` sealed for it.
    async fn perform(
        &self,
        act: &Act<'_>,
        entered: Option<(&Credential, &str)>,
    ) -> Result<PerformedBody, GovernError> {
        let token = self.token().await?;
        let answer = self.post((&token, "acts"), &act.asked(), CREATED).await?;
        let asked: ActBody = platform::read(&answer)?;
        let proof = Proof::new()?;
        let code = self.code(Some(&asked.id), &proof).await?;
        let mut body = json!({"code": code, "code_verifier": proof.verifier});
        let perform = format!("acts/{}/perform", asked.id);
        if let Some((credential, secret)) = entered {
            body["sealed"] = self.sealed(asked, credential, secret)?;
        }
        let answer = self.post((&token, &perform), &body, ANSWERED).await?;
        Ok(platform::read(&answer)?)
    }

    fn sealed(
        &self,
        act: ActBody,
        credential: &Credential,
        secret: &str,
    ) -> Result<serde_json::Value, GovernError> {
        let sealing = Sealing {
            key: act.key.ok_or(GovernError::Missing("key"))?,
            public_key: act.public_key.ok_or(GovernError::Missing("public key"))?,
            ticket: act.ticket.ok_or(GovernError::Missing("ticket"))?,
        };
        let info = sealed_info(
            self.project,
            credential.purpose(),
            credential.name(),
            credential.kind(),
            &sealing.ticket,
        );
        let mut sealed = seal(&sealing, &info, secret.as_bytes())?;
        sealed.kind = credential.kind();
        let written = serde_json::to_value(sealed);
        Ok(written.map_err(|error| PortError(format!("sealing failed: {error}")))?)
    }
}
