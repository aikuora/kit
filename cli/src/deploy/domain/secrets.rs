//! What an address keeps secret, hidden before anything pnpm printed is shown or kept: a private
//! registry's may hold a password or a token.

const HIDDEN: &str = "***";
/// What ends an address in a text.
const AROUND: [char; 5] = ['"', '\'', '`', '<', '>'];
/// What may follow an address and is not of it.
const AFTER: [char; 5] = [':', ',', ';', '.', ')'];

/// `text` with the user, the password and the query of each address in it hidden.
pub fn hidden(text: &str) -> String {
    text.split_inclusive(around).map(word).collect()
}

fn around(each: char) -> bool {
    each.is_whitespace() || AROUND.contains(&each)
}

fn word(word: &str) -> String {
    let mut told = String::with_capacity(word.len());
    let mut rest = word;
    while let Some((before, after)) = rest.split_once("://") {
        told.push_str(before);
        told.push_str("://");
        rest = &after[user(after)..];
        if rest.len() < after.len() {
            told.push_str(HIDDEN);
            told.push('@');
        }
    }
    let query = rest.find('?').filter(|_| !told.is_empty());
    let Some(query) = query else {
        return told + rest;
    };
    let kept = rest.trim_end_matches(|each| around(each) || AFTER.contains(&each));
    let end = &rest[kept.len().max(query + 1)..];
    told + &rest[..=query] + HIDDEN + end
}

/// How much of `address`, without its scheme, is its user and password.
fn user(address: &str) -> usize {
    let host = address.find(['/', '?', '#']).unwrap_or(address.len());
    let at = address[..host].rfind('@').or_else(|| {
        // A password that was not escaped may hold what ends a host.
        let (_, port) = address[..host].split_once(':')?;
        let is_port = port.chars().all(|each| each.is_ascii_digit());
        address.find('@').filter(|_| !is_port)
    });
    at.map_or(0, |at| at + 1)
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
                "https://***@one.example/?to=https://***@two.example",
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
            "Did you mean zod@4.6.7? a:b@c\n\n",
            "",
        ] {
            assert_eq!(hidden(said), said);
        }
    }
}
