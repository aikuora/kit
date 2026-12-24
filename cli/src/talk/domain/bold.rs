//! An agent's words without the marks of their Markdown bold, which a terminal does not draw.

const MARK: &str = "**";
/// What may come right before a bold, apart from a space.
const BEFORE: &str = "(\"'«“‘¿¡—";

/// `text` without its marks of bold. One in code, or that opens or closes on a path or beside a
/// word, is no bold and stays, as in `2**3` and `**/node_modules/**`.
pub fn unmarked(text: &str) -> String {
    let mut fenced = false;
    let mut shown = Vec::new();
    for line in text.lines() {
        let start = line.trim_start();
        let fence = start.starts_with("```") || start.starts_with("~~~");
        fenced ^= fence;
        if fence || fenced {
            shown.push(line.to_owned());
        } else {
            shown.push(unmarked_line(line));
        }
    }
    shown.join("\n")
}

/// A line without the marks of each pair where the first opens a bold and the next one closes it.
fn unmarked_line(line: &str) -> String {
    let mut shown = String::new();
    let mut written = 0;
    let mut opened: Option<usize> = None;
    for at in marks(line) {
        if let Some(open) = opened
            && let bold = &line[open + MARK.len()..at]
            && closes(bold, &line[at + MARK.len()..])
        {
            shown.push_str(&line[written..open]);
            shown.push_str(bold);
            written = at + MARK.len();
            opened = None;
        } else {
            opened = opens(&line[..at], &line[at + MARK.len()..]).then_some(at);
        }
    }
    shown + &line[written..]
}

/// Where each mark outside code is.
fn marks(line: &str) -> Vec<usize> {
    let mut found = Vec::new();
    let mut from = 0;
    while let Some(next) = line[from..].find(['*', '`']) {
        let at = from + next;
        let here = &line[at..];
        if here.starts_with(MARK) {
            found.push(at);
            from = at + MARK.len();
        } else if here.starts_with('`') {
            // Code ends at as many ticks as it starts with; without them, they are only ticks.
            let ticks = here.len() - here.trim_start_matches('`').len();
            let (tick, inside) = here.split_at(ticks);
            from = at + ticks + inside.find(tick).map_or(0, |end| end + ticks);
        } else {
            from = at + 1;
        }
    }
    found
}

fn opens(before: &str, inside: &str) -> bool {
    let last = before.chars().next_back();
    last.is_none_or(|last| last.is_whitespace() || BEFORE.contains(last))
        && !inside.starts_with(|first: char| first.is_whitespace() || first == '/')
}

fn closes(bold: &str, after: &str) -> bool {
    !bold.is_empty()
        && !bold.ends_with(|last: char| last.is_whitespace() || last == '/')
        && !after.starts_with(char::is_alphanumeric)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bold_loses_its_marks() {
        for (text, said) in [
            ("It was **not** saved.", "It was not saved."),
            ("1. **One**: a\n**Two `x`** b", "1. One: a\nTwo `x` b"),
            ("(**a b**) ¿**c**? ***d*** **e", "(a b) ¿c? *d* **e"),
            ("**Note:**text **other** x", "**Note:**text other x"),
        ] {
            assert_eq!(unmarked(text), said);
        }
    }

    #[test]
    fn what_is_not_bold_stays_as_it_is() {
        for text in [
            "2**3 + 4**5, a ** b ** c ****",
            r#""exclude": ["**/node_modules/**", "**/dist/**"]"#,
            "src/**/*.ts **/*.ts,**/*.js **/target/**",
            "Run `cp **a** b` or ``x ` **y** z``",
            "```\n**a**\n```\n~~~py\nf(**a)\n~~~",
        ] {
            assert_eq!(unmarked(text), text);
        }
        assert_eq!(unmarked("```\n**a**\n```\n**b**"), "```\n**a**\n```\nb");
        assert_eq!(unmarked("a ` tick **b**"), "a ` tick b");
    }
}
