use std::cell::{Cell, RefCell};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use super::*;

/// Templates held in memory, counting how often they are asked for.
#[derive(Default)]
struct Held {
    templates: BTreeMap<String, (String, Vec<TemplateFile>)>,
    asked: Cell<u32>,
}

impl Held {
    fn with(names: &[&str]) -> Self {
        let mut held = Self::default();
        for name in names {
            let file = TemplateFile {
                path: FilePath::parse("aikuora/package.json").unwrap(),
                bytes: format!("{{\"name\": \"{name}\"}}").into_bytes(),
            };
            held.templates.insert(
                (*name).to_owned(),
                (format!("The {name} feature"), vec![file]),
            );
        }
        held
    }
}

/// The starter's project with an app and a test system beside it.
fn with_an_app() -> Held {
    let mut held = Held::with(&["starter"]);
    let (_, files) = held.templates.get_mut("starter").unwrap();
    for path in ["apps/web/index.html", "systems/notes/server.ts"] {
        files.push(TemplateFile {
            path: FilePath::parse(path).unwrap(),
            bytes: Vec::new(),
        });
    }
    held
}

impl Templates for Held {
    fn list(&self) -> impl Future<Output = Result<Vec<Template>, PortError>> {
        self.asked.set(self.asked.get() + 1);
        std::future::ready(Ok(self
            .templates
            .iter()
            .map(|(name, (description, _))| Template {
                name: TemplateName::parse(name).unwrap(),
                description: description.clone(),
            })
            .collect()))
    }

    fn files(
        &self,
        name: &TemplateName,
    ) -> impl Future<Output = Result<Option<Vec<TemplateFile>>, PortError>> {
        self.asked.set(self.asked.get() + 1);
        std::future::ready(Ok(self
            .templates
            .get(name.as_str())
            .map(|(_, files)| files.clone())))
    }
}

/// A terminal, or not, where the builder picks a given row.
struct Picker {
    interactive: bool,
    row: usize,
    shown: RefCell<Vec<String>>,
}

impl Picker {
    fn at_terminal(row: usize) -> Self {
        Self {
            interactive: true,
            row,
            shown: RefCell::default(),
        }
    }

    fn absent() -> Self {
        Self {
            interactive: false,
            row: 0,
            shown: RefCell::default(),
        }
    }
}

impl Choose for Picker {
    fn interactive(&self) -> bool {
        self.interactive
    }

    fn pick(&self, templates: &[Template]) -> Result<usize, PortError> {
        *self.shown.borrow_mut() = templates
            .iter()
            .map(|template| template.name.to_string())
            .collect();
        Ok(self.row)
    }
}

/// A folder in memory: the paths that exist, and the folders made with their files.
#[derive(Default)]
struct Disk {
    existing: Vec<PathBuf>,
    added: RefCell<Vec<PathBuf>>,
    created: RefCell<Vec<(Vec<PathBuf>, Vec<TemplateFile>)>>,
}

impl Folder for Disk {
    fn exists(&self, path: &Path) -> Result<bool, PortError> {
        Ok(self.existing.iter().any(|each| each == path))
    }

    fn create(
        &self,
        _folder: &Path,
        made: &[PathBuf],
        files: &[TemplateFile],
    ) -> Result<(), PortError> {
        self.created
            .borrow_mut()
            .push((made.to_vec(), files.to_vec()));
        Ok(())
    }

    fn add(&self, path: &Path, text: &str) -> Result<bool, PortError> {
        assert!(text.contains("aikuora docs"));
        let new = !self.exists(path)?;
        if new {
            self.added.borrow_mut().push(path.to_owned());
        }
        Ok(new)
    }
}

fn ports(templates: Held, choose: Picker, folder: Disk) -> Ports<Held, Picker, Disk> {
    Ports {
        templates,
        choose,
        folder,
    }
}

fn name(text: &str) -> TemplateName {
    TemplateName::parse(text).unwrap()
}

fn created_template(ports: &Ports<Held, Picker, Disk>) -> Vec<(Vec<PathBuf>, String)> {
    ports
        .folder
        .created
        .borrow()
        .iter()
        .map(|(made, files)| {
            (
                made.clone(),
                String::from_utf8(files[0].bytes.clone()).unwrap(),
            )
        })
        .collect()
}

#[tokio::test]
async fn the_default_template_becomes_aikuora_without_asking() {
    let ports = ports(
        Held::with(&["starter", "notes"]),
        Picker::at_terminal(1),
        Disk::default(),
    );
    let outcome = init(&ports, Path::new("."), &Pick::Default).await.unwrap();
    assert_eq!(
        outcome,
        Outcome::Created {
            template: name("starter"),
            files: vec![FilePath::parse("aikuora/package.json").unwrap()],
            pointed: true,
        }
    );
    assert_eq!(
        created_template(&ports),
        [(
            vec![PathBuf::from("./aikuora")],
            "{\"name\": \"starter\"}".to_owned()
        )]
    );
    assert!(ports.choose.shown.borrow().is_empty());
}

#[tokio::test]
async fn another_folder_gets_its_own_aikuora() {
    let ports = ports(Held::with(&["starter"]), Picker::absent(), Disk::default());
    init(&ports, Path::new("acme"), &Pick::Default)
        .await
        .unwrap();
    assert_eq!(
        created_template(&ports)[0].0,
        [PathBuf::from("acme/aikuora")]
    );
}

#[tokio::test]
async fn a_folder_with_aikuora_is_refused_before_any_template_is_fetched() {
    let disk = Disk {
        existing: vec![PathBuf::from("acme/aikuora")],
        ..Disk::default()
    };
    let ports = ports(Held::with(&["starter"]), Picker::at_terminal(0), disk);
    for pick in [Pick::Default, Pick::Ask, Pick::Named(name("starter"))] {
        let refused = init(&ports, Path::new("acme"), &pick).await;
        assert_eq!(refused, Err(InitError::Exists("acme/aikuora".to_owned())));
    }
    assert_eq!(ports.templates.asked.get(), 0);
    assert!(ports.folder.created.borrow().is_empty());
}

#[tokio::test]
async fn a_templates_app_and_test_system_go_beside_its_project() {
    let ports = ports(with_an_app(), Picker::absent(), Disk::default());
    init(&ports, Path::new("acme"), &Pick::Default)
        .await
        .unwrap();
    let created = ports.folder.created.borrow();
    let (made, files) = &created[0];
    assert_eq!(
        *made,
        ["acme/aikuora", "acme/apps", "acme/systems"].map(PathBuf::from)
    );
    assert_eq!(files.len(), 3);
}

#[tokio::test]
async fn any_folder_of_the_template_that_exists_is_refused_before_writing() {
    for held in ["acme/apps", "acme/systems"] {
        let disk = Disk {
            existing: vec![PathBuf::from(held)],
            ..Disk::default()
        };
        let ports = ports(with_an_app(), Picker::absent(), disk);
        let refused = init(&ports, Path::new("acme"), &Pick::Default).await;
        assert_eq!(refused, Err(InitError::Exists(held.to_owned())));
        assert!(ports.folder.created.borrow().is_empty());
    }
}

#[tokio::test]
async fn a_folder_the_template_does_not_fill_may_exist() {
    let disk = Disk {
        existing: vec![PathBuf::from("acme/apps")],
        ..Disk::default()
    };
    let ports = ports(Held::with(&["starter"]), Picker::absent(), disk);
    let outcome = init(&ports, Path::new("acme"), &Pick::Default).await;
    assert!(
        matches!(outcome, Ok(Outcome::Created { .. })),
        "{outcome:?}"
    );
}

#[tokio::test]
async fn a_project_points_coding_agents_to_the_guide_unless_it_says_its_own() {
    let agents = PathBuf::from("acme/AGENTS.md");
    for existing in [Vec::new(), vec![agents.clone()]] {
        let new = existing.is_empty();
        let disk = Disk {
            existing,
            ..Disk::default()
        };
        let ports = ports(Held::with(&["starter"]), Picker::absent(), disk);
        let outcome = init(&ports, Path::new("acme"), &Pick::Default).await;
        assert!(matches!(outcome, Ok(Outcome::Created { pointed, .. }) if pointed == new));
        let added = if new {
            vec![agents.clone()]
        } else {
            Vec::new()
        };
        assert_eq!(*ports.folder.added.borrow(), added);
    }
}

#[tokio::test]
async fn a_named_template_is_copied_without_asking() {
    let ports = ports(
        Held::with(&["starter", "notes"]),
        Picker::at_terminal(0),
        Disk::default(),
    );
    let outcome = init(&ports, Path::new("."), &Pick::Named(name("notes"))).await;
    assert!(matches!(outcome, Ok(Outcome::Created { template, .. }) if template == name("notes")));
    assert!(ports.choose.shown.borrow().is_empty());
}

#[tokio::test]
async fn an_unknown_template_writes_nothing() {
    let ports = ports(Held::with(&["starter"]), Picker::absent(), Disk::default());
    let refused = init(&ports, Path::new("."), &Pick::Named(name("store"))).await;
    assert_eq!(refused, Err(InitError::NoSuchTemplate(name("store"))));
    assert!(ports.folder.created.borrow().is_empty());
}

#[tokio::test]
async fn at_a_terminal_the_one_picked_from_every_template_is_copied() {
    let ports = ports(
        Held::with(&["notes", "starter"]),
        Picker::at_terminal(1),
        Disk::default(),
    );
    let outcome = init(&ports, Path::new("."), &Pick::Ask).await;
    assert!(
        matches!(outcome, Ok(Outcome::Created { template, .. }) if template == name("starter"))
    );
    assert_eq!(*ports.choose.shown.borrow(), ["notes", "starter"]);
}

#[tokio::test]
async fn outside_a_terminal_asking_only_lists_and_writes_nothing() {
    let ports = ports(
        Held::with(&["notes", "starter"]),
        Picker::absent(),
        Disk::default(),
    );
    let outcome = init(&ports, Path::new("."), &Pick::Ask).await.unwrap();
    let Outcome::Listed(templates) = outcome else {
        panic!("not a list: {outcome:?}");
    };
    assert_eq!(templates.len(), 2);
    assert_eq!(templates[0].description, "The notes feature");
    assert!(ports.folder.created.borrow().is_empty());
}

#[tokio::test]
async fn asking_with_no_template_found_is_an_error() {
    let ports = ports(Held::default(), Picker::at_terminal(0), Disk::default());
    let refused = init(&ports, Path::new("."), &Pick::Ask).await;
    assert_eq!(refused, Err(InitError::NoTemplates));
}
