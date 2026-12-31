//! A session's events, read from a stand-in of the platform that pages them as it does.

use axum::Router;
use axum::extract::Query;
use axum::routing::get;
use serde_json::json;

use super::*;
use crate::talk::domain::Event;

/// As many as three pages hold, the last one not full.
const KEPT: usize = 2 * PAGE + 3;
/// The text of each, as long as the longest list of calls: a full page of them weighs over what an answer
/// holds by default.
const TEXT: usize = 384 * 1024;

#[derive(Deserialize)]
struct Asked {
    after: usize,
    limit: usize,
}

async fn page(Query(Asked { after, limit }): Query<Asked>) -> axum::Json<Value> {
    let kept = (after + 1..=KEPT).take(limit).map(|seq| {
        let event = json!({"type": "answer", "text": "x".repeat(TEXT), "finish": "stop"});
        json!({"seq": seq, "turn": 1, "at": "2026-03-02T10:00:00Z", "event": event})
    });
    axum::Json(json!({"events": kept.collect::<Vec<_>>()}))
}

async fn talking() -> Talking {
    let platform = Router::new().route("/v1/projects/p/sessions/large/events", get(page));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = format!("http://{}", listener.local_addr().unwrap());
    tokio::spawn(async move { axum::serve(listener, platform).await });
    let link = Link::new(&address).unwrap();
    let app = App {
        client_id: "terminal".to_owned(),
        client_secret: String::new(),
        secret: String::new(),
    };
    let talking = Talking::new((link.clone(), link), "p", app, "someone");
    *talking.token.lock().unwrap() = Some("token".to_owned());
    talking
}

#[tokio::test]
async fn a_session_of_large_answers_is_read_whole() {
    let kept = talking().await.events("large", 2).await.unwrap().unwrap();
    let seqs: Vec<usize> = kept
        .iter()
        .map(|each| each.seq.try_into().unwrap())
        .collect();
    assert_eq!(seqs, (3..=KEPT).collect::<Vec<_>>());
    let whole = |event: &Event| matches!(event, Event::Answer { text, .. } if text.len() == TEXT);
    assert!(kept.iter().all(|each| whole(&each.event)));
}

#[tokio::test]
async fn another_persons_session_has_no_events_to_give() {
    let kept = talking().await.events("another", 0).await.unwrap();
    assert!(kept.is_none());
}
