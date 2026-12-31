//! Which version of the project runs, when the platform took one in and this run was not told how it
//! stands: until it is known, nothing is said or done by what the version before declares.

use super::Declared;

/// How a version stands at the platform.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Stands {
    Building,
    Runs,
    Refused,
    /// The platform has none of that number.
    Absent,
}

/// How many times in a row the platform must have none of a number before it never came to be: one whose
/// answer was lost may still be on its way in.
const ABSENT: u32 = 10;

/// A version that may run.
#[derive(Debug)]
struct Sent {
    number: u32,
    /// `None` when it may be another's.
    declares: Option<Declared>,
    /// Whether its number was not told.
    guessed: bool,
    runs: bool,
    absent: u32,
}

/// The versions this run sent.
#[derive(Debug, Default)]
pub struct Versions {
    last: Option<u32>,
    /// Those not known to run or not, the newest last.
    unsure: Vec<Sent>,
}

impl Versions {
    /// The platform gave `number` to a version, which it refused.
    pub fn refused(&mut self, number: u32) {
        self.last = Some(number);
    }

    /// The version `number` runs, in place of any before.
    pub fn runs(&mut self, number: u32) {
        self.last = Some(number);
        self.unsure.clear();
    }

    /// A version may run. One whose number was not told has the one after the last, if it came to be.
    pub fn may_run(&mut self, number: Option<u32>, declares: Declared) {
        let guessed = number.is_none();
        let mut declares = Some(declares);
        let Some(number) = number.or(self.last.map(|last| last + 1)) else {
            return;
        };
        // Of two that were not told, either may have the first number.
        if guessed {
            for other in self.unsure.iter_mut().filter(|other| other.guessed) {
                other.declares = None;
                declares = None;
            }
        }
        self.last = Some(number);
        self.unsure.push(Sent {
            number,
            declares,
            guessed,
            runs: false,
            absent: 0,
        });
    }

    /// Whether what runs is known.
    pub fn sure(&self) -> bool {
        self.unsure.is_empty()
    }

    /// The version to ask the platform about.
    pub fn asked(&self) -> Option<u32> {
        let sent = self.unsure.last()?;
        (!sent.runs).then_some(sent.number)
    }

    /// Takes in how the version asked about stands; what it declares when it is now the one that runs.
    pub fn stands(&mut self, stands: Stands) -> Option<(u32, Declared)> {
        let sent = self.unsure.last_mut()?;
        let absent = sent.absent;
        sent.absent = 0;
        match stands {
            Stands::Building => {}
            Stands::Absent if absent + 1 < ABSENT => sent.absent = absent + 1,
            Stands::Absent => {
                // The next one has its number.
                self.last = Some(sent.number - 1);
                self.unsure.pop();
            }
            Stands::Refused => {
                self.unsure.pop();
            }
            Stands::Runs => {
                sent.runs = true;
                let runs = (sent.number, sent.declares.take()?);
                self.runs(runs.0);
                return Some(runs);
            }
        }
        None
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    fn declares(agent: &str) -> Declared {
        let agent = json!({"name": agent, "description": "", "model": "one", "tools": []});
        serde_json::from_value(json!({"connectors": [], "tools": [], "agents": [agent]})).unwrap()
    }

    /// Versions of which the third runs.
    fn versions() -> Versions {
        let mut versions = Versions::default();
        versions.runs(3);
        versions
    }

    #[test]
    fn the_one_that_may_run_is_asked_about_until_it_is_known() {
        let mut versions = versions();
        assert!(versions.sure());
        versions.may_run(Some(4), declares("new"));
        assert_eq!(versions.stands(Stands::Building), None);
        assert_eq!((versions.sure(), versions.asked()), (false, Some(4)));
        let runs = versions.stands(Stands::Runs);
        assert_eq!(runs, Some((4, declares("new"))));
        assert!(versions.sure() && versions.asked().is_none());
    }

    #[test]
    fn the_one_before_goes_on_only_when_none_after_it_may_run() {
        let mut versions = versions();
        versions.may_run(Some(4), declares("fourth"));
        versions.may_run(Some(5), declares("fifth"));
        assert_eq!(versions.stands(Stands::Refused), None);
        assert_eq!((versions.sure(), versions.asked()), (false, Some(4)));
        assert_eq!(versions.stands(Stands::Refused), None);
        assert!(versions.sure());
    }

    #[test]
    fn one_whose_number_was_not_told_has_the_next() {
        let mut versions = versions();
        versions.may_run(None, declares("lost"));
        assert_eq!(versions.asked(), Some(4));
        versions.stands(Stands::Refused);
        versions.may_run(None, declares("again"));
        assert_eq!(versions.stands(Stands::Runs), Some((5, declares("again"))));
        // The first of two may be either.
        versions.may_run(None, declares("one"));
        versions.may_run(None, declares("two"));
        versions.stands(Stands::Refused);
        assert_eq!(versions.asked(), Some(6));
        assert_eq!(versions.stands(Stands::Runs), None);
        assert!(!versions.sure() && versions.asked().is_none());
        versions.runs(7);
        assert!(versions.sure());
    }

    #[test]
    fn one_that_is_not_there_yet_may_still_come() {
        let mut versions = versions();
        versions.may_run(None, declares("late"));
        for _ in 1..ABSENT {
            assert_eq!(versions.stands(Stands::Absent), None);
        }
        assert!(!versions.sure());
        versions.stands(Stands::Building);
        for _ in 0..ABSENT {
            assert!(!versions.sure());
            versions.stands(Stands::Absent);
        }
        assert!(versions.sure());
    }
}
