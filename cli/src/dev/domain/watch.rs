//! When a save is deployed: once the project's files differ from those last deployed and have stopped
//! changing, so an editor that writes several files at once makes one version.

use std::collections::BTreeMap;
use std::path::PathBuf;

/// Every file of the project, with when it last changed, in nanoseconds since 1970, and its size.
pub type Files = BTreeMap<PathBuf, (u128, u64)>;

/// The files last deployed, and those last seen.
#[derive(Debug, Default)]
pub struct Watch {
    deployed: Files,
    seen: Files,
}

impl Watch {
    /// A deploy starts from `files`.
    pub fn deployed(&mut self, files: Files) {
        self.seen.clone_from(&files);
        self.deployed = files;
    }

    /// The install of that deploy left `files` as they are, before the build read them.
    pub fn installed(&mut self, files: Files) {
        self.seen.extend(files.clone());
        self.deployed.extend(files);
    }

    /// Whether `files`, seen now, must be deployed.
    pub fn saved(&mut self, files: Files) -> bool {
        let settled = files == self.seen;
        self.seen = files;
        settled && self.seen != self.deployed
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn files(changed: u128) -> Files {
        [(PathBuf::from("index.ts"), (changed, 10))].into()
    }

    #[test]
    fn a_save_is_deployed_once_and_only_when_the_files_settled() {
        let mut watch = Watch::default();
        watch.deployed(files(1));
        assert!(!watch.saved(files(1)), "nothing changed");
        assert!(!watch.saved(files(2)), "still changing");
        assert!(!watch.saved(files(3)), "still changing");
        assert!(watch.saved(files(3)));
        watch.deployed(files(3));
        assert!(!watch.saved(files(3)), "deployed already");
        assert!(!watch.saved(Files::new()), "a file was removed");
        assert!(watch.saved(Files::new()));
    }

    #[test]
    fn what_an_install_writes_is_no_save_and_what_a_person_writes_after_is_one() {
        let settings = |changed| Files::from([(PathBuf::from("settings.yaml"), (changed, 10))]);
        let with = |changed| {
            files(1)
                .into_iter()
                .chain(settings(changed))
                .collect::<Files>()
        };
        let mut watch = Watch::default();
        watch.deployed(files(1));
        watch.installed(settings(2));
        assert!(!watch.saved(with(2)));
        assert!(!watch.saved(with(2)), "the install wrote it");
        assert!(!watch.saved(with(3)), "still changing");
        assert!(watch.saved(with(3)), "a person wrote it");
    }
}
