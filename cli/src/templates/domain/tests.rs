use std::path::Path;

use super::*;

fn template(name: &str, description: &str) -> Template {
    Template {
        name: TemplateName::parse(name).unwrap(),
        description: description.to_owned(),
    }
}

#[test]
fn a_template_name_is_one_plain_folder_name() {
    for valid in ["starter", "notes", "a", "two-words", "v2"] {
        assert_eq!(TemplateName::parse(valid).unwrap().as_str(), valid);
    }
    for invalid in [
        "",
        "Notes",
        "-notes",
        "../notes",
        "notes/aikuora",
        "./app",
        "no tes",
        &"a".repeat(65),
    ] {
        assert_eq!(
            TemplateName::parse(invalid),
            Err(InvalidName(invalid.to_owned()))
        );
    }
    assert_eq!(TemplateName::default_template().as_str(), "starter");
}

#[test]
fn a_file_path_holds_only_plain_names() {
    let path = FilePath::parse("aikuora/tools/add-note.ts").unwrap();
    assert_eq!(path.names(), ["aikuora", "tools", "add-note.ts"]);
    assert_eq!(path.to_string(), "aikuora/tools/add-note.ts");
    for safe in [
        "aikuora/.gitignore",
        "apps/web/index.html",
        "systems/notes/server.ts",
    ] {
        assert!(FilePath::parse(safe).is_some(), "{safe}");
    }
    for unsafe_path in [
        "",
        "/etc/passwd",
        "../outside",
        "aikuora/../../outside",
        "./aikuora/index.ts",
        "aikuora//index.ts",
        "aikuora/",
        "aikuora",
        "README.md",
        "docs/guide.md",
        "aikuora/C:/Windows",
        "aikuora/tools\\..\\outside",
        "aikuora/nul\0byte",
        "aikuora/\u{1b}[2J.ts",
        "aikuora/line\nbreak.ts",
    ] {
        assert_eq!(FilePath::parse(unsafe_path), None, "{unsafe_path}");
    }
}

#[test]
fn a_description_becomes_one_line_without_control_characters() {
    assert_eq!(one_line("  A note.\nSecond line"), "A note.");
    assert_eq!(
        one_line("A \u{1b}[31mred\u{1b}[0m note"),
        "A [31mred[0m note"
    );
    assert_eq!(one_line(""), "");
}

#[test]
fn the_list_has_one_line_per_template_by_name() {
    let templates = [
        template("starter", "A read."),
        template("notes", "A write."),
    ];
    assert_eq!(list(&templates), "notes    A write.\nstarter  A read.\n");
    assert_eq!(list(&[]), "");
}

#[test]
fn the_answer_names_each_file_and_the_next_commands() {
    let files = [
        FilePath::parse("aikuora/package.json").unwrap(),
        FilePath::parse("aikuora/index.ts").unwrap(),
    ];
    let name = TemplateName::parse("notes").unwrap();
    assert_eq!(
        created(Path::new("."), &name, &files, true),
        "Created aikuora from the notes template:\n  aikuora/index.ts\n  aikuora/package.json\n  AGENTS.md\nNext:\n  \
         aikuora dev\n"
    );
    let elsewhere = created(Path::new("acme"), &name, &files, true);
    assert!(
        elsewhere.starts_with(
            "Created acme/aikuora from the notes template:\n  acme/aikuora/index.ts\n"
        )
    );
    assert!(elsewhere.contains("  acme/AGENTS.md\nNext:\n  cd acme\n  aikuora dev\n"));
    let kept = created(Path::new("acme"), &name, &files, false);
    assert!(
        kept.contains("\nacme/AGENTS.md was there and stays as it is."),
        "{kept}"
    );
}

#[test]
fn the_answer_names_every_folder_the_template_fills_once() {
    let files = [
        "systems/notes/server.ts",
        "apps/web/index.html",
        "aikuora/index.ts",
        "aikuora/package.json",
    ]
    .map(|path| FilePath::parse(path).unwrap());
    assert_eq!(folders(&files), ["aikuora", "apps", "systems"]);
    let name = TemplateName::parse("notes").unwrap();
    let here = created(Path::new("."), &name, &files, true);
    assert!(
        here.starts_with("Created aikuora, apps, systems from the notes template:\n"),
        "{here}"
    );
    let elsewhere = created(Path::new("acme"), &name, &files, true);
    assert!(
        elsewhere.starts_with(
            "Created acme/aikuora, acme/apps, acme/systems from the notes template:\n"
        ),
        "{elsewhere}"
    );
    assert!(
        elsewhere.contains("\n  acme/systems/notes/server.ts\n"),
        "{elsewhere}"
    );
}

#[test]
fn the_next_cd_quotes_a_folder_a_shell_would_split() {
    let name = TemplateName::parse("notes").unwrap();
    let spaced = created(Path::new("my app"), &name, &[], true);
    assert!(spaced.contains("  cd 'my app'\n"), "{spaced}");
    let quoted = created(Path::new("it's"), &name, &[], true);
    assert!(quoted.contains(r"  cd 'it'\''s'"), "{quoted}");
    let nested = created(Path::new("../apps/acme-1"), &name, &[], true);
    assert!(nested.contains("  cd ../apps/acme-1\n"), "{nested}");
}
