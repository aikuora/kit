//! The file that keeps the words a run shows, for a coding agent that works beside it.

use std::fs::File;
use std::io::Write;

use super::super::domain::plain;

/// None until the run has a folder to keep it in.
#[derive(Default)]
pub struct Transcript(Option<File>);

impl Transcript {
    /// Keeps in `file` what is written from now on.
    pub fn start(&mut self, file: File) {
        self.0 = Some(file);
    }

    pub fn write(&mut self, text: &str) {
        if let Some(file) = &mut self.0 {
            let _ = file.write_all(plain(text).as_bytes());
        }
    }
}
