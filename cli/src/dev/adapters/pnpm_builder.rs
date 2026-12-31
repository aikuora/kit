//! pnpm, which tells how its install left its settings when it wrote in them, so that is not taken
//! for a save. What a person saves there meanwhile still is. It tells too what the bundle declares: a
//! build whose manifest cannot be read fails, so no version is made of which that is not known.

use std::path::Path;
use std::sync::OnceLock;

use super::super::domain::{Declared, Files};
use super::files::state;
use super::manifest::{ManifestError, declared};
use crate::deploy::{BUNDLE, BuildFailure, Builder, Pnpm};

const SETTINGS: &str = "pnpm-workspace.yaml";
/// The setting an install adds to: the packages of less than a day that it took.
const TAKEN: &str = "minimumReleaseAgeExclude:";

pub struct PnpmBuilder<'a> {
    pub pnpm: Pnpm,
    pub installed: &'a OnceLock<Files>,
    pub declares: &'a OnceLock<Result<Declared, ManifestError>>,
}

impl Builder for PnpmBuilder<'_> {
    async fn available(&self) -> bool {
        self.pnpm.available().await
    }

    async fn install(&self, folder: &Path) -> Result<(), BuildFailure> {
        let settings = folder.join(SETTINGS);
        let before = read(&settings);
        let done = self.pnpm.install(folder).await;
        // Its state first: a save between the two is then seen as one.
        let left = std::fs::metadata(&settings).ok().map(|file| state(&file));
        if let (Ok(()), Some(left)) = (&done, left)
            && a_persons(&before) == a_persons(&read(&settings))
        {
            self.installed.get_or_init(|| [(settings, left)].into());
        }
        done
    }

    async fn build(&self, folder: &Path) -> Result<(), BuildFailure> {
        self.pnpm.build(folder).await?;
        let bundle = folder.join(BUNDLE);
        // The deploy says why there is none.
        if !bundle.is_file() {
            return Ok(());
        }
        let read = declared(&bundle).await;
        let failed = read.as_ref().err().map(|error| BuildFailure {
            why: error.to_string(),
            said: String::new(),
        });
        self.declares.get_or_init(|| read);
        failed.map_or(Ok(()), Err)
    }
}

/// The settings, or none when there is no such file yet.
fn read(settings: &Path) -> String {
    std::fs::read_to_string(settings).unwrap_or_default()
}

/// The lines of `settings` that no install writes.
fn a_persons(settings: &str) -> Vec<&str> {
    let mut taken = false;
    let lines = settings.lines().filter(|line| {
        taken = line.starts_with(TAKEN) || taken && line.starts_with([' ', '-']);
        !taken && !line.is_empty()
    });
    lines.collect()
}

#[cfg(test)]
mod tests {
    use std::os::unix::fs::PermissionsExt;
    use std::path::PathBuf;

    use super::super::files::files;
    use super::*;
    use crate::dev::domain::Watch;

    const OWN: &str = "# Ours\noverrides:\n  zod: 4.6.7\n";
    const TAKES: &str = "minimumReleaseAgeExclude:\n  - '@aikuora/sdk@0.2.0'\n";

    /// A project whose settings are `OWN`, and a pnpm whose install leaves them as `left`.
    fn project(name: &str, left: &str) -> (PathBuf, Pnpm) {
        let of = format!("aikuora-dev-{name}-{}", std::process::id());
        let folder = std::env::temp_dir().join(of);
        let project = folder.join("aikuora");
        std::fs::create_dir_all(&project).unwrap();
        std::fs::write(project.join(SETTINGS), OWN).unwrap();
        std::fs::write(folder.join("left"), left).unwrap();
        let program = folder.join("pnpm.sh");
        std::fs::write(&program, "#!/bin/sh\ncat ../left > pnpm-workspace.yaml\n").unwrap();
        std::fs::set_permissions(&program, PermissionsExt::from_mode(0o755)).unwrap();
        let pnpm = Pnpm::new(program).quiet(folder.join("dev.log"));
        (project, pnpm)
    }

    /// The watch of `project` once `pnpm` installed it.
    async fn watched(project: &Path, pnpm: Pnpm) -> Watch {
        let mut watch = Watch::default();
        watch.deployed(files(project));
        let installed = OnceLock::new();
        let builder = PnpmBuilder {
            pnpm,
            installed: &installed,
            declares: &OnceLock::new(),
        };
        builder.install(project).await.unwrap();
        watch.installed(installed.into_inner().unwrap_or_default());
        watch
    }

    /// Whether what `project` has now is deployed, once it settled.
    fn saved(watch: &mut Watch, project: &Path) -> bool {
        watch.saved(files(project)) || watch.saved(files(project))
    }

    #[tokio::test]
    async fn what_an_install_takes_is_no_save_and_what_a_person_writes_after_is() {
        let (project, pnpm) = project("takes", &format!("{TAKES}{OWN}"));
        let mut watch = watched(&project, pnpm).await;
        assert!(!saved(&mut watch, &project));
        std::fs::write(project.join(SETTINGS), TAKES).unwrap();
        assert!(saved(&mut watch, &project));
        std::fs::remove_dir_all(project.parent().unwrap()).unwrap();
    }

    #[tokio::test]
    async fn what_a_person_writes_during_an_install_is_a_save() {
        let (project, pnpm) = project("meanwhile", &format!("{TAKES}{OWN}  vite: 8.4.2\n"));
        let mut watch = watched(&project, pnpm).await;
        assert!(saved(&mut watch, &project));
        std::fs::remove_dir_all(project.parent().unwrap()).unwrap();
    }

    #[test]
    fn only_the_packages_an_install_took_are_left_out() {
        let more = format!("{TAKES}- 'other@1.0.0'\n\n{OWN}");
        assert_eq!(a_persons(&more), a_persons(OWN));
        assert_eq!(a_persons(TAKES), a_persons(""));
        assert_ne!(a_persons(OWN), a_persons(""));
    }
}
