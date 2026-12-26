//! The folder a local run keeps its files in, `aikuora/.aikuora/dev/`, readable only by its user and
//! ignored by git: what it remembers, the engine's Compose file and the installation's keys.

use std::fs::{self, File, OpenOptions, TryLockError};
use std::io::{ErrorKind, Write};
use std::net::TcpListener;
use std::path::{Path, PathBuf};

use serde::Serialize;
use serde::de::DeserializeOwned;

use super::super::domain::{Added, State};

/// The engine's own Compose file, which starts it from its published images.
const COMPOSE: &str = include_str!("../../../../contracts/engine/compose.yaml");
const ROOT: &str = ".aikuora/dev";
const LOCK: &str = "lock";
const STATE: &str = "state.json";
const ADDED: &str = "added.json";
/// The folder of each app's settings.
const APPS: &str = "apps";
/// The folder of what the project's own programs print.
const OUTPUT: &str = "output";
const PRIVATE_FOLDER: u32 = 0o700;
const PRIVATE_FILE: u32 = 0o600;

#[derive(Debug, thiserror::Error)]
pub enum FolderError {
    #[error("{} could not be written or read: {error}", path.display())]
    Unusable {
        path: PathBuf,
        error: std::io::Error,
    },
    #[error("{} is not what aikuora dev writes there: {error}", path.display())]
    Unreadable {
        path: PathBuf,
        error: serde_json::Error,
    },
    #[error(
        "aikuora dev does not run in this project: start it, then try again in another terminal"
    )]
    NotRunning,
    #[error("aikuora dev already runs in this project, in another terminal")]
    InUse,
    #[error("no two ports of this machine are free from {0} on")]
    NoPort(u16),
}

pub struct Folder {
    root: PathBuf,
    /// Locked while this run lasts, so no second one starts or removes the engine under it. The
    /// system lets go of it however the run ends. `None` beside that run.
    _held: Option<File>,
}

impl Folder {
    /// The folder of the project in `project`, made when missing, for one run at a time.
    pub fn open(project: &Path) -> Result<Self, FolderError> {
        let root = project.join(ROOT);
        let held = hold(&root).map_err(|error| match error {
            TryLockError::WouldBlock => FolderError::InUse,
            TryLockError::Error(error) => FolderError::Unusable {
                path: root.clone(),
                error,
            },
        })?;
        let folder = Self {
            root,
            _held: Some(held),
        };
        fs::create_dir_all(folder.secrets())
            .and_then(|()| fs::create_dir_all(folder.root.join(APPS)))
            .and_then(|()| fs::create_dir_all(folder.root.join(OUTPUT)))
            .and_then(|()| private(&folder.root, PRIVATE_FOLDER))
            .map_err(|error| folder.unusable("", error))?;
        folder.write(".gitignore", "*\n")?;
        folder.write("compose.yaml", COMPOSE)?;
        Ok(folder)
    }

    /// The folder of the project in `project`, beside the run that holds it.
    pub fn running(project: &Path) -> Result<Self, FolderError> {
        let root = project.join(ROOT);
        let lock = File::open(root.join(LOCK)).map_err(|_| FolderError::NotRunning)?;
        match lock.try_lock() {
            Err(TryLockError::WouldBlock) => Ok(Self { root, _held: None }),
            _ => Err(FolderError::NotRunning),
        }
    }

    pub fn compose(&self) -> PathBuf {
        self.root.join("compose.yaml")
    }

    pub fn secrets(&self) -> PathBuf {
        self.root.join("secrets")
    }

    /// Who the folder belongs to, as `<uid>:<gid>`: whoever runs the command.
    #[cfg(unix)]
    pub fn owner(&self) -> Result<String, FolderError> {
        use std::os::unix::fs::MetadataExt;
        let metadata = fs::metadata(&self.root).map_err(|error| self.unusable("", error))?;
        Ok(format!("{}:{}", metadata.uid(), metadata.gid()))
    }

    #[cfg(not(unix))]
    pub fn owner(&self) -> Result<String, FolderError> {
        Ok(String::new())
    }

    /// What the last run remembered, or `None` before the first.
    pub fn state(&self) -> Result<Option<State>, FolderError> {
        self.read(STATE)
    }

    pub fn remember(&self, state: &State) -> Result<(), FolderError> {
        self.keep(STATE, state)
    }

    /// What the developer added, nothing at first.
    pub fn added(&self) -> Result<Added, FolderError> {
        Ok(self.read(ADDED)?.unwrap_or_default())
    }

    pub fn add(&self, added: &Added) -> Result<(), FolderError> {
        self.keep(ADDED, added)
    }

    /// Writes the settings of the app `id`; the file they are in.
    pub fn keep_settings(&self, id: &str, text: &str) -> Result<PathBuf, FolderError> {
        let name = format!("{APPS}/{id}.env");
        self.write(&name, text)?;
        Ok(self.root.join(name))
    }

    /// The file what the program `name` prints goes to.
    pub fn output(&self, name: &str) -> PathBuf {
        self.root.join(OUTPUT).join(format!("{name}.log"))
    }

    /// The file of `name`'s output, empty and only this user's, to add to.
    pub fn start_output(&self, name: &str) -> Result<File, FolderError> {
        let path = self.output(name);
        let start = || {
            let mut options = OpenOptions::new();
            File::create(&path)?;
            private(&path, PRIVATE_FILE)?;
            options.append(true).open(&path)
        };
        start().map_err(|error| FolderError::Unusable {
            path: path.clone(),
            error,
        })
    }

    fn read<T: DeserializeOwned>(&self, name: &str) -> Result<Option<T>, FolderError> {
        let path = self.root.join(name);
        match fs::read_to_string(&path) {
            Ok(text) => serde_json::from_str(&text)
                .map(Some)
                .map_err(|error| FolderError::Unreadable { path, error }),
            Err(error) if error.kind() == ErrorKind::NotFound => Ok(None),
            Err(error) => Err(self.unusable(name, error)),
        }
    }

    fn keep<T: Serialize>(&self, name: &str, kept: &T) -> Result<(), FolderError> {
        let text = serde_json::to_string_pretty(kept).map_err(|error| FolderError::Unreadable {
            path: self.root.join(name),
            error,
        })?;
        self.write(name, &text)
    }

    /// Removes the folder with everything in it.
    pub fn remove(&self) -> Result<(), FolderError> {
        fs::remove_dir_all(&self.root).map_err(|error| self.unusable("", error))
    }

    /// Writes a file only this user reads, whole or not at all.
    fn write(&self, name: &str, text: &str) -> Result<(), FolderError> {
        let whole = self.root.join(format!("{name}.new"));
        let write = || {
            let mut options = OpenOptions::new();
            let mut file = options
                .write(true)
                .create(true)
                .truncate(true)
                .open(&whole)?;
            private(&whole, PRIVATE_FILE)?;
            file.write_all(text.as_bytes())?;
            fs::rename(&whole, self.root.join(name))
        };
        write().map_err(|error| self.unusable(name, error))
    }

    fn unusable(&self, name: &str, error: std::io::Error) -> FolderError {
        FolderError::Unusable {
            path: self.root.join(name),
            error,
        }
    }
}

fn hold(root: &Path) -> Result<File, TryLockError> {
    let lock = fs::create_dir_all(root).and_then(|()| File::create(root.join(LOCK)));
    let lock = lock.map_err(TryLockError::Error)?;
    lock.try_lock()?;
    Ok(lock)
}

#[cfg(unix)]
fn private(path: &Path, mode: u32) -> std::io::Result<()> {
    use std::os::unix::fs::PermissionsExt;
    fs::set_permissions(path, fs::Permissions::from_mode(mode))
}

#[cfg(not(unix))]
fn private(_: &Path, _: u32) -> std::io::Result<()> {
    Ok(())
}

/// Whether a run ever kept anything in the project in `project`.
pub fn exists(project: &Path) -> bool {
    project.join(ROOT).is_dir()
}

/// Whether nothing on this machine listens at `port`, on every address or on the loopback alone.
pub fn free(port: u16) -> bool {
    TcpListener::bind(("127.0.0.1", port)).is_ok() && TcpListener::bind(("0.0.0.0", port)).is_ok()
}

/// Two free ports, from `from` on.
pub fn two_ports(from: u16) -> Result<(u16, u16), FolderError> {
    let mut found = (from..u16::MAX).filter(|port| free(*port));
    match (found.next(), found.next()) {
        (Some(first), Some(second)) => Ok((first, second)),
        _ => Err(FolderError::NoPort(from)),
    }
}

#[cfg(all(test, unix))]
mod tests {
    use std::os::unix::fs::PermissionsExt;

    use super::*;

    #[test]
    fn what_a_run_remembers_is_its_users_alone_and_ignored_by_git() {
        let project =
            std::env::temp_dir().join(format!("aikuora-dev-folder-{}", std::process::id()));
        let folder = Folder::open(&project).unwrap();
        assert_eq!(folder.state().unwrap(), None);
        assert!(matches!(Folder::open(&project), Err(FolderError::InUse)));
        let beside = Folder::running(&project).unwrap();
        let settings = beside.keep_settings("app-one", "PORT=3000\n").unwrap();
        let state = State {
            operator: Some("made up".to_owned()),
            ..State::default()
        };
        folder.remember(&state).unwrap();
        assert_eq!(folder.state().unwrap(), Some(state));
        let mode = |path: PathBuf| fs::metadata(path).unwrap().permissions().mode() & 0o777;
        assert_eq!(mode(folder.root.join("state.json")), 0o600);
        assert_eq!(mode(settings), 0o600);
        assert_eq!(mode(folder.root.clone()), 0o700);
        assert_eq!(
            fs::read_to_string(folder.root.join(".gitignore")).unwrap(),
            "*\n"
        );
        folder.remove().unwrap();
        assert!(matches!(
            Folder::running(&project),
            Err(FolderError::NotRunning)
        ));
        assert!(!exists(&project) && project.join(".aikuora").is_dir());
        fs::remove_dir_all(project).unwrap();
    }

    #[test]
    fn a_port_in_use_is_passed_over() {
        let held = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let port = held.local_addr().unwrap().port();
        assert!(!free(port));
        let (first, second) = two_ports(port).unwrap();
        assert!(first > port && second > first);
    }
}
