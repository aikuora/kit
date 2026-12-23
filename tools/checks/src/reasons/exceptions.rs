//! The lints that keep telemetry, connections, printing and unsafe code where they belong may be
//! silenced only in the crates named for them; anywhere else a reason is not enough.

use crate::violation::Violation;

pub const RULE: &str = "exception-outside-its-crate";

/// Each guarded lint, the names that silence it (the lint and the Clippy groups it belongs to),
/// and the folder names of the crates where it may be silenced. `link` opens connections and the
/// command lines print to their user; no crate exports telemetry or holds unsafe code, so those
/// lints may be silenced nowhere.
const GUARDED: [(&str, &[&str], &[&str]); 5] = [
    (
        "clippy::disallowed_macros",
        &["clippy::disallowed_macros", "clippy::style", "clippy::all"],
        &[],
    ),
    (
        "clippy::disallowed_methods",
        &["clippy::disallowed_methods", "clippy::style", "clippy::all"],
        &["link"],
    ),
    (
        "clippy::print_stdout",
        &["clippy::print_stdout", "clippy::restriction"],
        &["cli", "checks"],
    ),
    (
        "clippy::print_stderr",
        &["clippy::print_stderr", "clippy::restriction"],
        &["cli", "checks"],
    ),
    ("unsafe_code", &["unsafe_code"], &[]),
];

/// The guarded lints a lint attribute at `line` of `path`, in the crate at `crate_folder`,
/// silences outside where they may be. A crate is known by the name of its own folder, the one
/// that holds its `Cargo.toml`, so a module named like an allowed crate inside another crate is
/// not it.
pub fn judge(
    path: &str,
    crate_folder: Option<&str>,
    line: usize,
    attribute: &str,
) -> Vec<Violation> {
    let crate_name = crate_folder.map(|folder| folder.rsplit('/').next().unwrap_or(folder));
    let names = lint_names(attribute);
    GUARDED
        .iter()
        .filter(|(_, silencers, places)| {
            names.iter().any(|name| silencers.contains(name))
                && !places.iter().any(|place| crate_name == Some(*place))
        })
        .map(|(lint, _, places)| {
            let allowed = if places.is_empty() {
                "nowhere".to_owned()
            } else {
                format!("only in {}", places.join(", "))
            };
            Violation::new(
                path,
                line,
                RULE,
                format!("`{lint}` may be silenced {allowed}"),
            )
        })
        .collect()
}

/// The lint and group names an attribute mentions, whole, so `clippy::all` is not found inside
/// `clippy::allow_attributes`, and before its reason, whose text names nothing.
fn lint_names(attribute: &str) -> Vec<&str> {
    let lints = attribute
        .split_once("reason")
        .map_or(attribute, |(lints, _)| lints);
    lints
        .split(|character: char| {
            !(character.is_ascii_alphanumeric() || character == '_' || character == ':')
        })
        .filter(|name| !name.is_empty())
        .collect()
}

#[cfg(test)]
mod tests {
    use super::judge;

    const TRACING: &str = concat!("#[", "expect(clippy::disallowed_macros, reason = \"r\")]");
    const CONNECTING: &str = concat!("#[", "expect(clippy::disallowed_methods, reason = \"r\")]");
    const PRINTING: &str = concat!("#[", "expect(clippy::print_stdout, reason = \"r\")]");
    const UNSAFE: &str = concat!("#[", "expect(unsafe_code, reason = \"r\")]");

    #[test]
    fn an_attribute_without_a_guarded_lint_passes_anywhere() {
        assert_eq!(
            judge(
                "services/conductor/src/lib.rs",
                Some("services/conductor"),
                1,
                ""
            )
            .len(),
            0
        );
    }

    #[test]
    fn a_guarded_lint_silenced_in_its_crate_passes() {
        assert_eq!(
            judge("crates/link/src/lib.rs", Some("crates/link"), 1, CONNECTING).len(),
            0
        );
        assert_eq!(
            judge(
                "tools/checks/src/main.rs",
                Some("tools/checks"),
                1,
                PRINTING
            )
            .len(),
            0
        );
    }

    #[test]
    fn a_guarded_lint_silenced_elsewhere_fails() {
        let violations = judge(
            "services/conductor/src/lib.rs",
            Some("services/conductor"),
            3,
            TRACING,
        );
        assert_eq!(violations.len(), 1);
        assert_eq!(violations[0].line, 3);
    }

    #[test]
    fn a_module_named_like_an_allowed_crate_is_not_that_crate() {
        let path = "cli/src/link/mod.rs";
        assert_eq!(judge(path, Some("cli"), 1, CONNECTING).len(), 1);
    }

    #[test]
    fn a_group_that_holds_a_guarded_lint_silences_it_too() {
        let group = concat!("#[", "expect(clippy::style, reason = \"r\")]");
        assert_eq!(
            judge(
                "services/conductor/src/lib.rs",
                Some("services/conductor"),
                1,
                group
            )
            .len(),
            2
        );
    }

    #[test]
    fn a_lint_whose_name_starts_like_a_group_is_not_that_group() {
        let lint = concat!("#[", "expect(clippy::allow_attributes, reason = \"r\")]");
        assert_eq!(
            judge(
                "services/conductor/src/lib.rs",
                Some("services/conductor"),
                1,
                lint
            )
            .len(),
            0
        );
    }

    #[test]
    fn the_restriction_group_silences_printing_too() {
        let group = concat!("#[", "expect(clippy::restriction, reason = \"r\")]");
        assert_eq!(
            judge(
                "services/conductor/src/lib.rs",
                Some("services/conductor"),
                1,
                group
            )
            .len(),
            2
        );
    }

    #[test]
    fn a_reason_that_names_a_group_silences_nothing() {
        let attribute = concat!("#[", "expect(dead_code, reason = \"not clippy::all\")]");
        assert_eq!(
            judge(
                "services/conductor/src/lib.rs",
                Some("services/conductor"),
                1,
                attribute
            )
            .len(),
            0
        );
    }

    #[test]
    fn a_file_outside_any_crate_may_silence_no_guarded_lint() {
        assert_eq!(judge("build.rs", None, 1, PRINTING).len(), 1);
    }

    #[test]
    fn tracing_and_unsafe_code_may_be_silenced_nowhere() {
        for (path, crate_folder, attribute) in [
            ("crates/link/src/lib.rs", "crates/link", UNSAFE),
            ("cli/src/main.rs", "cli", TRACING),
            ("tools/checks/src/main.rs", "tools/checks", UNSAFE),
        ] {
            let violations = judge(path, Some(crate_folder), 5, attribute);
            assert_eq!(violations.len(), 1, "{path}");
            assert_eq!(violations[0].line, 5);
            assert!(violations[0].message.ends_with("may be silenced nowhere"));
        }
    }
}
