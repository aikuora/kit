//! Each command: the adapters it needs, its use case, and the text it prints.

use std::path::Path;
use std::time::Duration;

use link::Link;

use crate::deploy::{self, PlatformApi, Pnpm, Sleep};
use crate::dev;
use crate::docs;
use crate::projects::{self, HpkeSealer, LocalFiles, NewProject, OperationApi, TerminalSecrets};
use crate::session::{self, ConfigFolder, Session, SystemKeychain, TerminalPrompt};
use crate::templates::{
    self, GitHubArchive, LocalFolder, Outcome, Pick, TemplateName, TerminalChoose,
};
use crate::traces::{self, SessionId};

/// The folder whose project file names the project when `--project` does not.
const PROJECT_FOLDER: &str = "aikuora";

/// The pause between reads of a version that builds.
const POLL: Duration = Duration::from_secs(1);

/// What a command prints, and whether it succeeded.
pub struct Done {
    pub text: String,
    pub success: bool,
}

impl Done {
    fn success(text: String) -> Self {
        Self {
            text,
            success: true,
        }
    }
}

/// Copies a template into `folder`'s new `aikuora/`, or lists them all: the default one unless
/// `chosen`, and then the one `named`, or the one picked from the list.
pub async fn init(folder: &Path, chosen: bool, named: Option<&str>) -> anyhow::Result<Done> {
    let pick = match named {
        Some(name) => Pick::Named(TemplateName::parse(name)?),
        None if chosen => Pick::Ask,
        None => Pick::Default,
    };
    let ports = templates::Ports {
        templates: GitHubArchive::new(Link::new(templates::BASE)?),
        choose: TerminalChoose,
        folder: LocalFolder,
    };
    let text = match templates::init(&ports, folder, &pick).await? {
        Outcome::Created {
            template,
            files,
            pointed,
        } => templates::created(folder, &template, &files, pointed),
        Outcome::Listed(found) => templates::list(&found),
    };
    Ok(Done::success(text))
}

pub fn login(address: &str) -> anyhow::Result<Done> {
    let keychain = SystemKeychain::new()?;
    let choice = ConfigFolder::from_environment()?;
    let address = session::login(&keychain, &choice, &TerminalPrompt, address)?;
    Ok(Done::success(format!(
        "Signed in to {address} as its operator; later commands use this platform.\n"
    )))
}

pub fn logout(address: &str) -> anyhow::Result<Done> {
    let keychain = SystemKeychain::new()?;
    let (address, forgotten) = session::logout(&keychain, address)?;
    Ok(Done::success(if forgotten {
        format!("Forgot the operator credential of {address}.\n")
    } else {
        format!("No operator credential of {address} was kept.\n")
    }))
}

fn signed_in(platform: Option<&str>) -> anyhow::Result<(Session, Link)> {
    let keychain = SystemKeychain::new()?;
    let choice = ConfigFolder::from_environment()?;
    let session = session::session(&keychain, &choice, platform)?;
    let link = Link::new(session.address.as_str())?;
    Ok((session, link))
}

/// Creates a project trusting each issuer with the client id that follows it, given with their
/// positions among the arguments.
pub async fn create_project(
    name: &str,
    issuers: &[(usize, String)],
    client_ids: &[(usize, String)],
    platform: Option<&str>,
) -> anyhow::Result<Done> {
    let project = NewProject::parse(name, &projects::pair(issuers, client_ids)?)?;
    let (session, link) = signed_in(platform)?;
    let ports = projects::Ports {
        operation: OperationApi::new(link),
        files: LocalFiles,
        secrets: TerminalSecrets,
        sealer: HpkeSealer,
    };
    let made = projects::create(&ports, &session, &project, Path::new("aikuora")).await?;
    Ok(Done::success(format!(
        "Project {} created on {}; its id is in {}.\n\
         Each provider's client secret is stored, sealed so only the platform's credential store opens it.\n\
         Its first project admin signs in with this invitation through a governance client, shown only now:\n  {}\n",
        made.id,
        session.address,
        made.file.display(),
        made.invitation
    )))
}

pub async fn deploy(
    folder: &Path,
    platform: Option<&str>,
    project: Option<&str>,
) -> anyhow::Result<Done> {
    let (session, link) = signed_in(platform)?;
    let ports = deploy::Ports {
        builder: Pnpm::new("pnpm"),
        platform: PlatformApi::new(link),
        files: LocalFiles,
        pause: Sleep(POLL),
    };
    let target = deploy::Target {
        folder,
        session: &session,
        project,
        last: None,
    };
    let (version, _) = deploy::deploy(&ports, &target).await?;
    Ok(Done {
        text: deploy::answer(&version),
        success: deploy::runs(&version),
    })
}

/// Runs the project in the current folder on this machine until it is stopped, or removes its engine.
/// `stdio` is for a program that runs this command and speaks for the person.
pub async fn dev((reset, stdio): (bool, bool), connect: &[String]) -> anyhow::Result<Done> {
    if reset {
        dev::reset(Path::new(PROJECT_FOLDER)).await?;
        return Ok(Done::success(
            "Removed this project's local engine, with its data and its keys. Your code is as it was.\n".to_owned(),
        ));
    }
    let given = connect.iter().map(|text| dev::Origin::given(text));
    let given = given.collect::<Result<_, _>>()?;
    let project = Path::new(PROJECT_FOLDER);
    if stdio {
        dev::dev_for_application(project, given).await?;
    } else {
        dev::dev(project, given).await?;
    }
    Ok(Done::success(String::new()))
}

/// Lets the developer's own app at `address` talk to the project that runs here.
pub async fn add_app(address: &str) -> anyhow::Result<Done> {
    let file = dev::add_app(Path::new(PROJECT_FOLDER), address).await?;
    Ok(Done::success(format!(
        "The app at {address} may sign you in and talk to your agents. Its settings are in\n  {}\n\
         They hold its secrets: start it with them, as with node --env-file, and keep them out of its \
         code. A sign-in comes back to {}/callback.\n",
        file.display(),
        address.trim_end_matches('/')
    )))
}

/// Sets the real key of a connector, or of a kind of model provider, in the engine that runs here.
pub async fn set_key(name: &str) -> anyhow::Result<Done> {
    let read = |name: &str| {
        projects::typed(&format!("Key of {name}"))?
            .ok_or_else(|| anyhow::anyhow!("no key was given on standard input"))
    };
    let reached = dev::set_key(Path::new(PROJECT_FOLDER), name, read).await?;
    Ok(Done::success(format!(
        "Set. From now on calls to {name} go to {reached} with this key, and may cost money.\n\
         The key is only in this project's local engine. Any program on this machine can sign in to that \
         engine as you and use it; aikuora dev --reset deletes it.\n"
    )))
}

/// Prints the guide's page `page`, or lists them all.
pub fn docs(page: Option<&str>) -> anyhow::Result<Done> {
    let guide = docs::guide(&std::env::current_dir()?);
    Ok(Done::success(match page {
        Some(page) => guide.page(page)?,
        None => guide.list(),
    }))
}

/// What reading traces takes: the operation API through `link`, and the project's files.
fn trace_ports(link: Link) -> traces::Ports<traces::OperationApi, LocalFiles> {
    traces::Ports {
        operation: traces::OperationApi::new(link),
        files: LocalFiles,
    }
}

pub async fn sessions(
    limit: Option<u8>,
    platform: Option<&str>,
    project: Option<&str>,
) -> anyhow::Result<Done> {
    let (session, link) = signed_in(platform)?;
    let target = traces::Target {
        folder: Path::new(PROJECT_FOLDER),
        session: &session,
        project,
    };
    let (project, read) = traces::sessions(&trace_ports(link), &target, limit).await?;
    Ok(Done::success(traces::listed(&project, &read.sessions)))
}

pub async fn trace(
    id: &str,
    platform: Option<&str>,
    project: Option<&str>,
) -> anyhow::Result<Done> {
    let id = SessionId::parse(id)?;
    let (session, link) = signed_in(platform)?;
    let target = traces::Target {
        folder: Path::new(PROJECT_FOLDER),
        session: &session,
        project,
    };
    let trace = traces::trace(&trace_ports(link), &target, &id).await?;
    Ok(Done::success(traces::traced(&trace)))
}
