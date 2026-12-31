//! Why `pnpm install` failed, read from what it printed: the two causes a developer can do something
//! about are said in plain words, and any other in pnpm's own.

const ENGINE: &str = "ERR_PNPM_UNSUPPORTED_ENGINE";
/// What pnpm 12 draws before each cause of an error.
const DRAWN: [char; 9] = [' ', '×', '├', '╰', '─', '▶', '│', '\t', '\r'];

/// Why the install that printed `said` failed; `None` when pnpm gave no error of its own.
pub fn why(said: &str) -> Option<String> {
    let said = without_colors(said);
    let mut lines = said.lines().skip_while(|line| error(line).is_none());
    let (code, message) = error(lines.next()?)?;
    // Up to pnpm 11 the error is that line alone, and what follows is advice.
    let alone = !message.is_empty() && !message.starts_with('×');
    let told: Vec<&str> = std::iter::once(message)
        .chain(lines)
        .map(|line| line.trim_matches(DRAWN))
        .filter(|line| !line.is_empty())
        .collect();
    if code == ENGINE && told.iter().any(|line| about_node(line)) {
        return Some("pnpm refuses a Node outside the range engines.node declares".to_owned());
    }
    let help = told.iter().position(|line| line.starts_with("help:"));
    let causes = &told[..if alone { 1 } else { help.unwrap_or(told.len()) }];
    if let Some(what) = missing(causes, &told) {
        return Some(format!(
            "pnpm could not download {what}, whose address answered 404: if it was just published, try again in a few minutes"
        ));
    }
    let code = (!code.is_empty()).then_some(code);
    let own: Vec<&str> = code.into_iter().chain(causes.iter().copied()).collect();
    Some(own.join(": "))
}

/// The code of the error `line` starts, empty when it has none, and the rest of the line, as each pnpm
/// writes them. A warning that names a code in its middle is not the error.
fn error(line: &str) -> Option<(&str, &str)> {
    let line = line.trim();
    let line = match line.strip_prefix("Error:").map(str::trim) {
        Some(drawn) if drawn.starts_with('×') => return Some(("", drawn)),
        Some(coded) => coded,
        None => line,
    };
    let line = line.strip_prefix('[').unwrap_or(line);
    let of_code = |each: char| each.is_ascii_uppercase() || each.is_ascii_digit() || each == '_';
    let end = line.find(|each| !of_code(each)).unwrap_or(line.len());
    let (code, rest) = line.split_at(end);
    let rest = rest.trim_start_matches(']').trim();
    match code {
        "ERROR" => Some(("", rest)),
        _ if code == "ELIFECYCLE" || code.starts_with("ERR_PNPM_") => Some((code, rest)),
        _ => None,
    }
}

/// Whether `line` says that Node is what an `engines` refuses, and not pnpm itself.
fn about_node(line: &str) -> bool {
    let wanted = line
        .split_once("wanted: {")
        .and_then(|(_, rest)| rest.split_once('}'));
    line.starts_with("Your Node version is incompatible")
        || wanted.is_some_and(|(wanted, _)| wanted.contains("\"node\""))
}

/// What `causes` say answered 404: the package, which what else pnpm `told` may name, or the address of
/// what is not a registry's.
fn missing(causes: &[&str], told: &[&str]) -> Option<String> {
    let absent =
        |line: &&str| line.ends_with("Not Found - 404") || line.contains("returned HTTP 404 for ");
    let line = causes.iter().copied().find(absent)?;
    let unknown = told
        .iter()
        .find_map(|line| line.split_once(" is not in the npm registry"));
    if let Some((package, _)) = unknown {
        return Some(package.trim_start_matches("help:").trim().to_owned());
    }
    let address = line.split_whitespace().find(|word| word.contains("://"))?;
    let address = address.trim_end_matches(':');
    Some(packed(address).unwrap_or_else(|| address.to_owned()))
}

/// The package, with its version, that a registry keeps at `address`.
fn packed(address: &str) -> Option<String> {
    let address = address.replace("%2F", "/").replace("%2f", "/");
    let (path, file) = address.split_once("/-/")?;
    let (above, name) = path.rsplit_once('/')?;
    let scope = above
        .rsplit('/')
        .next()
        .filter(|scope| scope.starts_with('@'));
    let version = file
        .strip_suffix(".tgz")?
        .strip_prefix(name)?
        .strip_prefix('-')?;
    let scope = scope.map_or_else(String::new, |scope| format!("{scope}/"));
    Some(format!("{scope}{name}@{version}"))
}

/// `text` without the codes that color it.
pub fn without_colors(text: &str) -> String {
    let mut plain = String::with_capacity(text.len());
    let mut pieces = text.split("\u{1b}[");
    plain.push_str(pieces.next().unwrap_or_default());
    for piece in pieces {
        let end = piece.find(|character: char| character.is_ascii_alphabetic());
        plain.push_str(end.map_or("", |end| &piece[end + 1..]));
    }
    plain
}

#[cfg(test)]
mod tests;
