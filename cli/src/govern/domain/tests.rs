use schema::{Schemas, contracts};

use super::*;

fn waiting() -> Waiting {
    Waiting {
        version_id: "7a1c3e5f-0000-4000-8000-000000000001".to_owned(),
        version: 2,
        manifest_hash: "ab".repeat(32),
        changes: Vec::new(),
        tools: Vec::new(),
    }
}

#[test]
fn every_act_is_asked_as_the_contract_says() {
    let connector = Credential::Connector {
        name: "records".to_owned(),
    };
    let model = Credential::Model {
        name: "anthropic".to_owned(),
        kind: ProviderKind::Anthropic,
    };
    let waiting = waiting();
    let app = Act::AddApp {
        issuer: "http://localhost:20001",
        client_id: "aikuora-terminal",
    };
    let governance = contracts().join("engine/governance.openapi.json");
    for act in [
        Act::Approve(&waiting),
        Act::Enter(&connector),
        Act::Enter(&model),
        app,
    ] {
        let asked = act.asked();
        let broken = Schemas::default()
            .validate(&governance, "#/components/schemas/ActRequest", &asked)
            .unwrap();
        assert!(broken.is_empty(), "{asked}: {broken:?}");
    }
}

#[test]
fn an_approval_names_the_very_manifest_that_was_shown() {
    let waiting = waiting();
    let asked = Act::Approve(&waiting).asked();
    assert_eq!(asked["manifest_hash"], waiting.manifest_hash);
    assert_eq!(asked["version_id"], waiting.version_id);
}

#[test]
fn a_model_key_is_sealed_for_its_kind_and_a_connectors_for_none() {
    let model = Credential::Model {
        name: "main".to_owned(),
        kind: ProviderKind::Openai,
    };
    assert_eq!(model.kind(), Some(ProviderKind::Openai));
    assert_eq!(model.purpose().as_str(), "model");
    let connector = Credential::Connector {
        name: "records".to_owned(),
    };
    assert_eq!(connector.kind(), None);
}
