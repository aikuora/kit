//! `aikuora`, the command line a builder starts, signs in, creates and deploys projects with, and
//! reads their agent sessions' traces with. Its modules are `templates`, `session`, `projects`,
//! `deploy`, `dev`, `docs`, `govern`, `talk` and `traces`; this file reads the arguments and runs one
//! command.

mod commands;
mod deploy;
mod dev;
mod docs;
mod govern;
#[cfg(test)]
mod guide;
mod platform;
mod projects;
mod session;
mod sign_in;
mod talk;
mod templates;
mod traces;

use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use clap::{ArgMatches, CommandFactory, FromArgMatches, Parser, Subcommand};

/// Deploys Aikuora Engine projects: the tools an AI can call and the connectors they call.
#[derive(Parser)]
#[command(name = "aikuora", version)]
struct Arguments {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Creates `aikuora/` in the current folder, or in FOLDER, from a template on `main` of
    /// `aikuora/kit`, with the template's `apps/` and `systems/` when it has them: the default
    /// template, or the one `--template` names or lets you pick.
    Init {
        folder: Option<PathBuf>,
        /// The template to copy. Without a name, it lists the templates to pick one with the
        /// arrow keys at a terminal, and elsewhere only prints them. The word after `-T` is a
        /// template's name, so FOLDER goes before it.
        #[arg(short = 'T', long, value_name = "NAME", num_args = 0..=1)]
        #[expect(
            clippy::option_option,
            reason = "clap tells `-T` alone from `-T NAME` this way"
        )]
        template: Option<Option<String>>,
    },
    /// Keeps a platform's operator credential in the system's keychain and makes it the platform
    /// later commands use. The credential comes from standard input, or a hidden prompt.
    Login {
        /// The platform's address, such as `https://aikuora.acme.example`.
        #[arg(long, value_name = "ADDRESS")]
        operator: String,
    },
    /// Removes a platform's operator credential from the system's keychain.
    Logout {
        /// The platform's address, as given to `aikuora login`.
        #[arg(long, value_name = "ADDRESS")]
        operator: String,
    },
    /// The projects of a platform.
    Projects {
        #[command(subcommand)]
        command: ProjectsCommand,
    },
    /// Builds the project in `aikuora/`, or in FOLDER, uploads it as a new version and shows what
    /// waits for a project admin.
    Deploy {
        folder: Option<PathBuf>,
        /// The platform to deploy to, instead of the one `aikuora login` chose.
        #[arg(long, value_name = "ADDRESS")]
        platform: Option<String>,
        /// The project's id, instead of the one in `aikuora/.aikuora/project.json`.
        #[arg(long, value_name = "ID")]
        project: Option<String>,
    },
    /// Runs the project in `aikuora/` on this machine: starts the engine in Docker, deploys, asks
    /// you to approve what the version may do, and lets you talk to its agents. Every save is
    /// deployed. Ctrl-C stops it and keeps its data.
    Dev {
        /// Removes this project's engine from this machine, with its data and its keys, and ends.
        #[arg(long, conflicts_with = "connect")]
        reset: bool,
        /// Sends a connector's calls to a server of yours on this machine, such as
        /// `crm=http://localhost:4000`. Repeat it for each connector.
        #[arg(long, value_name = "CONNECTOR=ADDRESS")]
        connect: Vec<String>,
        /// For a program that runs this command: what happens comes out as messages, one per line, and
        /// what the person does goes in as requests. `aikuora docs application` says how.
        #[arg(long, conflicts_with = "reset")]
        stdio: bool,
    },
    #[command(flatten)]
    Beside(BesideCommand),
    /// Lists the guide's pages, or prints PAGE: how to start, how to run a project, and, from the
    /// packages your project has installed, how to write it. It needs no network.
    Docs {
        /// The page to print, such as `start`.
        page: Option<String>,
    },
    /// Lists a project's newest agent sessions, newest first: each one's id, agent, state and
    /// when it was opened.
    Sessions {
        /// How many sessions to show, from 1 to 100; the platform shows 20 without it.
        #[arg(long, value_name = "COUNT", value_parser = clap::value_parser!(u8).range(1..=i64::from(traces::MOST_SESSIONS)))]
        limit: Option<u8>,
        /// The platform to ask, instead of the one `aikuora login` chose.
        #[arg(long, value_name = "ADDRESS")]
        platform: Option<String>,
        /// The project's id, instead of the one in `aikuora/.aikuora/project.json`.
        #[arg(long, value_name = "ID")]
        project: Option<String>,
    },
    /// Shows a session's trace: each turn's model steps and tool calls with their state, timings,
    /// provider, model, tokens, finish reason and error code, never what was written or read.
    Trace {
        /// The session's id, as `aikuora sessions` lists it.
        session: String,
        /// The platform to ask, instead of the one `aikuora login` chose.
        #[arg(long, value_name = "ADDRESS")]
        platform: Option<String>,
        /// The project's id, instead of the one in `aikuora/.aikuora/project.json`.
        #[arg(long, value_name = "ID")]
        project: Option<String>,
    },
}

#[derive(Subcommand)]
enum ProjectsCommand {
    /// Creates a project trusting each `--oidc` issuer with the `--client-id` that follows it,
    /// stores each provider's client secret sealed so only the platform's credential store opens
    /// it, prints the project's id and its first project admin's invitation, and writes the id to
    /// `aikuora/.aikuora/project.json`. Each client secret is read at a hidden prompt, or, when standard
    /// input is not a terminal, one per line in the order of the `--oidc` options.
    Create {
        name: String,
        /// An OIDC issuer the project trusts to sign its people in; give it once per issuer,
        /// each followed by its `--client-id`.
        #[arg(long = "oidc", value_name = "ISSUER", required = true)]
        oidc: Vec<String>,
        /// The platform's client id at the `--oidc` issuer just before it.
        #[arg(long = "client-id", value_name = "ID", required = true)]
        client_id: Vec<String>,
        /// The platform to create it on, instead of the one `aikuora login` chose.
        #[arg(long, value_name = "ADDRESS")]
        platform: Option<String>,
    },
}

/// The values of the option `id` of `aikuora projects create`, each with its position among the
/// arguments, so each `--oidc` is paired with the `--client-id` that follows it.
fn positioned(matches: &ArgMatches, id: &str, values: Vec<String>) -> Vec<(usize, String)> {
    let create = matches
        .subcommand_matches("projects")
        .and_then(|projects| projects.subcommand_matches("create"));
    let positions = create.and_then(|create| create.indices_of(id));
    positions.into_iter().flatten().zip(values).collect()
}

/// What is added, from another terminal, to a project that runs on this machine.
#[derive(Subcommand)]
enum BesideCommand {
    /// The apps that talk to the project `aikuora dev` runs.
    Apps {
        #[command(subcommand)]
        command: AppsCommand,
    },
    /// The real keys the project `aikuora dev` runs uses.
    Keys {
        #[command(subcommand)]
        command: KeysCommand,
    },
}

#[derive(Subcommand)]
enum AppsCommand {
    /// Lets an app of yours sign you in and talk to your agents, while `aikuora dev` runs, and writes
    /// the settings it needs to a file only you can read.
    Add {
        /// The app's address, such as `http://localhost:3000`.
        address: String,
    },
}

#[derive(Subcommand)]
enum KeysCommand {
    /// Sets the real key of a connector or a model provider, while `aikuora dev` runs: its calls then
    /// go to its real address. The key comes from standard input, or a hidden prompt.
    Set {
        /// The connector's name, or the kind of model provider: `anthropic` or `openai`.
        name: String,
    },
}

async fn beside(command: BesideCommand) -> anyhow::Result<commands::Done> {
    match command {
        BesideCommand::Apps {
            command: AppsCommand::Add { address },
        } => commands::add_app(&address).await,
        BesideCommand::Keys {
            command: KeysCommand::Set { name },
        } => commands::set_key(&name).await,
    }
}

/// Runs the command the arguments name.
async fn run(arguments: Arguments, matches: &ArgMatches) -> anyhow::Result<commands::Done> {
    match arguments.command {
        Command::Init { folder, template } => {
            let folder = folder.unwrap_or_else(|| PathBuf::from("."));
            let named = template.as_ref().and_then(Option::as_deref);
            commands::init(&folder, template.is_some(), named).await
        }
        Command::Login { operator } => commands::login(&operator),
        Command::Logout { operator } => commands::logout(&operator),
        Command::Projects {
            command:
                ProjectsCommand::Create {
                    name,
                    oidc,
                    client_id,
                    platform,
                },
        } => {
            let issuers = positioned(matches, "oidc", oidc);
            let client_ids = positioned(matches, "client_id", client_id);
            commands::create_project(&name, &issuers, &client_ids, platform.as_deref()).await
        }
        Command::Deploy {
            folder,
            platform,
            project,
        } => {
            let folder = folder.as_deref().unwrap_or(Path::new("aikuora"));
            commands::deploy(folder, platform.as_deref(), project.as_deref()).await
        }
        Command::Dev {
            reset,
            connect,
            stdio,
        } => commands::dev((reset, stdio), &connect).await,
        Command::Beside(command) => beside(command).await,
        Command::Docs { page } => commands::docs(page.as_deref()),
        Command::Sessions {
            limit,
            platform,
            project,
        } => commands::sessions(limit, platform.as_deref(), project.as_deref()).await,
        Command::Trace {
            session,
            platform,
            project,
        } => commands::trace(&session, platform.as_deref(), project.as_deref()).await,
    }
}

#[tokio::main]
async fn main() -> ExitCode {
    let matches = Arguments::command().get_matches();
    let arguments = Arguments::from_arg_matches(&matches).unwrap_or_else(|error| error.exit());
    let outcome = run(arguments, &matches).await;
    match outcome {
        Ok(commands::Done { text, success }) => {
            // With nothing to say, it does not wait for a program that never read what it was told.
            if !text.is_empty() {
                let _ = std::io::stdout().lock().write_all(text.as_bytes());
            }
            if success {
                ExitCode::SUCCESS
            } else {
                ExitCode::FAILURE
            }
        }
        Err(error) => {
            let _ = writeln!(std::io::stderr().lock(), "aikuora: {error}");
            ExitCode::FAILURE
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The issuers and client ids `aikuora projects create` was given, paired as the command pairs
    /// them.
    fn paired(arguments: &[&str]) -> Result<Vec<(String, String)>, String> {
        let words = ["aikuora", "projects", "create", "notes"]
            .iter()
            .chain(arguments);
        let matches = Arguments::command()
            .try_get_matches_from(words)
            .map_err(|error| error.to_string())?;
        let parsed = Arguments::from_arg_matches(&matches).map_err(|error| error.to_string())?;
        let Command::Projects {
            command: ProjectsCommand::Create {
                oidc, client_id, ..
            },
        } = parsed.command
        else {
            return Err("not `projects create`".to_owned());
        };
        let issuers = positioned(&matches, "oidc", oidc);
        let client_ids = positioned(&matches, "client_id", client_id);
        projects::pair(&issuers, &client_ids).map_err(|refusal| refusal.to_string())
    }

    #[test]
    fn each_oidc_takes_the_client_id_that_follows_it() {
        let given = [
            "--oidc",
            "https://a.example",
            "--client-id",
            "a-client",
            "--platform",
            "http://127.0.0.1:8080",
            "--oidc",
            "https://b.example",
            "--client-id",
            "b-client",
        ];
        let pairs = paired(&given).unwrap();
        assert_eq!(
            pairs,
            [
                ("https://a.example".to_owned(), "a-client".to_owned()),
                ("https://b.example".to_owned(), "b-client".to_owned()),
            ]
        );
    }

    #[test]
    fn options_out_of_their_pairs_are_refused() {
        for given in [
            &["--client-id", "a-client", "--oidc", "https://a.example"][..],
            &[
                "--oidc",
                "https://a.example",
                "--oidc",
                "https://b.example",
                "--client-id",
                "a-client",
                "--client-id",
                "b-client",
            ][..],
            &["--oidc", "https://a.example"][..],
        ] {
            assert!(paired(given).is_err(), "{given:?}");
        }
    }

    #[test]
    fn sessions_takes_a_limit_from_1_to_100() {
        let parsed = |limit: &str| {
            let words = ["aikuora", "sessions", "--limit", limit];
            Arguments::try_parse_from(words).map(|parsed| match parsed.command {
                Command::Sessions { limit, .. } => limit,
                _ => None,
            })
        };
        assert_eq!(parsed("1").unwrap(), Some(1));
        assert_eq!(parsed("100").unwrap(), Some(100));
        for refused in ["0", "101", "-1", "many"] {
            assert!(parsed(refused).is_err(), "{refused}");
        }
    }
}
