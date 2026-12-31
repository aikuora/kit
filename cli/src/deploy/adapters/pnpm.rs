//! pnpm in the project's folder, its output shown to the builder as it runs. `pnpm install` gets
//! `--config.engine-strict=true`, so pnpm refuses a Node outside the project's `engines.node`.

use std::fs::OpenOptions;
use std::io::{Write, stderr, stdout};
use std::path::{Path, PathBuf};
use std::process::{ExitStatus, Stdio};
use std::time::Duration;

use tokio::io::{AsyncRead, AsyncReadExt};
use tokio::process::Command;

use super::super::domain::hidden;
use super::super::ports::{BuildFailure, Builder};

/// How long what pnpm printed is still read once it ended.
const LEFT: Duration = Duration::from_secs(1);

pub struct Pnpm {
    /// The program to run, `pnpm` on the builder's `PATH`.
    program: PathBuf,
    /// The file its output is also added to when it is shown only once it fails, as a run that
    /// deploys every save needs it.
    quiet: Option<PathBuf>,
}

impl Pnpm {
    pub fn new(program: impl Into<PathBuf>) -> Self {
        Self {
            program: program.into(),
            quiet: None,
        }
    }

    /// The same pnpm, its output shown only once it fails, and then also added to the file `kept`.
    pub fn quiet(self, kept: PathBuf) -> Self {
        Self {
            quiet: Some(kept),
            ..self
        }
    }

    /// Runs pnpm; what it printed is in the failure when it is `heard`, or not shown as it runs.
    async fn run(
        &self,
        folder: &Path,
        arguments: &[&str],
        heard: bool,
    ) -> Result<(), BuildFailure> {
        let mut command = Command::new(&self.program);
        command
            .args(arguments)
            .current_dir(folder)
            .stdin(Stdio::null())
            .kill_on_drop(true);
        let failed = |why: String, said: String| BuildFailure { why, said };
        let unheard = |error: std::io::Error| failed(error.to_string(), String::new());
        let (status, said) = if self.quiet.is_some() || heard {
            let shown = self.quiet.is_none();
            read(command, shown).await.map_err(unheard)?
        } else {
            (command.status().await.map_err(unheard)?, String::new())
        };
        if status.success() {
            return Ok(());
        }
        if let Some(kept) = &self.quiet {
            let _ = stderr().lock().write_all(said.as_bytes());
            let kept = OpenOptions::new().append(true).open(kept);
            let _ = kept.and_then(|mut kept| kept.write_all(said.as_bytes()));
        }
        Err(failed(status.to_string(), said))
    }
}

/// Runs `command`, what it prints shown as it comes when it is to be `shown`; how it ended, with all it
/// printed. No secret of an address is in either.
async fn read(mut command: Command, shown: bool) -> std::io::Result<(ExitStatus, String)> {
    let mut child = command
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()?;
    let (from_out, from_err) = (child.stdout.take(), child.stderr.take());
    let mut out = Printed::new(shown.then(stdout));
    let mut err = Printed::new(shown.then(stderr));
    let status = {
        let reading = async { tokio::join!(out.read(from_out), err.read(from_err)) };
        tokio::pin!(reading);
        tokio::select! {
            _ = &mut reading => child.wait().await?,
            // A script of the install may leave a program behind that holds its output open.
            status = child.wait() => {
                let _ = tokio::time::timeout(LEFT, &mut reading).await;
                status?
            }
        }
    };
    Ok((status, out.end() + &err.end()))
}

/// What a program printed on one of its outputs, shown in `to` by whole lines, since a piece of one may
/// end within a secret.
struct Printed<W> {
    to: Option<W>,
    said: String,
    /// The line not ended yet.
    line: Vec<u8>,
}

impl<W: Write> Printed<W> {
    fn new(to: Option<W>) -> Self {
        Self {
            to,
            said: String::new(),
            line: Vec::new(),
        }
    }

    async fn read(&mut self, from: Option<impl AsyncRead + Unpin>) {
        let Some(mut from) = from else {
            return;
        };
        let mut piece = [0; 4096];
        while let Ok(read @ 1..) = from.read(&mut piece).await {
            self.line.extend_from_slice(&piece[..read]);
            let end = self.line.iter().rposition(|each| b"\n\r".contains(each));
            if let Some(end) = end {
                let left = self.line.split_off(end + 1);
                self.tell();
                self.line = left;
            }
        }
    }

    /// Shows and keeps what was read.
    fn tell(&mut self) {
        let said = hidden(&String::from_utf8_lossy(&self.line));
        if let Some(to) = &mut self.to {
            let _ = to.write_all(said.as_bytes());
            let _ = to.flush();
        }
        self.said.push_str(&said);
        self.line.clear();
    }

    /// All it said, with what it left without the end of its line.
    fn end(mut self) -> String {
        self.tell();
        self.said
    }
}

impl Builder for Pnpm {
    async fn available(&self) -> bool {
        Command::new(&self.program)
            .arg("--version")
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status()
            .await
            .is_ok_and(|status| status.success())
    }

    async fn install(&self, folder: &Path) -> Result<(), BuildFailure> {
        self.run(folder, &["install", "--config.engine-strict=true"], true)
            .await
    }

    async fn build(&self, folder: &Path) -> Result<(), BuildFailure> {
        self.run(folder, &["exec", "vite", "build"], false).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A stand-in for pnpm that appends its arguments and the folder it runs in to `calls`
    /// beside it, and fails on `exec`.
    fn stand_in(folder: &Path) -> PathBuf {
        let path = folder.join("pnpm.sh");
        let script = "#!/bin/sh\necho \"$* in $(basename \"$PWD\")\" >> \"$(dirname \"$0\")/calls\"\n[ \"$1\" != exec ]\n";
        std::fs::write(&path, script).unwrap();
        std::process::Command::new("chmod")
            .arg("+x")
            .arg(&path)
            .status()
            .unwrap();
        path
    }

    #[tokio::test]
    async fn what_a_quiet_pnpm_says_when_it_fails_is_kept() {
        let folder = std::env::temp_dir().join(format!("aikuora-cli-kept-{}", std::process::id()));
        std::fs::create_dir_all(&folder).unwrap();
        let kept = folder.join("dev.log");
        std::fs::write(&kept, "Deploying...\n").unwrap();
        let program = folder.join("pnpm.sh");
        std::fs::write(
            &program,
            "#!/bin/sh\necho said \"$1\"\n[ \"$1\" != exec ]\n",
        )
        .unwrap();
        std::process::Command::new("chmod")
            .arg("+x")
            .arg(&program)
            .status()
            .unwrap();
        let pnpm = Pnpm::new(program).quiet(kept.clone());
        pnpm.install(&folder).await.unwrap();
        let failure = pnpm.build(&folder).await.unwrap_err();
        assert_eq!(failure.said, "said exec\n");
        let text = std::fs::read_to_string(&kept).unwrap();
        assert_eq!(text, "Deploying...\nsaid exec\n");
        std::fs::remove_dir_all(folder).unwrap();
    }

    #[tokio::test]
    async fn pnpm_installs_strictly_in_the_folder_and_a_failure_is_its_status() {
        let folder = std::env::temp_dir().join(format!("aikuora-cli-pnpm-{}", std::process::id()));
        std::fs::create_dir_all(&folder).unwrap();
        let pnpm = Pnpm::new(stand_in(&folder));
        assert!(pnpm.available().await);
        pnpm.install(&folder).await.unwrap();
        let failure = pnpm.build(&folder).await.unwrap_err();
        assert!(failure.why.contains('1'), "{failure}");
        assert_eq!(failure.said, "", "it was shown as it ran");
        let calls = std::fs::read_to_string(folder.join("calls")).unwrap();
        let name = folder.file_name().unwrap().to_string_lossy();
        assert!(calls.starts_with("--version in "), "{calls}");
        assert_eq!(
            calls.lines().skip(1).collect::<Vec<_>>(),
            [
                format!("install --config.engine-strict=true in {name}"),
                format!("exec vite build in {name}"),
            ]
        );
        std::fs::remove_dir_all(folder).unwrap();
        assert!(!Pnpm::new("/no/such/pnpm").available().await);
    }

    #[tokio::test]
    async fn what_a_failed_install_printed_is_kept_though_it_was_shown() {
        let folder = std::env::temp_dir().join(format!("aikuora-cli-heard-{}", std::process::id()));
        std::fs::create_dir_all(&folder).unwrap();
        let program = folder.join("pnpm.sh");
        std::fs::write(
            &program,
            "#!/bin/sh\necho out\necho err >&2\nsleep 30 &\nexit 1\n",
        )
        .unwrap();
        std::process::Command::new("chmod")
            .arg("+x")
            .arg(&program)
            .status()
            .unwrap();
        let started = std::time::Instant::now();
        let failure = Pnpm::new(program).install(&folder).await.unwrap_err();
        assert_eq!(failure.said, "out\nerr\n");
        // What it left running holds its output open for longer.
        assert!(started.elapsed() < Duration::from_secs(20));
        std::fs::remove_dir_all(folder).unwrap();
    }

    /// A pnpm that does what `script` says, and the folder it is in, with a transcript.
    fn doing(name: &str, script: &str) -> (PathBuf, PathBuf) {
        let folder =
            std::env::temp_dir().join(format!("aikuora-cli-{name}-{}", std::process::id()));
        std::fs::create_dir_all(&folder).unwrap();
        std::fs::write(folder.join("dev.log"), "").unwrap();
        let program = folder.join("pnpm.sh");
        std::fs::write(&program, format!("#!/bin/sh\n{script}")).unwrap();
        std::process::Command::new("chmod")
            .arg("+x")
            .arg(&program)
            .status()
            .unwrap();
        (folder, program)
    }

    #[tokio::test]
    async fn a_program_an_install_leaves_running_does_not_hold_a_quiet_one() {
        let (folder, program) = doing(
            "left",
            "echo out\nsleep 30 &\n[ \"$1\" = install ] || exit 1\n",
        );
        let pnpm = Pnpm::new(program).quiet(folder.join("dev.log"));
        let started = std::time::Instant::now();
        pnpm.install(&folder).await.unwrap();
        let failure = pnpm.build(&folder).await.unwrap_err();
        assert_eq!(failure.said, "out\n");
        assert!(started.elapsed() < Duration::from_secs(20));
        std::fs::remove_dir_all(folder).unwrap();
    }

    #[tokio::test]
    async fn what_a_registrys_address_keeps_secret_is_never_kept() {
        let (folder, program) = doing(
            "secret",
            "echo 'GET https://user:TOKEN@r.example/zod?token=TOKEN: Not Found - 404'\nexit 1\n",
        );
        let kept = folder.join("dev.log");
        let hidden = "GET https://***@r.example/zod?***: Not Found - 404\n";
        let failure = Pnpm::new(&program).install(&folder).await.unwrap_err();
        assert_eq!(failure.said, hidden);
        let quiet = Pnpm::new(program).quiet(kept.clone());
        assert_eq!(quiet.install(&folder).await.unwrap_err().said, hidden);
        assert_eq!(std::fs::read_to_string(kept).unwrap(), hidden);
        std::fs::remove_dir_all(folder).unwrap();
    }
}
