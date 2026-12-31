//! What makes a version again, and what goes on with the last one.

use super::*;

/// Opens the project again, as another start does, with what the last one left in its file, and
/// deploys; how many versions the platform was sent until now.
async fn starts(project: &mut Project) -> u32 {
    let folder = project.folder.join("aikuora");
    let mut tries = 0..100;
    // Only one holds the folder at a time.
    let beside = Local::join(&folder).unwrap();
    let Local { tools, .. } = std::mem::replace(&mut project.local, beside);
    // A program another test starts at this moment has a copy of the lock until it is replaced.
    project.local = loop {
        match Local::open(&folder) {
            Ok(local) => break local,
            Err(error) => assert!(tries.next().is_some(), "{error}"),
        }
        tokio::time::sleep(Duration::from_millis(20)).await;
    };
    project.local.tools = tools;
    deploys(&mut project.run()).await;
    project.platform.lock().unwrap().sent
}

/// Deploys. What waits for approval cannot be asked of the stand-in platform, which fails after the
/// version runs.
async fn deploys(run: &mut Run<'_>) {
    let _ = run.deploy().await;
    assert!(run.versions.sure() && run.declared.is_some());
}

#[tokio::test]
async fn a_start_with_no_change_goes_on_with_the_version_it_has() {
    let mut project = Project::of("unchanged").await;
    let program = project.told.clone();
    project.builds(&declares(&["openai"]));
    deploys(&mut project.run()).await;
    assert_eq!(starts(&mut project).await, 1);
    let told = told(&mut project.run(), &program).await;
    let start = ["started", "deployed", "on-openai: test_model"];
    assert_eq!(told, [start, start].concat());

    project.builds(&declares(&["anthropic"]));
    assert_eq!(starts(&mut project).await, 2);
}

#[tokio::test]
async fn another_engine_makes_the_version_again() {
    let mut project = Project::of("engine").await;
    project.builds(&declares(&["openai"]));
    deploys(&mut project.run()).await;
    project.local.state.last.as_mut().unwrap().engine = "another".to_owned();
    project.local.remember().unwrap();
    assert_eq!(starts(&mut project).await, 2);
    assert_eq!(starts(&mut project).await, 2);
}

/// Opens a project of which `openai` ran with another change, whose version's answer is lost, and takes
/// the change back while that version may still come; how many versions the platform was sent.
async fn takes_back(project: &mut Project, knows_the_last: bool) -> u32 {
    let platform = project.platform.clone();
    project.builds(&declares(&["openai"]));
    deploys(&mut project.run()).await;
    project.builds(&declares(&["anthropic"]));
    let bundle = project.folder.join("bundle.js");
    let mut run = project.run();
    if knows_the_last {
        run.versions.runs(1);
    }
    {
        let mut versions = platform.lock().unwrap();
        versions.fails = Some(StatusCode::BAD_GATEWAY);
        versions.late = true;
    }
    run.deploy().await.unwrap();
    platform.lock().unwrap().fails = None;
    write_bundle(&bundle, &declares(&["openai"]));
    deploys(&mut run).await;
    platform.lock().unwrap().sent
}

#[tokio::test]
async fn what_ran_before_is_no_answer_while_another_version_may_come() {
    for (name, knows_the_last) in [("may-run", true), ("first-lost", false)] {
        let mut project = Project::of(name).await;
        assert_eq!(takes_back(&mut project, knows_the_last).await, 3, "{name}");
    }
}
