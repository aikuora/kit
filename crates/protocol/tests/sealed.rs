//! The contract tests of the sealed credential format against the engine's published schema, as
//! `contracts/engine/sealed.schema.json` copies it: `Sealed` generates that schema, and reads and
//! writes each of its examples unchanged, which the schema accepts while it refuses a field it
//! does not name.

use std::path::PathBuf;

use protocol::Sealed;
use schema::{Schemas, contracts};
use serde_json::Value;

const COPY: &str = include_str!("../../../contracts/engine/sealed.schema.json");

fn published() -> PathBuf {
    contracts().join("engine/sealed.schema.json")
}

#[test]
fn the_type_generates_the_published_schema() {
    let copy: Value = serde_json::from_str(COPY).unwrap();
    let mut generated = schemars::schema_for!(Sealed);
    // The format's version is set by its provider when it publishes the schema, not by the type.
    generated.insert("x-version".to_owned(), copy["x-version"].clone());
    assert_eq!(serde_json::to_value(generated).unwrap(), copy);
}

#[test]
fn each_published_example_reads_and_writes_unchanged_and_conforms() {
    let copy: Value = serde_json::from_str(COPY).unwrap();
    let examples = copy["examples"].as_array().unwrap();
    assert_ne!(examples.as_slice(), &[] as &[Value]);
    let mut schemas = Schemas::default();
    for example in examples {
        let typed: Sealed = serde_json::from_value(example.clone()).unwrap();
        assert_eq!(&serde_json::to_value(typed).unwrap(), example);
        let broken = schemas.validate(&published(), "#", example).unwrap();
        assert_eq!(broken, Vec::<String>::new());
        let mut surprise = example.clone();
        surprise["secret"] = "in clear".into();
        let refused = schemas.validate(&published(), "#", &surprise).unwrap();
        assert_ne!(refused, Vec::<String>::new());
        assert!(serde_json::from_value::<Sealed>(surprise).is_err());
    }
}
