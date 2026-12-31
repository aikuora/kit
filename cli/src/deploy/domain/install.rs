//! Why `pnpm install` failed, read from what it printed: the two causes a developer can do something
//! about are said in plain words, and any other in pnpm's own.

/// How every pnpm error's code starts.
const CODE: &str = "ERR_PNPM_";
const ENGINE: &str = "ERR_PNPM_UNSUPPORTED_ENGINE";
/// What pnpm 12 draws before each cause of an error.
const DRAWN: [char; 9] = [' ', '×', '├', '╰', '─', '▶', '│', '\t', '\r'];

/// Why the install that printed `said` failed; `None` when pnpm gave no error of its own.
pub fn why(said: &str) -> Option<String> {
    let mut lines = said.lines().skip_while(|line| code(line).is_none());
    let (code, message) = code(lines.next()?)?;
    let error: Vec<&str> = std::iter::once(message)
        .chain(lines.map(|line| line.trim_matches(DRAWN)))
        .filter(|line| !line.is_empty())
        .collect();
    if code == ENGINE && error.iter().any(|line| about_node(line)) {
        return Some("pnpm refuses a Node outside the range engines.node declares".to_owned());
    }
    if let Some(package) = error.iter().find_map(|line| missing(line)) {
        return Some(format!(
            "pnpm could not download {package}, which the registry does not have: if it was just published, try again in a few minutes"
        ));
    }
    // Up to pnpm 11 the error is that line alone, and what follows is advice.
    let own: Vec<&str> = if message.is_empty() {
        let causes = error
            .into_iter()
            .take_while(|line| !line.starts_with("help:"));
        causes.collect()
    } else {
        vec![message]
    };
    Some(format!("{code}: {}", own.join(": ")))
}

/// The code `line` starts with, as each pnpm writes it, and the rest of the line. A warning that names
/// one in its middle is not the error.
fn code(line: &str) -> Option<(&str, &str)> {
    let line = line.trim();
    let line = line.strip_prefix("Error: ").unwrap_or(line);
    let line = line.strip_prefix('[').unwrap_or(line);
    if !line.starts_with(CODE) {
        return None;
    }
    let end =
        line.find(|each: char| !each.is_ascii_uppercase() && !each.is_ascii_digit() && each != '_');
    let (code, rest) = line.split_at(end.unwrap_or(line.len()));
    Some((code, rest.trim_start_matches(']').trim()))
}

/// Whether `line` says that Node is what an `engines` refuses, and not pnpm itself.
fn about_node(line: &str) -> bool {
    let wanted = line
        .split_once("wanted: {")
        .and_then(|(_, rest)| rest.split_once('}'));
    line.starts_with("Your Node version is incompatible")
        || wanted.is_some_and(|(wanted, _)| wanted.contains("\"node\""))
}

/// The package whose address `line` says answered 404.
fn missing(line: &str) -> Option<String> {
    if !line.ends_with("Not Found - 404") && !line.contains("returned HTTP 404 for ") {
        return None;
    }
    let address = line.split_whitespace().find(|word| word.contains("://"))?;
    let address = address
        .trim_end_matches(':')
        .replace("%2F", "/")
        .replace("%2f", "/");
    let (_, path) = address.split_once("://")?.1.split_once('/')?;
    let (path, file) = match path.split_once("/-/") {
        Some((path, file)) => (path, Some(file)),
        None => (path, None),
    };
    let (scope, name) = path.rsplit_once('/').unwrap_or(("", path));
    let scope = scope
        .rsplit('/')
        .next()
        .filter(|scope| scope.starts_with('@'));
    let package = scope.map_or_else(|| name.to_owned(), |scope| format!("{scope}/{name}"));
    let version = file.and_then(|file| {
        file.strip_suffix(".tgz")?
            .strip_prefix(name)?
            .strip_prefix('-')
    });
    Some(version.map_or_else(|| package.clone(), |version| format!("{package}@{version}")))
}

#[cfg(test)]
mod tests;
