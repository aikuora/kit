//! Sample crate that silences unsafe code, which no file may.

/// The first byte, read through a pointer.
#[expect(unsafe_code, reason = "the pointer comes from a reference to one byte")]
#[must_use]
pub const fn first(bytes: &[u8; 1]) -> u8 {
    // SAFETY: the pointer comes from a reference to one byte.
    unsafe { *bytes.as_ptr() }
}
