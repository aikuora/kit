//! What pnpm 10, 11 and 12 print for each failure, as they printed it, with the folder and the
//! registry's address changed.

use super::*;

const PRINTED: [&str; 3] = [
    include_str!("tests/pnpm-10.txt"),
    include_str!("tests/pnpm-11.txt"),
    include_str!("tests/pnpm-12.txt"),
];

/// What each pnpm printed for the failure `name`.
fn printed(name: &str) -> [&'static str; 3] {
    PRINTED.map(|printed| {
        let mut each = printed
            .split("=== ")
            .filter_map(|part| part.split_once('\n'));
        each.find(|(part, _)| *part == name).unwrap().1
    })
}

fn whys(name: &str) -> [String; 3] {
    printed(name).map(|said| why(said).unwrap())
}

#[test]
fn node_is_named_only_when_it_is_what_is_refused() {
    for name in ["node", "dependency"] {
        for why in whys(name) {
            assert_eq!(
                why,
                "pnpm refuses a Node outside the range engines.node declares"
            );
        }
    }
    for name in [
        "tarball",
        "workspace",
        "absent",
        "pnpm",
        "version",
        "network",
    ] {
        for why in whys(name) {
            assert!(!why.contains("Node outside"), "{name}: {why}");
        }
    }
}

#[test]
fn a_package_the_registry_does_not_have_is_named() {
    for (name, package) in [
        ("tarball", "@aikuora/sdk@0.4.0"),
        ("workspace", "@aikuora/sdk@0.4.0"),
        ("absent", "@aikuora/absent"),
    ] {
        for why in whys(name) {
            let said = format!("pnpm could not download {package}, which");
            assert!(why.starts_with(&said), "{why}");
            assert!(why.ends_with("try again in a few minutes"), "{why}");
        }
    }
    let [plain, below] = [
        "https://r.example/zod/-/zod-4.6.7.tgz",
        "https://r.example/npm/all/zod",
    ]
    .map(|address| missing(&format!("GET {address}: Not Found - 404")));
    assert_eq!(plain.as_deref(), Some("zod@4.6.7"));
    assert_eq!(below.as_deref(), Some("zod"));
}

#[test]
fn any_other_error_is_said_as_pnpm_says_it() {
    let version = "No matching version found for @aikuora/sdk@0.9.0 while fetching it from https://registry.npmjs.org/";
    for why in whys("version") {
        assert!(why.starts_with("ERR_PNPM_NO_MATCHING_VERSION: "), "{why}");
        assert!(why.contains(version), "{why}");
        assert!(!why.contains("latest release"), "{why}");
    }
    assert!(
        whys("pnpm")
            .iter()
            .all(|why| why.starts_with("ERR_PNPM_UNSUPPORTED_ENGINE: Unsupported e"))
    );
    let [ten, eleven, twelve] = whys("network");
    assert!(
        ten.starts_with("ERR_PNPM_META_FETCH_FAIL: GET https://"),
        "{ten}"
    );
    assert!(eleven.ends_with("fetch failed"), "{eleven}");
    assert!(
        twelve.ends_with("Connection refused (os error 61)"),
        "{twelve}"
    );
}

#[test]
fn what_is_no_error_of_pnpm_is_not_explained() {
    for said in [
        "",
        " ELIFECYCLE  Command failed with exit code 1.\n",
        " WARN  GET https://r.example/zod error (ERR_PNPM_FETCH_503). Will retry in 10 seconds.\n",
    ] {
        assert_eq!(why(said), None, "{said}");
    }
}
