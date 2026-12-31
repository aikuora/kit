//! What an address keeps secret, hidden before anything pnpm printed is shown or kept: a private
//! registry's may hold a password or a token. What only may be one is hidden too.

use super::without_colors;

const HIDDEN: &str = "***";
/// The most digits a port has.
const PORT_MAX: usize = 5;
/// What ends an address in a text.
const AROUND: [char; 5] = ['"', '\'', '`', '<', '>'];
/// What may follow an address and is not of it.
const AFTER: [char; 5] = [':', ',', ';', '.', ')'];

/// `text` with the user, the password and the query of each address in it hidden, and each line of a
/// file that is shown in part: what is left of an address there does not look like one.
pub fn hidden(text: &str) -> String {
    text.split_inclusive('\n').map(line).collect()
}

fn line(line: &str) -> String {
    let words = |text: &str| text.split_inclusive(around).map(word).collect();
    let Some((number, shown)) = line.split_once('|') else {
        return words(line);
    };
    let plain = |text: &str| without_colors(text).trim().to_owned();
    let (of, shown) = (plain(number), plain(shown));
    let numbered = !of.is_empty() && of.bytes().all(|each| each.is_ascii_digit());
    let cut = shown == "..."
        || shown.starts_with("... ")
        || shown.ends_with(" ...")
        || shown.starts_with('…')
        || shown.ends_with('…');
    if numbered && cut {
        let end = if line.ends_with('\n') { "\n" } else { "" };
        return format!("{number}| {HIDDEN}{end}");
    }
    words(line)
}

fn around(each: char) -> bool {
    each.is_whitespace() || AROUND.contains(&each)
}

fn word(word: &str) -> String {
    let kept = word.trim_end_matches(|each| around(each) || AFTER.contains(&each));
    let end = &word[kept.len()..];
    let mut told = String::with_capacity(word.len());
    let mut rest = kept;
    while let Some((before, after)) = rest.split_once("://") {
        // An address in the query of another goes with it.
        if !told.is_empty() && before.contains('?') {
            break;
        }
        told.push_str(before);
        told.push_str("://");
        rest = after;
        match user(after) {
            User::None => {}
            User::Until(at) => {
                told.push_str(HIDDEN);
                told.push('@');
                rest = &after[at..];
            }
            User::Cut => return told + HIDDEN + end,
        }
    }
    match rest.find('?').filter(|_| !told.is_empty()) {
        Some(query) => told + &rest[..=query] + HIDDEN + end,
        None => told + rest + end,
    }
}

/// The user and the password an address starts with.
enum User {
    None,
    /// They end here, after their `@`.
    Until(usize),
    /// They have no end: the address was cut short.
    Cut,
}

/// Those of `address`, without its scheme.
fn user(address: &str) -> User {
    let host = &address[..address.find(['/', '?', '#']).unwrap_or(address.len())];
    if let Some(at) = host.rfind('@') {
        return User::Until(at + 1);
    }
    // An IPv6 host has colons of its own.
    let after = host.rfind(']').map_or(host, |end| &host[end..]);
    let Some((_, port)) = after.split_once(':') else {
        return User::None;
    };
    if port.len() <= PORT_MAX && port.bytes().all(|each| each.is_ascii_digit()) {
        return User::None;
    }
    // A password that was not escaped may hold what ends a host.
    address
        .find('@')
        .map_or(User::Cut, |at| User::Until(at + 1))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn what_an_address_keeps_secret_is_hidden() {
        for (said, told) in [
            (
                "GET https://user:TOKEN@r.example/zod: 404\n",
                "GET https://***@r.example/zod: 404\n",
            ),
            (
                "git+https://TOKEN@r.example/a.git#v1",
                "git+https://***@r.example/a.git#v1",
            ),
            (
                "\"https://r.example/zod?token=TOKEN\", next",
                "\"https://r.example/zod?***\", next",
            ),
            (
                "(https://r.example/a?one=1&token=TOKEN).",
                "(https://r.example/a?***).",
            ),
            (
                "https://user:TO/K?EN@r.example/a",
                "https://***@r.example/a",
            ),
            (
                "https://a:TOKEN@one.example,https://b:TOKEN@two.example",
                "https://***@one.example,https://***@two.example",
            ),
            (
                "https://a:b@one.example/?to=https://c:TOKEN@two.example",
                "https://***@one.example/?***",
            ),
        ] {
            assert_eq!(hidden(said), told);
        }
    }

    #[test]
    fn an_address_cut_short_is_hidden_whole() {
        for (said, told) in [
            ("GET http://user:SECRETTOKE ...", "GET http://*** ..."),
            ("see http://user:123456789", "see http://***"),
            ("http://user:TOKEN/zod", "http://***"),
        ] {
            assert_eq!(hidden(said), told);
        }
        // As pnpm 10 and 11 show a file they cannot read, then as pnpm 12 does.
        for (said, told) in [
            (
                " 1 |  ... \n 3 |  ... ETTOKEN@r.example:4873/npm: bad\n-----^\n",
                " 1 | ***\n 3 | ***\n-----^\n",
            ),
            (
                " 3 |   default: \"http://user:SECRETTOKE ...\n",
                " 3 | ***\n",
            ),
            (
                "      1 | …\n      3 | …//user:SECRET@r.example/npm: bad\n        |       ^ mapping\n",
                "      1 | ***\n      3 | ***\n        |       ^ mapping\n",
            ),
        ] {
            assert_eq!(hidden(said), told);
        }
    }

    #[test]
    fn anything_else_is_left_as_it_is() {
        for said in [
            "GET https://registry.npmjs.org/@aikuora/sdk/-/sdk-0.4.0.tgz: Not Found - 404\r\n",
            "http://localhost:4873/@aikuora%2Fsdk",
            "[http://[::1]:4873/zod], http://127.0.0.1:4873, http://localhost:4873: refused",
            " 3 |   return { ...rest };\n",
            "Downloading ...",
            "Did you mean zod@4.6.7? a:b@c\n\n",
            "",
        ] {
            assert_eq!(hidden(said), said);
        }
    }
}
