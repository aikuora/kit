//! What runs beside the engine while a local run lasts: the project's own test systems and apps, each
//! started with its settings, watched, and stopped with the run.

use super::adapters::compose;
use super::adapters::folder::two_ports;
use super::adapters::programs::{Change, Program, Start, found};
use super::domain::{News, Origin, ProgramState, TEST_KEY, first_port};
use super::front::Front;
use super::starting::{Local, Reached};

const APPS: &str = "apps";
const SYSTEMS: &str = "systems";
/// How many pieces of what a program printed are told at once.
const PIECES_AT_ONCE: usize = 16;
/// How many are told once it stopped, when there is no next time.
const PIECES_AT_THE_END: usize = 128;

#[derive(Default)]
pub struct Programs {
    running: Vec<Program>,
}

impl Programs {
    /// Starts the project's test systems and apps. One that cannot start is said and the run goes on.
    pub async fn start(&mut self, local: &mut Local, reached: &Reached, front: &mut Front) {
        let host = compose::this_machine().await;
        for name in found(&local.project_root().join(SYSTEMS)) {
            let started = self.system(local, &name, &host);
            say(front, &format!("{SYSTEMS}/{name}"), started);
        }
        for name in found(&local.project_root().join(APPS)) {
            let started = self.app(local, reached, &name).await;
            say(front, &format!("{APPS}/{name}"), started);
        }
    }

    /// A connector's test system, which takes the test key as the connector's.
    fn system(&mut self, local: &mut Local, name: &str, host: &str) -> anyhow::Result<()> {
        let port = port(local, &format!("{SYSTEMS}/{name}"))?;
        let key = format!("{}_API_KEY", name.to_uppercase().replace('-', "_"));
        self.running.push(Program::start(Start {
            folder: &local.project_root().join(SYSTEMS).join(name),
            name: format!("{SYSTEMS}/{name}"),
            host: host.to_owned(),
            port,
            settings: vec![(key, TEST_KEY.to_owned())],
            output: local.output(&format!("{SYSTEMS}-{name}")),
        })?);
        local.beside.systems.insert(name.to_owned(), port);
        Ok(())
    }

    async fn app(
        &mut self,
        local: &mut Local,
        reached: &Reached,
        name: &str,
    ) -> anyhow::Result<()> {
        let port = port(local, &format!("{APPS}/{name}"))?;
        let origin = Origin::parse(&format!("http://localhost:{port}"))?;
        let settings = local.add_app(reached, &origin).await?;
        self.running.push(Program::start(Start {
            folder: &local.project_root().join(APPS).join(name),
            name: format!("{APPS}/{name}"),
            host: "127.0.0.1".to_owned(),
            port,
            settings: settings
                .into_iter()
                .map(|(name, value)| (name.to_owned(), value))
                .collect(),
            output: local.output(&format!("{APPS}-{name}")),
        })?);
        Ok(())
    }

    /// Tells which programs became ready or ended since the last time, and to a program that runs
    /// this one, what they printed: a person has it in its file.
    pub fn tell(&mut self, front: &mut Front) {
        for program in &mut self.running {
            let change = program.change();
            if front.is_application() {
                tell_printed(program, front, PIECES_AT_ONCE);
            }
            let state = match change {
                Some(Change::Ready) => ProgramState::Ready {
                    address: program.address.clone(),
                },
                Some(Change::Ended) => ProgramState::Ended {
                    output: program.output.display().to_string(),
                },
                None => continue,
            };
            let name = program.name.clone();
            front.tell(&News::Program { name, state });
        }
    }

    pub async fn stop(&mut self, front: &mut Front) {
        for program in &mut self.running {
            program.stop().await;
            if front.is_application() && !tell_printed(program, front, PIECES_AT_THE_END) {
                let (name, output) = (&program.name, program.output.display());
                let reason = format!("{name} printed more than was told: all of it is in {output}");
                front.tell(&News::Trouble { reason });
            }
        }
    }
}

fn say(front: &mut Front, name: &str, started: anyhow::Result<()>) {
    if let Err(error) = started {
        let state = ProgramState::Failed {
            reason: error.to_string(),
        };
        let name = name.to_owned();
        front.tell(&News::Program { name, state });
    }
}

/// Tells what `program` printed since the last time, in at most `pieces`; whether that was all.
fn tell_printed(program: &mut Program, front: &mut Front, pieces: usize) -> bool {
    for _ in 0..pieces {
        let Some(text) = program.printed() else {
            return true;
        };
        let program = program.name.clone();
        front.tell(&News::Printed { program, text });
    }
    false
}

/// The port the program `name` keeps between starts.
fn port(local: &mut Local, name: &str) -> anyhow::Result<u16> {
    if let Some(port) = local.state.ports.get(name) {
        return Ok(*port);
    }
    let kept = |port: &u16| local.state.ports.values().any(|other| other == port);
    let mut from = first_port(&format!("{}/{name}", local.name()));
    let port = loop {
        let (first, second) = two_ports(from)?;
        if let Some(port) = [first, second].into_iter().find(|port| !kept(port)) {
            break port;
        }
        from = second;
    };
    local.state.ports.insert(name.to_owned(), port);
    local.remember()?;
    Ok(port)
}
