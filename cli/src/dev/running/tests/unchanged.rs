//! What makes a version again, and what goes on with the last one.

use super::*;

/// Opens the project again, as another start does, with what the last one left in its file, and
/// deploys; how many versions the platform was sent until now.
async fn starts(project: &mut Project) -> u32 {
    let folder = project.folder.join("aikuora");
    // Only one holds the folder at a time.
    let beside = Local::join(&folder).unwrap();
    let Local { tools, .. } = std::mem::replace(&mut project.local, beside);
    project.local = Local::open(&folder).unwrap();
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

#[tokio::test]
async fn what_ran_before_is_no_answer_while_another_version_may_run() {
    let mut project = Project::of("may-run").await;
    let platform = project.platform.clone();
    project.builds(&declares(&["openai"]));
    deploys(&mut project.run()).await;
    // Its number is not known, so the one after the last may still come.
    let mut run = project.run();
    run.versions.runs(1);
    run.may_run(None, declared(&["anthropic"]));
    deploys(&mut run).await;
    assert_eq!(platform.lock().unwrap().sent, 2);
}
