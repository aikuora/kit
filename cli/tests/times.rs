//! How long a developer waits for a project, part of the end-to-end test of `aikuora dev`.

use std::io::Write;
use std::process::Command;
use std::time::{Duration, Instant};

use anyhow::{Result, ensure};

use super::project::{ANSWERED_WITHIN, Project, STARTED_WITHIN};
use super::terminal::Dev;

/// The longest a developer waits once everything is downloaded: for a new project to ask for its
/// approval, for one opened again with no change to be ready, and for the question about the first
/// write they ask for, after each. GitHub's runner is slower than a developer's machine: it took
/// 16.4, 5.9, 0.5 and 3.4 seconds, and each limit leaves it room.
const NEW_WITHIN: Duration = Duration::from_secs(25);
const AGAIN_WITHIN: Duration = Duration::from_secs(12);
const FIRST_USE_WITHIN: Duration = Duration::from_secs(2);
const FIRST_USE_AGAIN_WITHIN: Duration = Duration::from_secs(6);

/// A project is ready within seconds, new or opened again. One with no change goes on with its version.
#[tokio::test]
async fn a_project_opens_within_seconds() -> Result<()> {
    // The first one downloads the packages, which is not measured.
    let downloads = Project::of("starter")?;
    let mut dev = Dev::in_terminal(&downloads)?;
    dev.until("Approve these changes? [y/N] ", STARTED_WITHIN)?;
    dev.stop()?;
    drop(downloads);

    let project = Project::of("starter")?;
    let opened = Instant::now();
    let mut dev = Dev::in_terminal(&project)?;
    dev.until("Approve these changes? [y/N] ", STARTED_WITHIN)?;
    let new = opened.elapsed();
    dev.line("y")?;
    dev.until("Approved: version", ANSWERED_WITHIN)?;
    let first = first_use(&mut dev)?;
    let versions = versions(&project)?;
    dev.stop()?;

    let opened = Instant::now();
    let mut dev = Dev::in_terminal(&project)?;
    dev.until("Nothing waits for your approval", STARTED_WITHIN)?;
    let again = opened.elapsed();
    let first_again = first_use(&mut dev)?;
    assert_eq!(self::versions(&project)?, versions, "it made a version");
    dev.stop()?;

    let mut late = Vec::new();
    for (what, took, within) in [
        ("a new project", new, NEW_WITHIN),
        ("its first write", first, FIRST_USE_WITHIN),
        ("the same one again", again, AGAIN_WITHIN),
        ("its first write again", first_again, FIRST_USE_AGAIN_WITHIN),
    ] {
        writeln!(std::io::stdout(), "{what}: {took:.2?}, at most {within:?}")?;
        if took > within {
            late.push(format!("{what} took {took:.2?}, over {within:?}"));
        }
    }
    ensure!(late.is_empty(), "{late:?}");
    Ok(())
}

/// How long the question about a write takes to come once it is asked for; the write is rejected.
fn first_use(dev: &mut Dev) -> Result<Duration> {
    let asked = Instant::now();
    dev.line("save my first record")?;
    dev.until("Approve this call? [y/N] ", ANSWERED_WITHIN)?;
    let took = asked.elapsed();
    dev.line("n")?;
    dev.until("turn ended", ANSWERED_WITHIN)?;
    Ok(took)
}

/// How many versions the project has, as its engine's database says.
pub fn versions(project: &Project) -> Result<String> {
    let counted = Command::new("docker")
        .args(["exec", &format!("{}-postgres-1", project.engine()?)])
        .args(["psql", "-U", "postgres", "-d", "postgres", "-At", "-c"])
        .arg("SELECT count(*) FROM version")
        .output()?;
    let said = String::from_utf8_lossy(&counted.stderr);
    ensure!(counted.status.success(), "{said}");
    Ok(String::from_utf8(counted.stdout)?)
}
