//! What runs beside the engine while a local run lasts: the project's own test systems and apps, each
//! started with its settings, watched, and stopped with the run.

use super::adapters::compose;
use super::adapters::folder::two_ports;
use super::adapters::programs::{News, Program, Start, found};
use super::adapters::terminal::Terminal;
use super::domain::{Origin, TEST_KEY, first_port};
use super::starting::{Local, Reached};

const APPS: &str = "apps";
const SYSTEMS: &str = "systems";

#[derive(Default)]
pub struct Programs {
    running: Vec<Program>,
}

impl Programs {
    /// Starts the project's test systems and apps. One that cannot start is said and the run goes on.
    pub async fn start(&mut self, local: &mut Local, reached: &Reached, terminal: &mut Terminal) {
        let host = compose::this_machine().await;
        for name in found(&local.project_root().join(SYSTEMS)) {
            let started = self.system(local, &name, &host);
            say(terminal, &format!("{SYSTEMS}/{name}"), started);
        }
        for name in found(&local.project_root().join(APPS)) {
            let started = self.app(local, reached, &name).await;
            say(terminal, &format!("{APPS}/{name}"), started);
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

    /// Says which programs became ready or ended since the last time.
    pub fn tell(&mut self, terminal: &mut Terminal) {
        for program in &mut self.running {
            let (name, address) = (&program.name.clone(), &program.address.clone());
            match program.news() {
                Some(News::Ready) if name.starts_with(APPS) => {
                    terminal.write(&format!("{name} runs: open {address}\n"));
                }
                Some(News::Ended) => terminal.write(&format!(
                    "{name} ended. What it printed is in {}\n",
                    program.output.display()
                )),
                _ => {}
            }
        }
    }

    pub async fn stop(&mut self) {
        for program in &mut self.running {
            program.stop().await;
        }
    }
}

fn say(terminal: &mut Terminal, name: &str, started: anyhow::Result<()>) {
    if let Err(error) = started {
        terminal.write(&format!("{name} did not start: {error}\n"));
    }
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
