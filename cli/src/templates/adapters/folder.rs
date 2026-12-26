//! The builder's folder on disk, which a template's folders go in.

use std::fs::OpenOptions;
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};

use super::super::domain::TemplateFile;
use super::super::ports::{Folder, PortError};

pub struct LocalFolder;

impl LocalFolder {
    fn write(folder: &Path, files: &[TemplateFile]) -> std::io::Result<()> {
        for file in files {
            let path = file
                .path
                .names()
                .iter()
                .fold(folder.to_owned(), |path, name| path.join(name));
            if let Some(parent) = path.parent() {
                std::fs::create_dir_all(parent)?;
            }
            std::fs::write(&path, &file.bytes)?;
        }
        Ok(())
    }
}

impl Folder for LocalFolder {
    fn exists(&self, path: &Path) -> Result<bool, PortError> {
        match std::fs::symlink_metadata(path) {
            Ok(_) => Ok(true),
            Err(error) if error.kind() == ErrorKind::NotFound => Ok(false),
            Err(error) => Err(PortError(format!("{}: {error}", path.display()))),
        }
    }

    fn create(
        &self,
        folder: &Path,
        made: &[PathBuf],
        files: &[TemplateFile],
    ) -> Result<(), PortError> {
        std::fs::create_dir_all(folder).map_err(|error| failed(folder, &error))?;
        for (index, path) in made.iter().enumerate() {
            // `create_dir` refuses a folder that appeared since it was checked, so nothing in it is
            // ever overwritten; only those made before it are removed.
            if let Err(error) = std::fs::create_dir(path) {
                return Err(undone(&made[..index], failed(path, &error)));
            }
        }
        Self::write(folder, files).map_err(|error| undone(made, failed(folder, &error)))
    }

    fn add(&self, path: &Path, text: &str) -> Result<bool, PortError> {
        let new = OpenOptions::new().write(true).create_new(true).open(path);
        match new.and_then(|mut file| file.write_all(text.as_bytes())) {
            Ok(()) => Ok(true),
            Err(error) if error.kind() == ErrorKind::AlreadyExists => Ok(false),
            Err(error) => Err(failed(path, &error)),
        }
    }
}

fn failed(path: &Path, error: &std::io::Error) -> PortError {
    if error.kind() == ErrorKind::AlreadyExists {
        PortError(format!("{} already exists", path.display()))
    } else {
        PortError(format!("{}: {error}", path.display()))
    }
}

/// Removes the folders this run made, and gives `reason`, with those that could not be removed.
fn undone(made: &[PathBuf], reason: PortError) -> PortError {
    made.iter()
        .fold(reason, |reason, path| match std::fs::remove_dir_all(path) {
            Ok(()) => reason,
            Err(left) => PortError(format!(
                "{reason}; {} could not be removed: {left}",
                path.display()
            )),
        })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::templates::domain::FilePath;

    fn scratch(test: &str) -> PathBuf {
        let folder =
            std::env::temp_dir().join(format!("aikuora-cli-{test}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&folder);
        folder
    }

    fn file(path: &str, text: &str) -> TemplateFile {
        TemplateFile {
            path: FilePath::parse(path).unwrap(),
            bytes: text.as_bytes().to_vec(),
        }
    }

    #[test]
    fn a_template_fills_its_folders_in_a_folder_made_for_it() {
        let scratch = scratch("folder-created");
        let folder = scratch.join("acme");
        let made = [folder.join("aikuora"), folder.join("apps")];
        assert_eq!(LocalFolder.exists(&made[0]), Ok(false));
        let files = [
            file("aikuora/tools/add-note.ts", "export {};"),
            file("apps/web/index.html", "<p>"),
        ];
        LocalFolder.create(&folder, &made, &files).unwrap();
        assert_eq!(LocalFolder.exists(&made[0]), Ok(true));
        let read = |path: &str| std::fs::read_to_string(folder.join(path)).unwrap();
        assert_eq!(read("aikuora/tools/add-note.ts"), "export {};");
        assert_eq!(read("apps/web/index.html"), "<p>");
        std::fs::remove_dir_all(scratch).unwrap();
    }

    #[test]
    fn a_file_is_added_once_and_never_over_another() {
        let folder = scratch("folder-added");
        std::fs::create_dir_all(&folder).unwrap();
        let path = folder.join("AGENTS.md");
        assert_eq!(LocalFolder.add(&path, "first"), Ok(true));
        assert_eq!(LocalFolder.add(&path, "second"), Ok(false));
        assert_eq!(std::fs::read_to_string(&path).unwrap(), "first");
        std::fs::remove_dir_all(folder).unwrap();
    }

    #[test]
    fn a_folder_that_exists_is_never_written_into_and_the_others_are_removed() {
        let folder = scratch("folder-existing");
        let made = [folder.join("aikuora"), folder.join("apps")];
        std::fs::create_dir_all(&made[1]).unwrap();
        std::fs::write(made[1].join("mine.ts"), "kept").unwrap();
        let files = [
            file("aikuora/index.ts", "new"),
            file("apps/mine.ts", "replaced"),
        ];
        let refused = LocalFolder.create(&folder, &made, &files);
        assert_eq!(
            refused,
            Err(PortError(format!("{} already exists", made[1].display())))
        );
        let kept = std::fs::read_to_string(made[1].join("mine.ts")).unwrap();
        assert_eq!(kept, "kept");
        assert_eq!(LocalFolder.exists(&made[0]), Ok(false));
        std::fs::remove_dir_all(folder).unwrap();
    }

    #[test]
    fn a_file_that_cannot_be_written_leaves_none_of_the_folders_behind() {
        let folder = scratch("folder-failed");
        let made = [folder.join("aikuora"), folder.join("apps")];
        let clashing = [
            file("aikuora/index.ts", "written"),
            file("apps/web", "a file"),
            file("apps/web/index.html", "below a file"),
        ];
        assert!(LocalFolder.create(&folder, &made, &clashing).is_err());
        for path in &made {
            assert_eq!(LocalFolder.exists(path), Ok(false));
        }
        std::fs::remove_dir_all(folder).unwrap();
    }
}
