//! The order of a change of addresses, and what is looked at before it, against a stand-in of the
//! platform's operation API.

use std::collections::BTreeMap;
use std::future::ready;

use axum::Router;
use axum::extract::{Path, Query};
use axum::http::StatusCode;
use axum::routing::get;
use link::Link;
use serde_json::{Value, json};

use super::*;
use crate::session::{Address, Credential, Session};

/// The place the feed reached: what it names after it is `fed`.
const FEED: u64 = 7;

struct Recorded {
    calling: bool,
    /// The step that fails.
    fails: Option<&'static str>,
    did: Vec<&'static str>,
    routes: Option<Routes>,
}

impl Recorded {
    fn of(calling: bool, fails: Option<&'static str>) -> Self {
        Self {
            calling,
            fails,
            did: Vec::new(),
            routes: None,
        }
    }

    fn step(&mut self, step: &'static str) -> anyhow::Result<()> {
        self.did.push(step);
        anyhow::ensure!(self.fails != Some(step), "no docker");
        Ok(())
    }
}

impl Egress for Recorded {
    fn stop(&mut self) -> impl Future<Output = anyhow::Result<()>> {
        ready(self.step("stop"))
    }

    fn calling(&mut self) -> impl Future<Output = bool> {
        self.did.push("look");
        ready(self.calling)
    }

    fn start(&mut self, routes: Routes) -> impl Future<Output = anyhow::Result<()>> {
        self.routes = Some(routes);
        ready(self.step("start"))
    }
}

#[tokio::test]
async fn a_call_approved_just_before_the_change_goes_where_it_would_have_gone() {
    let before = Routes::default();
    let after = Routes::new(BTreeMap::new(), &BTreeSet::from(["openai".to_owned()]));
    for (calling, reached) in [(true, &before), (false, &after)] {
        let mut egress = Recorded::of(calling, None);
        let switched = switch(&mut egress, before.clone(), after.clone()).await;
        assert_eq!(switched.unwrap(), !calling);
        // Nothing can leave while it looks.
        assert_eq!(egress.did, ["stop", "look", "start"]);
        assert_eq!(egress.routes.as_ref(), Some(reached));
    }
}

#[tokio::test]
async fn a_change_that_fails_says_whether_the_new_addresses_were_at_fault() {
    for (calling, fails, going_back) in [
        (true, "stop", false),
        (false, "start", false),
        (true, "start", true),
    ] {
        let mut egress = Recorded::of(calling, Some(fails));
        let failed = switch(&mut egress, Routes::default(), Routes::default()).await;
        assert_eq!(failed.unwrap_err().going_back, going_back, "{fails}");
        // What cannot be stopped is not started with other addresses either.
        assert_eq!(egress.did.last(), Some(&fails));
    }
}

/// A session named `…-waits` has a call a person may approve, one named `…-calls` has a call that runs, and one named `broken` has no trace to give.
async fn trace(Path(session): Path<String>) -> (StatusCode, axum::Json<Value>) {
    if session == "broken" {
        let error = json!({"error": "no trace now"});
        return (StatusCode::INTERNAL_SERVER_ERROR, axum::Json(error));
    }
    let state = if session.ends_with("-calls") {
        "running"
    } else if session.ends_with("-waits") {
        "waiting"
    } else {
        "succeeded"
    };
    let step = json!({"run_state": state, "calls": null});
    let trace = json!({"turns": [{"steps": [step]}]});
    (StatusCode::OK, axum::Json(trace))
}

async fn feed(Query(asked): Query<BTreeMap<String, String>>) -> axum::Json<Value> {
    let named = ["fed", "fed-calls"].map(|session| json!({"data": {"session": session}}));
    let events = if asked["after"] == FEED.to_string() {
        named.to_vec()
    } else {
        Vec::new()
    };
    axum::Json(json!({"events": events, "next": "9"}))
}

/// The sessions left as leaving after a look at `state`, with whether any is.
async fn looked(state: &mut State, open: &[&str]) -> anyhow::Result<bool> {
    let platform = Router::new()
        .route("/v1/projects/p/events", get(feed))
        .route("/v1/projects/p/sessions/{session}/trace", get(trace));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = format!("http://{}", listener.local_addr().unwrap());
    tokio::spawn(async move { axum::serve(listener, platform).await });
    let operator = Operator {
        platform: &Link::new(&address).unwrap(),
        session: &Session {
            address: Address::parse(&address).unwrap(),
            credential: Credential::parse("operator-secret").unwrap(),
        },
    };
    let open = open.iter().map(|&session| session.to_owned()).collect();
    read_leaving(&operator, "p", state, open).await
}

fn names(names: &[&str]) -> BTreeSet<String> {
    names.iter().map(|&name| name.to_owned()).collect()
}

#[tokio::test]
async fn every_session_a_person_may_have_approved_in_is_looked_at() {
    let waits = ["app", "app-calls"].map(|session| (session.to_owned(), vec!["one".to_owned()]));
    let mut state = State {
        feed: FEED,
        waits: BTreeMap::from(waits),
        leaving: names(&["kept", "kept-calls"]),
        ..State::default()
    };
    assert!(looked(&mut state, &["open", "open-calls"]).await.unwrap());
    let calls = ["app-calls", "fed-calls", "kept-calls", "open-calls"];
    assert_eq!(state.leaving, names(&calls));
    // Reading them for the person comes after, from the same place.
    assert_eq!(state.feed, FEED);

    let mut idle = State {
        leaving: names(&["kept"]),
        ..State::default()
    };
    assert!(!looked(&mut idle, &["open"]).await.unwrap());
    assert!(idle.leaving.is_empty());
}

#[tokio::test]
async fn a_session_the_feed_is_past_is_looked_at_after_a_restart() {
    let mut state = State::default();
    // Reading it failed after this, and another action kept the state.
    state.take_named(names(&["first-calls"]), FEED + 1);
    let kept = serde_json::to_string(&state).unwrap();
    let mut state: State = serde_json::from_str(&kept).unwrap();
    assert_eq!(state.feed, FEED + 1);
    assert!(looked(&mut state, &[]).await.unwrap());
}

#[tokio::test]
async fn a_session_that_waits_for_a_person_is_kept_and_stops_no_change() {
    let mut state = State {
        leaving: names(&["app-waits"]),
        ..State::default()
    };
    assert!(!looked(&mut state, &[]).await.unwrap());
    assert_eq!(state.leaving, names(&["app-waits"]));
}

#[tokio::test]
async fn a_session_that_cannot_be_looked_at_is_kept_as_leaving() {
    let mut state = State {
        leaving: names(&["broken"]),
        ..State::default()
    };
    let failed = looked(&mut state, &[]).await.unwrap_err();
    assert!(failed.to_string().contains("no trace now"), "{failed}");
    assert_eq!(state.leaving, names(&["broken"]));
}

#[test]
fn why_it_cannot_tell_is_said_once_with_the_way_out() {
    let [first, other] = ["gone", "too large"].map(|reason| Some(reason.to_owned()));
    let Some(News::Trouble { reason }) = untold(None, first.as_ref()) else {
        panic!("nothing was told");
    };
    for said in [
        "leaving: gone.",
        "does not take effect",
        "aikuora dev --reset",
    ] {
        assert!(reason.contains(said), "{reason}");
    }
    assert!(untold(first.as_ref(), first.as_ref()).is_none());
    assert!(untold(first.as_ref(), other.as_ref()).is_some());
    assert!(untold(first.as_ref(), None).is_none());
    assert!(untold(None, first.as_ref()).is_some());
}
