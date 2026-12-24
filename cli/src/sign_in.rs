//! A sign-in followed over HTTP with no browser: each redirect is read and asked for by the next
//! step, and the client's own redirect address is read and never reached. Only a local issuer, which
//! asks for no password, can be signed in to this way.

use std::fs::File;
use std::io::Read;
use std::time::Duration;

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use link::{ClientError, HeaderMap, Link, StreamLimits, StreamRequest, Url};
use sha2::{Digest, Sha256};

/// The system's random source on every platform `aikuora dev` runs on.
const RANDOM: &str = "/dev/urandom";
const RANDOM_BYTES: usize = 32;
const UUID_BYTES: usize = 16;
/// What a redirect may take: its body is empty or a line.
const LIMITS: StreamLimits = StreamLimits {
    bytes: 64 * 1024,
    total: Duration::from_secs(60),
    silence: Duration::from_secs(30),
};
/// Where a client on this machine is sent back: a loopback address matches on any port, and nothing
/// listens at this one, since the address is read and never reached.
pub const REDIRECT: &str = "http://127.0.0.1:9/callback";

#[derive(Debug, thiserror::Error)]
pub enum SignInError {
    #[error("this machine gives no random bytes: {0}")]
    Random(#[from] std::io::Error),
    #[error("the sign-in failed: {0}")]
    Exchange(#[from] ClientError),
    #[error("the sign-in failed: {step} answered {status}")]
    Answered { step: String, status: u16 },
    #[error("the sign-in was refused: {0}")]
    Refused(String),
}

fn random<const COUNT: usize>() -> Result<[u8; COUNT], std::io::Error> {
    let mut bytes = [0; COUNT];
    File::open(RANDOM)?.read_exact(&mut bytes)?;
    Ok(bytes)
}

/// 32 random bytes in unpadded base64url: a verifier (RFC 7636, section 4.1), a `state` or a
/// secret.
pub fn secret() -> Result<String, std::io::Error> {
    Ok(URL_SAFE_NO_PAD.encode(random::<RANDOM_BYTES>()?))
}

/// A random UUID (RFC 9562, version 4).
pub fn uuid() -> Result<String, std::io::Error> {
    let mut bytes = random::<UUID_BYTES>()?;
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    let hex: Vec<String> = bytes.iter().map(|byte| format!("{byte:02x}")).collect();
    let part = |from: usize, to: usize| hex[from..to].concat();
    let parts = [
        part(0, 4),
        part(4, 6),
        part(6, 8),
        part(8, 10),
        part(10, 16),
    ];
    Ok(parts.join("-"))
}

/// What one sign-in proves itself with: a PKCE verifier and its S256 challenge, and a `state`.
pub struct Proof {
    pub verifier: String,
    pub challenge: String,
    pub state: String,
}

impl Proof {
    pub fn new() -> Result<Self, SignInError> {
        let verifier = secret()?;
        Ok(Self {
            challenge: URL_SAFE_NO_PAD.encode(Sha256::digest(&verifier)),
            verifier,
            state: secret()?,
        })
    }
}

/// Where a step sent the browser, and the cookie it set.
pub struct Redirected {
    pub location: String,
    pub cookie: Option<String>,
}

/// `path` with `pairs` as its query.
pub fn with_query(link: &Link, path: &str, pairs: &[(&str, &str)]) -> Result<String, ClientError> {
    let mut url = link.url(path)?;
    url.query_pairs_mut().extend_pairs(pairs);
    link.path_of(url.as_str())
}

/// Asks for `path` as a browser does, with `cookie` when it holds one; where it is sent next.
pub async fn redirected(
    link: &Link,
    path: &str,
    cookie: Option<&str>,
) -> Result<Redirected, SignInError> {
    let mut headers = HeaderMap::new();
    if let Some(cookie) = cookie.and_then(|cookie| cookie.parse().ok()) {
        headers.insert("cookie", cookie);
    }
    let request = StreamRequest {
        method: "GET",
        path,
        headers,
        body: Vec::new(),
    };
    let answer = link.send_streaming(request, LIMITS).await?;
    let header = |name: &str| {
        let value = answer.headers.get(name)?;
        value.to_str().ok().map(str::to_owned)
    };
    let cookie = header("set-cookie").and_then(|set| Some(set.split(';').next()?.to_owned()));
    match header("location") {
        Some(location) if (300..400).contains(&answer.status) => {
            Ok(Redirected { location, cookie })
        }
        _ => Err(SignInError::Answered {
            step: path.split('?').next().unwrap_or_default().to_owned(),
            status: answer.status,
        }),
    }
}

/// The code a sign-in came back to `REDIRECT` with, once its `state` is the one it left with.
pub fn returned(location: &str, state: &str) -> Result<String, SignInError> {
    let refused = |reason: &str| SignInError::Refused(reason.to_owned());
    if !location.starts_with(REDIRECT) {
        return Err(refused("it came back to another address"));
    }
    let url = Url::parse(location).map_err(|_| refused("it came back to no address"))?;
    let value = |name: &str| {
        url.query_pairs()
            .find(|(key, _)| key == name)
            .map(|(_, value)| value.into_owned())
    };
    if value("state").as_deref() != Some(state) {
        return Err(refused("it came back with another state"));
    }
    value("code").ok_or_else(|| {
        let reason = value("reason").or_else(|| value("error"));
        SignInError::Refused(reason.unwrap_or_else(|| "no reason was given".to_owned()))
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_code_counts_only_at_the_redirect_address_with_its_state() {
        let back = |query: &str| format!("{REDIRECT}?{query}");
        assert_eq!(
            returned(&back("code=a%2Fb&state=mine"), "mine").unwrap(),
            "a/b"
        );
        for (location, said) in [
            (back("code=a&state=other"), "another state"),
            (
                "http://127.0.0.1:10/callback?code=a&state=mine".to_owned(),
                "another address",
            ),
            (
                back("error=access_denied&reason=not_a_project_admin&state=mine"),
                "not_a_project_admin",
            ),
        ] {
            let refused = returned(&location, "mine").unwrap_err().to_string();
            assert!(refused.contains(said), "{refused}");
        }
    }

    #[test]
    fn a_uuid_is_random_and_of_version_4() {
        let made = uuid().unwrap();
        assert_eq!(made.len(), 36);
        assert_eq!(&made[14..15], "4");
        assert_ne!(made, uuid().unwrap());
    }

    #[test]
    fn a_challenge_is_the_verifiers_sha_256() {
        let proof = Proof::new().unwrap();
        assert_eq!(proof.verifier.len(), 43);
        assert_eq!(
            URL_SAFE_NO_PAD.decode(proof.challenge).unwrap(),
            Sha256::digest(&proof.verifier).to_vec()
        );
    }
}
