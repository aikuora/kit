use std::cell::RefCell;
use std::collections::BTreeMap;
use std::path::PathBuf;

use std::future::{Future, ready};

use super::*;
use crate::session::{Address, Credential};

const ID: &str = "0b0e7f4e-7c55-4c4e-9d55-6b1d2f0c9a01";

/// What the fakes were asked, in order.
type Journal = RefCell<Vec<String>>;

struct FakeBuilder<'a> {
    journal: &'a Journal,
    available: bool,
    install: Result<(), BuildFailure>,
}

impl Builder for FakeBuilder<'_> {
    fn available(&self) -> impl Future<Output = bool> {
        ready({ self.available })
    }

    fn install(&self, folder: &Path) -> impl Future<Output = Result<(), BuildFailure>> {
        ready({
            self.journal
                .borrow_mut()
                .push(format!("install {}", folder.display()));
            self.install.clone()
        })
    }

    fn build(&self, folder: &Path) -> impl Future<Output = Result<(), BuildFailure>> {
        ready({
            self.journal
                .borrow_mut()
                .push(format!("build {}", folder.display()));
            Ok(())
        })
    }
}

struct FakePlatform<'a> {
    journal: &'a Journal,
    /// The states the version reads as, one per read, the last one repeated.
    states: RefCell<Vec<State>>,
    /// The number of the last version it has.
    newest: u32,
    /// What it answers of one it does not have.
    of_none: u16,
}

impl Platform for FakePlatform<'_> {
    fn deploy_credential(
        &self,
        session: &Session,
        project: &str,
    ) -> impl Future<Output = Result<Credential, PlatformError>> {
        ready({
            let operator = session.credential.expose();
            self.journal
                .borrow_mut()
                .push(format!("credential {project} as {operator}"));
            Ok(Credential::parse("deploy-secret").unwrap())
        })
    }

    fn upload(
        &self,
        credential: &Credential,
        project: &str,
        bundle: String,
    ) -> impl Future<Output = Result<u32, PlatformError>> {
        ready({
            let deploy = credential.expose();
            self.journal
                .borrow_mut()
                .push(format!("upload {bundle} to {project} as {deploy}"));
            Ok(7)
        })
    }

    fn version(
        &self,
        _credential: &Credential,
        _project: &str,
        number: u32,
    ) -> impl Future<Output = Result<Version, PlatformError>> {
        let journal = self.journal;
        journal.borrow_mut().push(format!("read {number}"));
        if number > self.newest {
            return ready(Err(PlatformError::Refused {
                status: self.of_none,
                message: String::new(),
            }));
        }
        ready({
            let mut states = self.states.borrow_mut();
            let state = if states.len() > 1 {
                states.remove(0)
            } else {
                states[0]
            };
            Ok(Version {
                number,
                state,
                refusal: None,
                changes: Vec::new(),
                project_admins: 1,
                model_providers: Vec::new(),
            })
        })
    }
}

struct Files(BTreeMap<PathBuf, String>);

impl crate::projects::Files for Files {
    fn read(&self, path: &Path) -> Result<Option<String>, PortError> {
        Ok(self.0.get(path).cloned())
    }

    fn write(&self, _path: &Path, _text: &str) -> Result<(), PortError> {
        Ok(())
    }
}

struct Counted<'a>(&'a Journal);

impl Pause for Counted<'_> {
    fn pause(&self) -> impl Future<Output = ()> {
        self.0.borrow_mut().push("pause".to_owned());
        ready(())
    }
}

fn project_files(bundle: Option<&str>) -> Files {
    let mut held = BTreeMap::from([
        (PathBuf::from("aikuora/package.json"), "{}".to_owned()),
        (
            PathBuf::from("aikuora/.aikuora/project.json"),
            format!(r#"{{"projects": {{"http://127.0.0.1:8080": "{ID}"}}}}"#),
        ),
    ]);
    if let Some(bundle) = bundle {
        held.insert(
            PathBuf::from("aikuora/.aikuora/build/project.js"),
            bundle.to_owned(),
        );
    }
    Files(held)
}

fn ports(
    journal: &Journal,
    files: Files,
    states: Vec<State>,
) -> Ports<FakeBuilder<'_>, FakePlatform<'_>, Files, Counted<'_>> {
    Ports {
        builder: FakeBuilder {
            journal,
            available: true,
            install: Ok(()),
        },
        platform: FakePlatform {
            journal,
            states: RefCell::new(states),
            newest: 7,
            of_none: NOT_FOUND,
        },
        files,
        pause: Counted(journal),
    }
}

fn session() -> Session {
    Session {
        address: Address::parse("http://127.0.0.1:8080").unwrap(),
        credential: Credential::parse("operator-secret").unwrap(),
    }
}

async fn run(
    ports: &Ports<FakeBuilder<'_>, FakePlatform<'_>, Files, Counted<'_>>,
    project: Option<&str>,
) -> Result<Version, DeployError> {
    after(ports, project, None)
        .await
        .map(|(version, _)| version)
}

/// A deploy that may go on with `last`.
async fn after(
    ports: &Ports<FakeBuilder<'_>, FakePlatform<'_>, Files, Counted<'_>>,
    project: Option<&str>,
    last: Option<&Built>,
) -> Result<(Version, Built), DeployError> {
    let session = session();
    let target = Target {
        folder: Path::new("aikuora"),
        session: &session,
        project,
        last,
    };
    deploy(ports, &target).await
}

/// How many bundles were uploaded.
fn uploads(journal: &Journal) -> usize {
    let journal = journal.borrow();
    let uploads = journal.iter().filter(|each| each.starts_with("upload"));
    uploads.count()
}

#[tokio::test]
async fn a_bundle_that_did_not_change_makes_no_version() {
    let journal = Journal::default();
    let of = |bundle, states| ports(&journal, project_files(Some(bundle)), states);
    let first = of("bundle", vec![State::Active]);
    let (_, built) = after(&first, None, None).await.unwrap();
    assert_eq!((built.version, uploads(&journal)), (7, 1));

    let (version, again) = after(&first, None, Some(&built)).await.unwrap();
    assert_eq!((version.number, version.state), (7, State::Active));
    assert_eq!((&again, uploads(&journal)), (&built, 1));

    let changed = of("another bundle", vec![State::Active]);
    let (_, changed) = after(&changed, None, Some(&built)).await.unwrap();
    assert_ne!(changed.bundle, built.bundle);
    assert_eq!(uploads(&journal), 2);
}

#[tokio::test]
async fn a_version_is_made_again_when_the_last_is_not_the_one_that_runs() {
    let journal = Journal::default();
    let bundle = || project_files(Some("bundle"));
    let first = ports(&journal, bundle(), vec![State::Active]);
    let (_, built) = after(&first, None, None).await.unwrap();

    let mut later = ports(&journal, bundle(), vec![State::Active]);
    later.platform.newest = 8;
    after(&later, None, Some(&built)).await.unwrap();
    assert_eq!(uploads(&journal), 2, "a later version may run");

    let refused = ports(&journal, bundle(), vec![State::Refused, State::Active]);
    after(&refused, None, Some(&built)).await.unwrap();
    assert_eq!(uploads(&journal), 3, "the last one was refused");

    let mut silent = ports(&journal, bundle(), vec![State::Active]);
    silent.platform.of_none = FAILED;
    after(&silent, None, Some(&built)).await.unwrap();
    assert_eq!(
        uploads(&journal),
        4,
        "whether there is a later one is not said"
    );

    let gone = Built {
        version: 9,
        ..built
    };
    after(&first, None, Some(&gone)).await.unwrap();
    assert_eq!(uploads(&journal), 5, "the engine has no such version");
}

#[tokio::test]
async fn a_deploy_builds_uploads_and_waits_until_the_version_is_built() {
    let journal = Journal::default();
    let ports = ports(
        &journal,
        project_files(Some("bundle")),
        vec![State::Building, State::Building, State::Active],
    );
    let version = run(&ports, None).await.unwrap();
    assert_eq!((version.number, version.state), (7, State::Active));
    assert_eq!(
        *journal.borrow(),
        [
            "install aikuora",
            "build aikuora",
            &format!("credential {ID} as operator-secret"),
            &format!("upload bundle to {ID} as deploy-secret"),
            "read 7",
            "pause",
            "read 7",
            "pause",
            "read 7",
        ]
    );
}

#[tokio::test]
async fn a_refused_version_is_the_answer_too() {
    let journal = Journal::default();
    let ports = ports(
        &journal,
        project_files(Some("bundle")),
        vec![State::Refused],
    );
    assert_eq!(run(&ports, None).await.unwrap().state, State::Refused);
}

#[tokio::test]
async fn nothing_is_built_without_a_project_or_pnpm() {
    let journal = Journal::default();
    let mut lost = project_files(Some("bundle"));
    lost.0.remove(Path::new("aikuora/.aikuora/project.json"));
    let ports_without_file = ports(&journal, lost, vec![State::Active]);
    let missing = run(&ports_without_file, None).await.unwrap_err();
    assert!(
        matches!(
            missing,
            DeployError::Projects(ProjectsError::NoProject { .. })
        ),
        "{missing}"
    );
    let mut no_pnpm = ports(&journal, project_files(Some("bundle")), vec![State::Active]);
    no_pnpm.builder.available = false;
    assert_eq!(run(&no_pnpm, None).await, Err(DeployError::NoPnpm));
    let mut no_package = project_files(Some("bundle"));
    no_package.0.remove(Path::new("aikuora/package.json"));
    let not_a_project = run(&ports(&journal, no_package, vec![State::Active]), None).await;
    assert!(matches!(not_a_project, Err(DeployError::NotAProject(_))));
    assert_eq!(*journal.borrow(), Vec::<String>::new());
}

#[tokio::test]
async fn a_failed_install_stops_with_one_line_of_context() {
    let journal = Journal::default();
    let mut ports = ports(&journal, project_files(Some("bundle")), vec![State::Active]);
    for (said, line) in [
        (
            "[ERR_PNPM_NO_LOCKFILE] No lockfile\n",
            "pnpm install failed (exit status: 1): ERR_PNPM_NO_LOCKFILE: No lockfile; its output is above",
        ),
        (
            "killed\n",
            "pnpm install failed (exit status: 1); its output is above",
        ),
    ] {
        ports.builder.install = Err(BuildFailure {
            why: "exit status: 1".to_owned(),
            said: said.to_owned(),
        });
        let error = run(&ports, None).await.unwrap_err();
        assert_eq!(error.to_string(), line);
        assert_eq!(error.output(), said);
    }
    assert_eq!(*journal.borrow(), ["install aikuora", "install aikuora"]);
}

#[tokio::test]
async fn a_missing_or_oversized_bundle_is_not_uploaded() {
    let journal = Journal::default();
    let missing = run(
        &ports(&journal, project_files(None), vec![State::Active]),
        None,
    )
    .await;
    assert!(matches!(missing, Err(DeployError::NoBundle(_))));
    let huge = "x".repeat(BUNDLE_MAX_BYTES + 1);
    let oversized = run(
        &ports(&journal, project_files(Some(&huge)), vec![State::Active]),
        None,
    )
    .await;
    assert_eq!(oversized, Err(DeployError::TooLarge(BUNDLE_MAX_BYTES + 1)));
    assert!(
        !journal
            .borrow()
            .iter()
            .any(|each| each.starts_with("upload"))
    );
}

#[tokio::test]
async fn a_chosen_project_is_deployed_and_a_version_that_never_builds_is_given_up() {
    let journal = Journal::default();
    let other = "5d0c7a52-8e1f-4b3a-9c6d-2e7f1a0b3c94";
    let ports = ports(&journal, project_files(Some("b")), vec![State::Building]);
    assert_eq!(
        run(&ports, Some(other)).await,
        Err(DeployError::Unsure {
            version: Some(7),
            error: Box::new(DeployError::StillBuilding(7))
        })
    );
    assert!(
        journal
            .borrow()
            .contains(&format!("upload b to {other} as deploy-secret"))
    );
    let reads = journal
        .borrow()
        .iter()
        .filter(|each| each.starts_with("read"))
        .count();
    assert_eq!(reads, usize::try_from(POLLS).unwrap());
}
