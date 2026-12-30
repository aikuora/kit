//! The guide's pages, where each comes from, and the texts `aikuora docs` prints.

use std::fmt::Write;

/// The pages about the command, which travel inside it.
const COMMAND: [(&str, &str); 3] = [
    ("start", include_str!("../../../docs/start.md")),
    ("run", include_str!("../../../docs/run.md")),
    ("application", include_str!("../../../docs/application.md")),
];
/// What marks, for the release alone, the lines of a page that name the command's version.
const RELEASE_MARK: &str = "<!-- x-release-please-";

/// A package that brings pages of its own.
#[derive(Debug, PartialEq, Eq)]
pub struct Package {
    pub name: &'static str,
    /// Its pages, in the order to read them. A version may bring others.
    pub pages: &'static [&'static str],
    /// How a project comes to have it.
    pub bring: &'static str,
}

pub const PACKAGES: [Package; 2] = [
    Package {
        name: "@aikuora/sdk",
        pages: &["project", "agents"],
        bring: "make a project with aikuora init, then run pnpm install in its folder aikuora/",
    },
    Package {
        name: "@aikuora/client",
        pages: &["app"],
        bring: "run pnpm add @aikuora/client in your app's folder, such as apps/web",
    },
];

/// One page as it is installed.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Page {
    pub name: String,
    pub text: String,
}

impl Page {
    /// The question it answers: its first heading.
    fn question(&self) -> &str {
        let mut headings = self.text.lines().filter_map(|line| line.strip_prefix("# "));
        headings.next().unwrap_or_default()
    }
}

/// A package as one folder of the project has it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Installed {
    pub version: String,
    /// The folder that has it, as the project names it.
    pub place: String,
    pub pages: Vec<Page>,
}

/// Every copy of a package the project has, the nearest first: its pages are the ones shown.
#[derive(Debug)]
pub struct Copies {
    pub package: &'static Package,
    pub installed: Vec<Installed>,
}

#[derive(Debug, PartialEq, Eq, thiserror::Error)]
pub enum DocsError {
    #[error("the page {page} comes with {package}, which is not installed here: {bring}")]
    NotInstalled {
        page: String,
        package: &'static str,
        bring: &'static str,
    },
    #[error(
        "the page {page} comes with {package}, and the version here has no pages: run pnpm update in {place}"
    )]
    Old {
        page: String,
        package: String,
        place: String,
    },
    #[error("there is no page {page}; there are: {}", pages.join(", "))]
    NoPage { page: String, pages: Vec<String> },
}

/// The command's own pages, without the marks only its release reads.
pub fn command_pages() -> Vec<Page> {
    let shown = |text: &str| {
        let lines = text.lines().filter(|line| !line.starts_with(RELEASE_MARK));
        lines.fold(String::new(), |shown, line| shown + line + "\n")
    };
    COMMAND
        .iter()
        .map(|(name, text)| Page {
            name: (*name).to_owned(),
            text: shown(text),
        })
        .collect()
}

/// The guide as this project has it.
pub struct Guide {
    /// The version of the command, whose own pages come first.
    pub version: &'static str,
    pub copies: Vec<Copies>,
}

/// One line of the list: a page's name, what it answers, and where it comes from.
type Line = (String, String, String);

impl Guide {
    /// Each page with where it comes from, in the order to read them.
    fn pages(&self) -> Vec<(Page, String)> {
        let own = format!("aikuora {}", self.version);
        let command = command_pages().into_iter().map(|page| (page, own.clone()));
        let packages = self.copies.iter().filter_map(|copies| {
            let nearest = copies.installed.first()?;
            let from = from(copies.package, nearest);
            let place = |page: &Page| {
                let mut known = copies.package.pages.iter();
                known.position(|name| *name == page.name)
            };
            let mut pages = nearest.pages.clone();
            pages.sort_by_key(|page| (place(page).unwrap_or(usize::MAX), page.name.clone()));
            Some(pages.into_iter().map(move |page| (page, from.clone())))
        });
        command.chain(packages.flatten()).collect()
    }

    /// The text of the page `name`, under a line that says where it comes from.
    pub fn page(&self, name: &str) -> Result<String, DocsError> {
        let pages = self.pages();
        if let Some((page, from)) = pages.iter().find(|(page, _)| page.name == name) {
            return Ok(format!("{from}\n\n{}", page.text));
        }
        let brings = |copies: &&Copies| copies.package.pages.contains(&name);
        let page = name.to_owned();
        let mut missing = self.copies.iter().filter(|copies| copies.none_here());
        let Some(copies) = missing.find(brings) else {
            let pages = pages.into_iter().map(|(page, _)| page.name).collect();
            return Err(DocsError::NoPage { page, pages });
        };
        let Package { name, bring, .. } = *copies.package;
        Err(match copies.installed.first() {
            Some(old) => DocsError::Old {
                page,
                package: format!("{name} {}", old.version),
                place: old.place.clone(),
            },
            None => DocsError::NotInstalled {
                page,
                package: name,
                bring,
            },
        })
    }

    /// The list of every page, with its version, then what is missing and how to get it.
    pub fn list(&self) -> String {
        let mut lines: Vec<Line> = self
            .pages()
            .into_iter()
            .map(|(page, from)| (page.name.clone(), page.question().to_owned(), from))
            .collect();
        let missing = self.copies.iter().filter(|copies| copies.none_here());
        lines.extend(missing.flat_map(|copies| copies.package.pages).map(|name| {
            let name = (*name).to_owned();
            (name, String::new(), "not here yet".to_owned())
        }));
        let mut text = format!(
            "aikuora docs <page> prints one of these:\n\n{}",
            table(&lines)
        );
        let notes: Vec<String> = self.copies.iter().flat_map(Copies::notes).collect();
        for note in &notes {
            let _ = write!(text, "\n{note}\n");
        }
        text
    }
}

impl Copies {
    /// Whether the project has none of its pages: no copy of it, or one from before they came.
    fn none_here(&self) -> bool {
        let nearest = self.installed.first();
        nearest.is_none_or(|nearest| nearest.pages.is_empty())
    }

    /// What the project lacks of the package's pages, or has twice, and what to do about it.
    fn notes(&self) -> Vec<String> {
        let package = self.package;
        let Some((nearest, others)) = self.installed.split_first() else {
            let pages = package.pages.join(" and ");
            return vec![format!(
                "{} brings {pages}: {}.",
                package.name, package.bring
            )];
        };
        let old = nearest.pages.is_empty().then(|| {
            let from = from(package, nearest);
            format!("{from}, has no pages: run pnpm update there.")
        });
        let differs = |other: &&Installed| other.version != nearest.version;
        let others = others.iter().filter(differs).map(|other| {
            let from = from(package, other);
            format!("{from}, is another version: run aikuora docs there to read its pages.")
        });
        old.into_iter().chain(others).collect()
    }
}

fn from(package: &Package, installed: &Installed) -> String {
    format!(
        "{} {}, in {}",
        package.name, installed.version, installed.place
    )
}

/// `lines` in columns.
fn table(lines: &[Line]) -> String {
    let width = |column: fn(&Line) -> &String| {
        let widths = lines.iter().map(|line| column(line).chars().count());
        widths.max().unwrap_or_default()
    };
    let (names, questions) = (width(|line| &line.0), width(|line| &line.1));
    let mut text = String::new();
    for (name, question, from) in lines {
        let _ = writeln!(text, "  {name:<names$}  {question:<questions$}  {from}");
    }
    text
}

#[cfg(test)]
mod tests;
