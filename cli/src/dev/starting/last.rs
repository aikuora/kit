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

    /// Keeps none, so the next deploy makes a version, which takes the place of any before it.
    pub fn forget_last(&mut self) -> anyhow::Result<()> {
        self.state.last = None;
        self.remember()
    }
}
