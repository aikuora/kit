//! The packages in a project's `node_modules` folders, read from the disk as they are there.

use std::fs;
use std::path::{Path, PathBuf};

use serde::Deserialize;

use super::super::domain::{Copies, Guide, Installed, PACKAGES, Page};

/// The folder that holds a project's code, below the project's own.
const PROJECT_FOLDER: &str = "aikuora";
const APPS: &str = "apps";

#[derive(Deserialize)]
struct Manifest {
    version: String,
}

/// The guide as whoever stands in `folder` has it.
pub fn guide(folder: &Path) -> Guide {
    let root = root(folder);
    let places = places(folder, &root);
    let copies = PACKAGES.iter().map(|package| Copies {
        package,
        installed: places
            .iter()
            .filter_map(|place| installed(place, package.name, &root))
            .collect(),
    });
    Guide {
        version: env!("CARGO_PKG_VERSION"),
        copies: copies.collect(),
    }
}

/// The project's folder: the nearest one, from `folder` up, that holds `aikuora/`.
fn root(folder: &Path) -> PathBuf {
    let holds = |above: &&Path| above.join(PROJECT_FOLDER).join("package.json").is_file();
    folder.ancestors().find(holds).unwrap_or(folder).to_owned()
}

/// The folders that may have packages, the nearest first: from `folder` up to the project's, then
/// its code and its apps.
fn places(folder: &Path, root: &Path) -> Vec<PathBuf> {
    let above = folder
        .ancestors()
        .take_while(|above| above.starts_with(root));
    let mut places: Vec<PathBuf> = above.map(Path::to_owned).collect();
    let entries = fs::read_dir(root.join(APPS))
        .into_iter()
        .flatten()
        .flatten();
    let mut apps: Vec<PathBuf> = entries.map(|entry| entry.path()).collect();
    apps.sort();
    for place in std::iter::once(root.join(PROJECT_FOLDER)).chain(apps) {
        if !places.contains(&place) {
            places.push(place);
        }
    }
    places
}

/// The package `name` as `place` has it; `None` when it has none.
fn installed(place: &Path, name: &str, root: &Path) -> Option<Installed> {
    let package = place.join("node_modules").join(name);
    let manifest = fs::read_to_string(package.join("package.json")).ok()?;
    let manifest: Manifest = serde_json::from_str(&manifest).ok()?;
    let named = place.strip_prefix(root).unwrap_or(place);
    let named = if named == Path::new("") { place } else { named };
    Some(Installed {
        version: manifest.version,
        place: named.display().to_string(),
        pages: pages(&package.join("docs")),
    })
}

/// Each Markdown file of `folder`, a page named as its file.
fn pages(folder: &Path) -> Vec<Page> {
    let entries = fs::read_dir(folder).into_iter().flatten().flatten();
    entries
        .filter_map(|entry| {
            let path = entry.path();
            let markdown = path.extension().is_some_and(|extension| extension == "md");
            let name = path.file_stem()?.to_str()?.to_owned();
            let text = fs::read_to_string(&path).ok().filter(|_| markdown)?;
            Some(Page { name, text })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A project in a scratch folder, with each `(place, package, version, pages)` installed.
    fn project(test: &str, packages: &[(&str, &str, &str, &[&str])]) -> PathBuf {
        let root = std::env::temp_dir().join(format!("aikuora-docs-{test}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&root);
        for (place, name, version, pages) in packages {
            let docs = root
                .join(place)
                .join("node_modules")
                .join(name)
                .join("docs");
            fs::create_dir_all(&docs).unwrap();
            let manifest = format!(r#"{{"name": "{name}", "version": "{version}"}}"#);
            fs::write(docs.join("../package.json"), manifest).unwrap();
            for page in *pages {
                fs::write(
                    docs.join(format!("{page}.md")),
                    format!("# {page} {version}?\n"),
                )
                .unwrap();
            }
        }
        fs::create_dir_all(root.join("aikuora")).unwrap();
        fs::write(root.join("aikuora/package.json"), "{}").unwrap();
        root
    }

    #[test]
    fn the_pages_are_those_of_the_version_the_project_has() {
        for version in ["0.1.1", "0.2.0"] {
            let root = project(
                "version",
                &[("aikuora", "@aikuora/sdk", version, &["project"])],
            );
            for folder in [root.clone(), root.join("aikuora"), root.join("apps/web")] {
                let page = guide(&folder).page("project").unwrap();
                assert_eq!(
                    page,
                    format!("@aikuora/sdk {version}, in aikuora\n\n# project {version}?\n")
                );
            }
            fs::remove_dir_all(root).unwrap();
        }
    }

    #[test]
    fn an_apps_folder_reads_its_own_version_first() {
        let client = "@aikuora/client";
        let root = project(
            "apps",
            &[
                ("apps/a", client, "0.1.0", &["app"]),
                ("apps/b", client, "0.2.0", &["app"]),
            ],
        );
        let first = |folder: &Path| guide(folder).page("app").unwrap();
        assert!(first(&root).starts_with("@aikuora/client 0.1.0, in apps/a"));
        assert!(first(&root.join("apps/b")).starts_with("@aikuora/client 0.2.0, in apps/b"));
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn outside_a_project_only_the_commands_pages_are_there() {
        let folder = std::env::temp_dir().join(format!("aikuora-docs-none-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        let guide = guide(&folder);
        assert!(guide.page("start").is_ok());
        assert!(guide.page("project").is_err());
        fs::remove_dir_all(folder).unwrap();
    }
}
