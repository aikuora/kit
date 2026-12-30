//! What waits to be written to the program that runs this command. It is written on a thread of its
//! own, so a program that is slow to read, or no longer does, never holds the run nor its stop.

use std::io::Write;
use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::mpsc::{Receiver, Sender, SyncSender, channel, sync_channel};
use std::time::Duration;

/// How much may wait unread, in bytes. A program that leaves more is taken for gone.
const UNREAD_MAX_BYTES: usize = 64 * 1024 * 1024;

/// What the thread that writes is asked for.
enum Item {
    Line(String),
    /// Everything before this was written.
    Written(SyncSender<()>),
}

#[derive(Clone)]
pub struct Outbox {
    items: Sender<Item>,
    unread: Arc<AtomicUsize>,
}

impl Outbox {
    pub fn to(out: impl Write + Send + 'static) -> Self {
        let (items, waiting) = channel();
        let unread = Arc::new(AtomicUsize::new(0));
        let left = Arc::clone(&unread);
        std::thread::spawn(move || write(out, &waiting, &left));
        Self { items, unread }
    }

    /// Puts one message after those that wait; whether it fits. What does not fit is lost, so whoever
    /// reads is no longer told everything.
    #[must_use]
    pub fn send(&self, line: String) -> bool {
        let size = line.len();
        if self.unread.fetch_add(size, Ordering::Relaxed) + size > UNREAD_MAX_BYTES {
            return false;
        }
        // Its end is broken, so nobody reads: the end of the input says it.
        let _ = self.items.send(Item::Line(line));
        true
    }

    /// Waits until everything sent was written, or `most` passed.
    pub fn flush(&self, most: Duration) {
        let (done, written) = sync_channel(1);
        if self.items.send(Item::Written(done)).is_ok() {
            let _ = written.recv_timeout(most);
        }
    }
}

/// Writes each line whole, until nobody sends or nobody reads.
fn write(mut out: impl Write, waiting: &Receiver<Item>, unread: &AtomicUsize) {
    for item in waiting {
        match item {
            Item::Line(line) => {
                let written = out.write_all(line.as_bytes()).and_then(|()| out.flush());
                if written.is_err() {
                    return;
                }
                unread.fetch_sub(line.len(), Ordering::Relaxed);
            }
            Item::Written(done) => drop(done.send(())),
        }
    }
}

#[cfg(test)]
mod tests {
    use std::io::{BufRead, BufReader, pipe};
    use std::time::Instant;

    use super::*;

    #[test]
    fn what_is_sent_is_written_in_order_before_a_flush_ends() {
        let (reader, writer) = pipe().unwrap();
        let outbox = Outbox::to(writer);
        assert!(outbox.send("one\n".to_owned()));
        assert!(outbox.clone().send("two\n".to_owned()));
        outbox.flush(Duration::from_secs(10));
        assert_eq!(outbox.unread.load(Ordering::Relaxed), 0);
        let lines = BufReader::new(reader).lines().take(2);
        assert_eq!(
            lines.map(Result::unwrap).collect::<Vec<_>>(),
            ["one", "two"]
        );
    }

    #[test]
    fn a_program_that_never_reads_holds_nobody_and_is_found_gone() {
        let (_reader, writer) = pipe().unwrap();
        let outbox = Outbox::to(writer);
        let line = "a".repeat(UNREAD_MAX_BYTES / 4);
        let fit = (0..5).map(|_| outbox.send(line.clone()));
        assert_eq!(fit.collect::<Vec<_>>(), [true, true, true, true, false]);
        let started = Instant::now();
        outbox.flush(Duration::from_millis(50));
        assert!(started.elapsed() < Duration::from_secs(10));
    }
}
