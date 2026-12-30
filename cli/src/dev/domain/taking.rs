//! Which calls of a list an answer takes out: by the numbers a person types, or by the ids a program
//! sends.

use std::collections::BTreeSet;
use std::ops::RangeInclusive;

use super::Refusal;
use crate::talk::List;

/// The places `line` names in a list of `count` calls, such as `2, 5-7`; `None` when it says anything else.
pub fn places(line: &str, count: usize) -> Option<Vec<usize>> {
    let named = line.split([',', ' ']).filter(|word| !word.is_empty());
    let ranges: Vec<_> = named
        .map(|word| range(word, count))
        .collect::<Option<_>>()?;
    let places: Vec<usize> = ranges.into_iter().flatten().collect();
    (!places.is_empty()).then_some(places)
}

fn range(word: &str, count: usize) -> Option<RangeInclusive<usize>> {
    let (first, last) = word.split_once('-').unwrap_or((word, word));
    let (first, last) = (first.parse().ok()?, last.parse().ok()?);
    (1 <= first && first <= last && last <= count).then_some(first..=last)
}

/// `out` after a person named `places`: each of them is taken out, or put back when it was out.
pub fn turned(list: &List, out: &[String], places: Vec<usize>) -> Vec<String> {
    let named: BTreeSet<usize> = places.into_iter().collect();
    let calls = (1..).zip(&list.calls).filter(|(place, listed)| {
        // Out after it, when it was out or was named, but not both.
        out.contains(&listed.id) != named.contains(place)
    });
    calls.map(|(_, listed)| listed.id.clone()).collect()
}

/// The question of `list`, which says how many calls would leave and which would not, and which list it
/// is when others were shown after it.
pub fn prompt(list: &List, out: &[String]) -> String {
    let count = list.calls.len();
    let left = count.saturating_sub(out.len());
    let mut these = if count == 1 {
        "this call".to_owned()
    } else {
        format!("these {count} calls")
    };
    if list.of > 1 {
        these = format!("{these} of list {} of {}", list.number, list.of);
    }
    if out.is_empty() {
        return format!("Approve {these}? A number, such as 2 or 5-7, takes calls out. [y/N] ");
    }
    if left == 0 {
        return format!(
            "None of {these} is left, so nothing is sent. A number puts one back; Enter rejects. "
        );
    }
    let without = spans(list, out);
    format!(
        "Approve {left} of {these}, without {without}? A number takes one out or puts it back. [y/N] "
    )
}

/// The places of `out` in `list`, those in a row as one span: `2, 5-7`.
fn spans(list: &List, taken: &[String]) -> String {
    let mut spans: Vec<(usize, usize)> = Vec::new();
    for (place, listed) in (1..).zip(&list.calls) {
        if !taken.contains(&listed.id) {
            continue;
        }
        match spans.last_mut() {
            Some((_, end)) if *end + 1 == place => *end = place,
            _ => spans.push((place, place)),
        }
    }
    let written = spans.into_iter().map(|(first, last)| {
        if first == last {
            first.to_string()
        } else {
            format!("{first}-{last}")
        }
    });
    written.collect::<Vec<_>>().join(", ")
}

/// The calls of `list` that an answer with `sent` takes out. Approving says it even when none is, so a
/// program that does not know lists never approves one; each is one of the list, named once.
pub fn taken(
    list: &List,
    approve: bool,
    sent: Option<Vec<String>>,
) -> Result<Vec<String>, Refusal> {
    let Some(sent) = sent else {
        return if approve {
            Err(Refusal::unfit(
                "a list of calls is approved only with taken_out, the ids of the calls taken out, even with none",
            ))
        } else {
            Ok(Vec::new())
        };
    };
    let known: BTreeSet<&str> = list.calls.iter().map(|call| call.id.as_str()).collect();
    let named: BTreeSet<&str> = sent.iter().map(String::as_str).collect();
    if named.len() == sent.len() && named.is_subset(&known) {
        Ok(sent)
    } else {
        Err(Refusal::unfit(
            "taken_out names a call that the question does not hold, or one twice",
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::talk::{Tree, listed};

    fn list(count: usize) -> List {
        let tree: Tree = serde_json::from_value(listed(&vec!["one"; count])).unwrap();
        tree.list().unwrap()
    }

    fn ids(places: &[usize]) -> Vec<String> {
        places.iter().map(|each| format!("write-{each}")).collect()
    }

    #[test]
    fn only_numbers_of_the_list_name_calls() {
        for (line, named) in [
            ("2", Some(vec![2])),
            ("1, 3-5 7", Some(vec![1, 3, 4, 5, 7])),
            ("", None),
            (",", None),
            ("0", None),
            ("8", None),
            ("3-1", None),
            ("1-8", None),
            ("-2", None),
            ("2 please", None),
            ("y", None),
            ("99999999999999999999999", None),
        ] {
            assert_eq!(places(line, 7), named, "{line}");
        }
    }

    #[test]
    fn a_number_takes_a_call_out_and_the_same_one_puts_it_back() {
        let list = list(7);
        let out = turned(&list, &[], vec![2, 5, 6, 7]);
        assert_eq!(out, ids(&[2, 5, 6, 7]));
        assert!(prompt(&list, &out).starts_with("Approve 3 of these 7 calls, without 2, 5-7? "));
        let out = turned(&list, &out, vec![6, 1, 1]);
        assert_eq!(out, ids(&[1, 2, 5, 7]));
        let all = turned(&list, &[], (1..=7).collect());
        assert!(prompt(&list, &all).starts_with("None of these 7 calls is left, "));
        assert!(prompt(&list, &[]).starts_with("Approve these 7 calls? "));
        let mut second = list;
        (second.number, second.of) = (2, 3);
        assert!(prompt(&second, &[]).starts_with("Approve these 7 calls of list 2 of 3? "));
    }

    #[test]
    fn a_program_that_does_not_say_what_it_takes_out_approves_nothing() {
        let list = list(3);
        assert_eq!(taken(&list, true, Some(ids(&[2]))), Ok(ids(&[2])));
        assert_eq!(taken(&list, true, Some(vec![])), Ok(vec![]));
        assert_eq!(taken(&list, false, None), Ok(vec![]));
        for sent in [None, Some(ids(&[4])), Some(ids(&[1, 1]))] {
            assert_eq!(taken(&list, true, sent).unwrap_err().code, -32602);
        }
    }
}
