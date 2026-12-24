//! The adapter against a stand-in for GitHub that serves an archive laid out as GitHub's is.

use std::io::Write;

use axum::Router;
use axum::http::StatusCode;
use axum::routing::get;
use flate2::Compression;
use flate2::write::GzEncoder;
use tar::{Builder, Header};

use super::*;

/// One entry of a test archive: its raw path, its kind and its bytes.
struct Entry<'a> {
    path: &'a str,
    kind: EntryType,
    bytes: &'a [u8],
}

fn file<'a>(path: &'a str, bytes: &'a [u8]) -> Entry<'a> {
    Entry {
        path,
        kind: EntryType::Regular,
        bytes,
    }
}

/// A gzipped tar of the entries, their paths written as given, unsafe ones included.
fn archive(entries: &[Entry<'_>]) -> Vec<u8> {
    let mut builder = Builder::new(GzEncoder::new(Vec::new(), Compression::default()));
    for entry in entries {
        let mut header = Header::new_gnu();
        let name = &mut header.as_gnu_mut().unwrap().name;
        name[..entry.path.len()].copy_from_slice(entry.path.as_bytes());
        header.set_entry_type(entry.kind);
        header.set_size(entry.bytes.len() as u64);
        header.set_mode(0o644);
        header.set_cksum();
        builder.append(&header, entry.bytes).unwrap();
    }
    builder.into_inner().unwrap().finish().unwrap()
}

const NOTES_MANIFEST: &[u8] = br#"{"name": "notes", "description": "A write.\nMore."}"#;

fn github_like() -> Vec<u8> {
    archive(&[
        file("kit-main/README.md", b"# Kit"),
        file("kit-main/examples/README.md", b"# examples"),
        file(
            "kit-main/examples/notes/aikuora/package.json",
            NOTES_MANIFEST,
        ),
        file(
            "kit-main/examples/notes/aikuora/tools/add-note.ts",
            b"export {};",
        ),
        file("kit-main/examples/notes/aikuora/.gitignore", b".aikuora/\n"),
        file(
            "kit-main/examples/starter/aikuora/package.json",
            br#"{"description": "A read."}"#,
        ),
        file("kit-main/examples/notes/README.md", b"in no folder"),
        file("kit-main/examples/notes/docs/guide.md", b"another folder"),
        file("kit-main/examples/notes/apps", b"a file, not a folder"),
        file("kit-main/examples/notes/apps/web/index.html", b"<p>"),
        file("kit-main/examples/notes/systems/notes/server.ts", b"serve"),
        file(
            "kit-main/examples/notes/apps/../../../escape.ts",
            b"outside",
        ),
        file("kit-main/examples/onlyapp/apps/web/package.json", b"{}"),
        file(
            "kit-main/examples/notes/aikuora/../../../escape.ts",
            b"outside",
        ),
        file("kit-main/examples/notes/aikuora//index.ts", b"empty name"),
        file("/examples/notes/aikuora/absolute.ts", b"absolute"),
        file(
            "kit-main/examples/notes/aikuora/tools/\u{1b}[2J.ts",
            b"draws on the terminal",
        ),
        file("kit-main/examples/Bad/aikuora/package.json", b"{}"),
        file(
            "kit-main/examples/nomanifest/aikuora/index.ts",
            b"no package.json",
        ),
        Entry {
            path: "kit-main/examples/notes/aikuora/link.ts",
            kind: EntryType::Symlink,
            bytes: b"",
        },
        Entry {
            path: "kit-main/examples/notes/systems/link.ts",
            kind: EntryType::Symlink,
            bytes: b"",
        },
        Entry {
            path: "kit-main/examples/notes/aikuora/folder",
            kind: EntryType::Directory,
            bytes: b"",
        },
    ])
}

/// A stand-in for GitHub serving `body` with `status` at the archive's path.
async fn stand_in(status: StatusCode, body: Vec<u8>) -> Link {
    let github = Router::new().route(ARCHIVE, get(move || async move { (status, body) }));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = listener.local_addr().unwrap();
    tokio::spawn(async move { axum::serve(listener, github).await });
    Link::new(&format!("http://{address}")).unwrap()
}

fn name(text: &str) -> TemplateName {
    TemplateName::parse(text).unwrap()
}

fn paths(files: &[TemplateFile]) -> Vec<String> {
    let mut paths: Vec<String> = files.iter().map(|file| file.path.to_string()).collect();
    paths.sort();
    paths
}

#[tokio::test]
async fn each_examples_aikuora_folder_is_a_template_with_its_description() {
    let templates = GitHubArchive::new(stand_in(StatusCode::OK, github_like()).await);
    let listed = templates.list().await.unwrap();
    assert_eq!(
        listed,
        [
            Template {
                name: name("notes"),
                description: "A write.".to_owned()
            },
            Template {
                name: name("starter"),
                description: "A read.".to_owned()
            },
        ]
    );
}

#[tokio::test]
async fn only_regular_files_with_plain_paths_in_a_templates_folders_are_kept() {
    let templates = GitHubArchive::new(stand_in(StatusCode::OK, github_like()).await);
    let files = templates.files(&name("notes")).await.unwrap().unwrap();
    assert_eq!(
        paths(&files),
        [
            "aikuora/.gitignore",
            "aikuora/package.json",
            "aikuora/tools/add-note.ts",
            "apps/web/index.html",
            "systems/notes/server.ts",
        ]
    );
    let manifest = files
        .iter()
        .find(|file| file.path.to_string() == "aikuora/package.json");
    assert_eq!(manifest.unwrap().bytes, NOTES_MANIFEST);
    assert_eq!(templates.files(&name("store")).await.unwrap(), None);
    for no_project in ["nomanifest", "onlyapp"] {
        assert_eq!(templates.files(&name(no_project)).await.unwrap(), None);
    }
}

#[tokio::test]
async fn an_answer_other_than_the_archive_is_an_error() {
    let templates = GitHubArchive::new(stand_in(StatusCode::NOT_FOUND, Vec::new()).await);
    let failed = templates.list().await.unwrap_err();
    assert_eq!(failed.0, "GitHub answered 404 for the templates' archive");
}

#[tokio::test]
async fn an_archive_over_the_download_limit_is_refused() {
    let limits = Limits {
        downloaded_bytes: 64,
        ..LIMITS
    };
    let link = stand_in(StatusCode::OK, github_like()).await;
    let failed = GitHubArchive::with_limits(link, limits)
        .list()
        .await
        .unwrap_err();
    assert!(
        failed
            .0
            .starts_with("the templates could not be downloaded"),
        "{failed}"
    );
}

#[test]
fn an_archive_that_unpacks_past_its_limit_is_refused() {
    let big = vec![0_u8; 64 * 1024];
    let packed = archive(&[file("kit-main/examples/notes/aikuora/package.json", &big)]);
    let limits = Limits {
        unpacked_bytes: 32 * 1024,
        entries: 10,
        ..LIMITS
    };
    let failed = read(&packed, limits).unwrap_err();
    assert!(failed.0.contains("past its limit"), "{failed}");
}

#[test]
fn an_archive_with_too_many_entries_is_refused() {
    let limits = Limits {
        unpacked_bytes: 1024 * 1024,
        entries: 3,
        ..LIMITS
    };
    let failed = read(&github_like(), limits).unwrap_err();
    assert_eq!(failed.0, "the templates' archive holds more than 3 entries");
}

#[test]
fn something_that_is_not_an_archive_is_an_error() {
    let mut not_gzip = Vec::new();
    not_gzip.write_all(b"<html>not an archive</html>").unwrap();
    assert!(read(&not_gzip, LIMITS).is_err());
}
