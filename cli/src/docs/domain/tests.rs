use super::*;

fn installed(version: &str, place: &str, pages: &[(&str, &str)]) -> Installed {
    let pages = pages.iter().map(|(name, text)| Page {
        name: (*name).to_owned(),
        text: (*text).to_owned(),
    });
    Installed {
        version: version.to_owned(),
        place: place.to_owned(),
        pages: pages.collect(),
    }
}

fn guide(sdk: Vec<Installed>, client: Vec<Installed>) -> Guide {
    let [first, second] = &PACKAGES;
    let copies = [(first, sdk), (second, client)];
    Guide {
        version: "0.2.0",
        copies: copies
            .map(|(package, installed)| Copies { package, installed })
            .into(),
    }
}

fn whole() -> Guide {
    let sdk = [
        ("agents", "# Agents?\nA"),
        ("project", "# Project?\nP"),
        ("zeta", "# New?\nN"),
    ];
    guide(
        vec![installed("0.1.1", "aikuora", &sdk)],
        vec![
            installed("0.1.2", "apps/web", &[("app", "# App?\nW")]),
            installed("0.1.0", "apps/old", &[]),
        ],
    )
}

#[test]
fn every_page_is_listed_with_its_question_and_its_version_in_the_order_to_read_them() {
    let list = whole().list();
    let lines: Vec<&str> = list.lines().filter(|line| line.starts_with("  ")).collect();
    let names: Vec<&str> = lines
        .iter()
        .filter_map(|line| line.split_whitespace().next())
        .collect();
    let expected = [
        "start",
        "run",
        "application",
        "project",
        "agents",
        "zeta",
        "app",
    ];
    assert_eq!(names, expected);
    assert!(lines[0].ends_with("aikuora 0.2.0"), "{list}");
    assert!(lines[3].contains("Project?") && lines[3].ends_with("@aikuora/sdk 0.1.1, in aikuora"));
    assert!(
        list.contains("@aikuora/client 0.1.0, in apps/old, is another version"),
        "{list}"
    );
}

#[test]
fn a_page_is_printed_whole_under_where_it_comes_from() {
    let guide = whole();
    assert_eq!(
        guide.page("project").unwrap(),
        "@aikuora/sdk 0.1.1, in aikuora\n\n# Project?\nP"
    );
    assert!(
        guide
            .page("start")
            .unwrap()
            .starts_with("aikuora 0.2.0\n\n# ")
    );
    let refused = guide.page("projects").unwrap_err().to_string();
    assert_eq!(
        refused,
        "there is no page projects; there are: start, run, application, project, agents, zeta, app"
    );
}

#[test]
fn what_is_not_installed_says_what_brings_it() {
    let guide = guide(vec![installed("0.1.0", "aikuora", &[])], Vec::new());
    let list = guide.list();
    assert!(
        list.contains("@aikuora/sdk 0.1.0, in aikuora, has no pages: run pnpm update"),
        "{list}"
    );
    assert!(
        list.contains("@aikuora/client brings app: run pnpm add @aikuora/client"),
        "{list}"
    );
    assert!(list.contains("  project "), "{list}");
    assert_eq!(
        guide.page("project").unwrap_err().to_string(),
        "the page project comes with @aikuora/sdk 0.1.0, and the version here has no pages: run pnpm update in aikuora"
    );
    let refused = guide.page("app").unwrap_err().to_string();
    assert!(
        refused.starts_with("the page app comes with @aikuora/client, which is not installed here")
    );
}

#[test]
fn a_page_never_shows_the_marks_of_the_release() {
    for page in command_pages() {
        assert!(!page.text.contains("<!--"), "{}", page.name);
        assert!(!page.question().is_empty(), "{}", page.name);
    }
}
