//! The local issuer's control port, which says who it signs in and for which apps. The issuer keeps
//! both in memory, so they are set at every start.

use link::{Link, Outgoing};
use serde_json::{Value, json};

use crate::platform::{self, PlatformError};

const DONE: u16 = 204;
/// The email an app that asks for one is given.
const EMAIL: &str = "developer@localhost";

pub struct Issuer {
    pub control: Link,
}

impl Issuer {
    /// Makes `person` a project admin of `project`.
    pub async fn person(&self, person: &str, project: &str) -> Result<(), PlatformError> {
        let path = format!("/people/{person}");
        self.put(&path, &json!({"projects": [project], "email": EMAIL}))
            .await
    }

    /// Lets the app `id` sign people in, sent back to `redirect`.
    pub async fn client(
        &self,
        id: &str,
        secret: &str,
        redirect: &str,
    ) -> Result<(), PlatformError> {
        let client = json!({"secret": secret, "redirect_uris": [redirect]});
        self.put(&format!("/clients/{id}"), &client).await
    }

    async fn put(&self, path: &str, body: &Value) -> Result<(), PlatformError> {
        let outgoing = Outgoing {
            method: "PUT",
            path,
            bearer: None,
            body: Some(platform::json(body)?),
        };
        let answer = self
            .control
            .send(outgoing)
            .await
            .map_err(|error| PlatformError::Unreachable(error.to_string()))?;
        if answer.status == DONE {
            return Ok(());
        }
        Err(PlatformError::Refused {
            status: answer.status,
            message: format!(
                "the local issuer: {}",
                String::from_utf8_lossy(&answer.body)
            ),
        })
    }
}
