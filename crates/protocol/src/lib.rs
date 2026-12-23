//! The sealed credential format, whose schema is the engine's published
//! `contracts/engine/sealed.schema.json`: the type a sealer writes, and the HPKE `info` it seals with.
//! It reads only the format's fields, refuses any other, and generates the copy's schema exactly.

mod sealed;

pub use sealed::{ProviderKind, Purpose, SEALED_FORMAT, SEALED_MAX_BYTES, Sealed, sealed_info};
