//! Text for a screen a person decides from.

/// `text` with each character that acts on a screen instead of being seen on it written as its code:
/// control characters but the end of a line, and those that reorder or split what follows them.
pub fn plain(text: &str) -> String {
    let mut plain = String::with_capacity(text.len());
    for character in text.chars() {
        if character != '\n' && acts(character) {
            plain.extend(character.escape_unicode());
        } else {
            plain.push(character);
        }
    }
    plain
}

fn acts(character: char) -> bool {
    character.is_control()
        || matches!(
            character,
            '\u{61c}'
                | '\u{200b}'
                | '\u{200e}'..='\u{200f}'
                | '\u{2028}'..='\u{202e}'
                | '\u{2060}'..='\u{206f}'
                | '\u{feff}'
        )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nothing_written_moves_hides_or_reorders_what_is_seen() {
        for (text, seen) in [
            ("two\nlines, ma\u{f1}ana", "two\nlines, ma\u{f1}ana"),
            ("\u{1b}[8mhidden\r", "\\u{1b}[8mhidden\\u{d}"),
            ("\u{9b}2J", "\\u{9b}2J"),
            ("a\u{202e}b", "a\\u{202e}b"),
        ] {
            assert_eq!(plain(text), seen);
        }
    }
}
