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
fn what_could_not_be_downloaded_is_named() {
    for (name, what) in [
        ("tarball", "@aikuora/sdk@0.4.0"),
        ("workspace", "@aikuora/sdk@0.4.0"),
        ("absent", "@aikuora/absent"),
        ("url", "https://files.example/files/abc1234.tgz"),
    ] {
        for why in whys(name) {
            let said = format!("pnpm could not download {what}, whose");
            assert!(why.starts_with(&said), "{why}");
            assert!(why.ends_with("try again in a few minutes"), "{why}");
        }
    }
    let below = packed("https://r.example/npm/all/zod/-/zod-4.6.7.tgz");
    assert_eq!(below.as_deref(), Some("zod@4.6.7"));
}

#[test]
fn an_error_in_colors_is_read_as_any() {
    let colored = "Error: \u{1b}[31mERR_PNPM_TARBALL_SIBLING_FETCH_FAILED\u{1b}[0m\n\n  \u{1b}[31m×\u{1b}[0m installing dependencies\n\u{1b}[31m  ╰─▶ \u{1b}[0mTarball server returned HTTP 404 for https://r.example/zod/-/zod-4.6.7.tgz\n";
    let why = why(colored).unwrap();
    assert!(
        why.starts_with("pnpm could not download zod@4.6.7,"),
        "{why}"
    );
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
fn an_error_without_a_code_is_said_too() {
    let [ten, eleven, twelve] = whys("json");
    for why in [ten, eleven] {
        assert!(
            why.starts_with("Expected double-quoted property name in JSON"),
            "{why}"
        );
    }
    assert_eq!(
        twelve,
        "derive workspace root and package manager policy: read package manager policy: EOF while parsing a value at line 2 column 0"
    );
    let [ten, eleven, twelve] = whys("script");
    for why in [ten, eleven] {
        assert_eq!(why, "ELIFECYCLE: Command failed with exit code 3.");
    }
    assert!(
        twelve.ends_with("`exit 3` exited with exit status: 3"),
        "{twelve}"
    );
    for why in whys("link") {
        assert!(
            why.contains("\"a@workspace:*\" is in the dependencies but"),
            "{why}"
        );
    }
}

#[test]
fn what_is_no_error_of_pnpm_is_not_explained() {
    for said in [
        "",
        "Killed\n",
        " WARN  GET https://r.example/zod error (ERR_PNPM_FETCH_503). Will retry in 10 seconds.\n",
    ] {
        assert_eq!(why(said), None, "{said}");
    }
}

#[test]
fn a_404_is_the_cause_only_when_the_error_says_it() {
    // Up to pnpm 11 the error is one line, and pnpm 12's causes end where its help starts.
    for said in [
        "[ERR_PNPM_FETCH_401] GET https://r.example/one: Unauthorized - 401\nGET https://r.example/two: Not Found - 404\n",
        "Error: ERR_PNPM_FETCH_401\n\n  × installing dependencies\n  ╰─▶ GET https://r.example/one: Unauthorized - 401\n  help: GET https://r.example/two: Not Found - 404\n",
    ] {
        let why = why(said).unwrap();
        assert!(why.starts_with("ERR_PNPM_FETCH_401: "), "{why}");
        assert!(why.ends_with("Unauthorized - 401"), "{why}");
    }
}
