//! Bans and licenses: HTTP clients only inside `link`, rig and OpenTelemetry nowhere, and only the
//! allowed licenses. Every case runs offline, with local crates named like the banned ones.

mod common;

use anyhow::Result;
use common::{Expected, assert_fails, assert_passes};

const CHECK: &str = "deny";
const BANNED: &str = "banned";
const LICENSE_REJECTED: &str = "rejected";

fn fails_banning(case: &str, crate_name: &'static str) -> Result<()> {
    assert_fails(
        CHECK,
        case,
        &Expected {
            rule: BANNED,
            path: None,
            line: None,
            mentions: Some(crate_name),
        },
    )
}

#[test]
fn passes_when_an_http_client_is_used_only_by_link() -> Result<()> {
    assert_passes(CHECK, "pass")
}

#[test]
fn fails_on_reqwest_outside_its_wrappers() -> Result<()> {
    fails_banning("fail-reqwest-outside-its-wrappers", "reqwest")
}

#[test]
fn fails_on_ureq_outside_its_wrappers() -> Result<()> {
    fails_banning("fail-ureq-outside-its-wrappers", "ureq")
}

#[test]
fn fails_on_isahc_outside_its_wrappers() -> Result<()> {
    fails_banning("fail-isahc-outside-its-wrappers", "isahc")
}

#[test]
fn fails_on_surf_outside_its_wrappers() -> Result<()> {
    fails_banning("fail-surf-outside-its-wrappers", "surf")
}

#[test]
fn fails_on_attohttpc_outside_its_wrappers() -> Result<()> {
    fails_banning("fail-attohttpc-outside-its-wrappers", "attohttpc")
}

#[test]
fn fails_on_rig_anywhere() -> Result<()> {
    fails_banning("fail-rig-core-outside-its-wrappers", "rig-core")
}

#[test]
fn fails_on_opentelemetry_anywhere() -> Result<()> {
    fails_banning("fail-opentelemetry-outside-its-wrappers", "opentelemetry")
}

#[test]
fn fails_on_the_opentelemetry_sdk_anywhere() -> Result<()> {
    fails_banning(
        "fail-opentelemetry-sdk-outside-its-wrappers",
        "opentelemetry_sdk",
    )
}

#[test]
fn fails_on_the_otlp_exporter_anywhere() -> Result<()> {
    fails_banning(
        "fail-opentelemetry-otlp-outside-its-wrappers",
        "opentelemetry-otlp",
    )
}

#[test]
fn fails_on_tracing_opentelemetry_anywhere() -> Result<()> {
    fails_banning(
        "fail-tracing-opentelemetry-outside-its-wrappers",
        "tracing-opentelemetry",
    )
}

#[test]
fn fails_on_a_license_outside_the_allowed_list() -> Result<()> {
    assert_fails(
        CHECK,
        "fail-forbidden-license",
        &Expected {
            rule: LICENSE_REJECTED,
            path: None,
            line: None,
            mentions: Some("copyleft"),
        },
    )
}
