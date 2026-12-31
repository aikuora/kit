//! The version a project's engine was last given, which the next deploy goes on with when nothing changed.

use super::super::domain::Last;
use super::Local;
use crate::deploy::Built;

impl Local {
    /// The version the last deploy made, when this engine built it.
    pub fn last(&self) -> Option<&Built> {
        let last = self.state.last.as_ref();
        last.filter(|last| last.engine == self.images.engine())
            .map(|last| &last.built)
    }

    /// Keeps the version a deploy made, for the next to go on with when nothing changed.
    pub fn deployed(&mut self, built: Built) -> anyhow::Result<()> {
        let engine = self.images.engine();
        self.state.last = Some(Last { built, engine });
        self.remember()
    }
}
