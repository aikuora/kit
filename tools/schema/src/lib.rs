//! Test support for the contract tests: validates JSON values against the schemas of the copies in
//! `contracts/engine/` with jsonschema, as JSON Schema Draft 2020-12, the dialect of `OpenAPI` 3.1,
//! formats included.

use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

use jsonschema::Registry;
use serde_json::{Value, json};

#[cfg(test)]
mod tests;

/// Where every document is while it is validated: `file:///contracts/<folder>/<file>`, so a
/// reference to a file beside it resolves to the file it names on disk.
const BASE: &str = "file:///contracts";
/// The digits of a percent-encoded byte.
const HEX: &[u8; 16] = b"0123456789ABCDEF";

/// Why a schema could not be used.
#[derive(Debug, thiserror::Error)]
pub enum SchemaError {
    #[error("cannot read {path}: {source}")]
    Read {
        path: String,
        source: std::io::Error,
    },
    #[error("{path} is not JSON: {source}")]
    Json {
        path: String,
        source: serde_json::Error,
    },
    #[error("{0} does not resolve")]
    Unresolved(String),
    #[error("{0}")]
    Invalid(String),
}

/// The folder of the contracts, `contracts/` at the repository's root.
#[must_use]
pub fn contracts() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../contracts")
}

/// The contract documents read so far, by path.
#[derive(Default)]
pub struct Schemas {
    documents: HashMap<PathBuf, Value>,
}

impl Schemas {
    /// Every place where `value` breaks the schema at `pointer` (such as
    /// `#/components/schemas/Call`) of the document `file`; empty when it conforms.
    ///
    /// # Errors
    ///
    /// When the document cannot be read or parsed, or the schema is not valid or does not resolve.
    pub fn validate(
        &mut self,
        file: &Path,
        pointer: &str,
        value: &Value,
    ) -> Result<Vec<String>, SchemaError> {
        self.resolve(file, pointer)?;
        let invalid = |error: &dyn std::fmt::Display| {
            SchemaError::Invalid(format!("{}{pointer}: {error}", file.display()))
        };
        let registry = Registry::new()
            .extend(self.resources(file)?)
            .and_then(jsonschema::RegistryBuilder::prepare)
            .map_err(|error| invalid(&error))?;
        let reference = json!({"$ref": format!("{}{}", uri(file), fragment(pointer))});
        let validator = jsonschema::draft202012::options()
            .with_registry(&registry)
            .should_validate_formats(true)
            .build(&reference)
            .map_err(|error| invalid(&error))?;
        Ok(validator
            .iter_errors(value)
            .map(|error| format!("${}: {error}", error.instance_path()))
            .collect())
    }

    /// The schema at `pointer` of `file`.
    ///
    /// # Errors
    ///
    /// When the document cannot be read or parsed, or the pointer names nothing.
    pub fn resolve(&mut self, file: &Path, pointer: &str) -> Result<Value, SchemaError> {
        let document = self.document(file)?;
        document
            .pointer(pointer.trim_start_matches('#'))
            .cloned()
            .ok_or_else(|| SchemaError::Unresolved(format!("{}{pointer}", file.display())))
    }

    /// `file` and every file its references name, each by its URI.
    fn resources(&mut self, file: &Path) -> Result<Vec<(String, Value)>, SchemaError> {
        let document = self.document(file)?.clone();
        let folder = file.parent().unwrap_or(Path::new(""));
        let mut found = Vec::new();
        for reference in references(&document) {
            let path = reference.split('#').next().unwrap_or_default();
            if !path.is_empty() {
                let named = folder.join(path);
                found.push((
                    uri(&named),
                    self.document(&kept(folder, named.clone()))?.clone(),
                ));
            }
        }
        found.push((uri(file), document));
        Ok(found)
    }

    fn document(&mut self, file: &Path) -> Result<&Value, SchemaError> {
        let key = file.to_path_buf();
        if !self.documents.contains_key(&key) {
            let path = file.display().to_string();
            let text = fs::read_to_string(file).map_err(|source| SchemaError::Read {
                path: path.clone(),
                source,
            })?;
            let value = serde_json::from_str(&text).map_err(|source| SchemaError::Json {
                path: path.clone(),
                source,
            })?;
            self.documents.insert(key.clone(), value);
        }
        self.documents
            .get(&key)
            .ok_or_else(|| SchemaError::Unresolved(file.display().to_string()))
    }
}

/// Where `named`, a file a document in `folder` refers to, is read: beside that document when it is
/// not where the reference says, since the engine's contracts, of two folders there, are copied into
/// one here.
fn kept(folder: &Path, named: PathBuf) -> PathBuf {
    match named.file_name() {
        Some(name) if !named.is_file() => folder.join(name),
        _ => named,
    }
}

/// Every `$ref` in `value`, as written.
fn references(value: &Value) -> Vec<String> {
    let mut found = Vec::new();
    collect(value, &mut found);
    found
}

fn collect(value: &Value, found: &mut Vec<String>) {
    match value {
        Value::Object(object) => {
            if let Some(reference) = object.get("$ref").and_then(Value::as_str) {
                found.push(reference.to_owned());
            }
            object.values().for_each(|inner| collect(inner, found));
        }
        Value::Array(items) => items.iter().for_each(|inner| collect(inner, found)),
        _ => {}
    }
}

/// The URI of the document at `file` while it is validated: its folder and its name below `BASE`.
fn uri(file: &Path) -> String {
    let name = |path: Option<&Path>| {
        path.and_then(Path::file_name)
            .map_or_else(String::new, |name| name.to_string_lossy().into_owned())
    };
    format!("{BASE}/{}/{}", name(file.parent()), name(Some(file)))
}

/// `pointer`, a JSON pointer after `#`, as a URI fragment: every character a fragment may not hold
/// raw, such as the braces of a path parameter, is percent-encoded.
fn fragment(pointer: &str) -> String {
    let mut encoded = String::new();
    for character in pointer.chars() {
        if character.is_ascii_alphanumeric() || "#-._~!$&'()*+,;=:@/?".contains(character) {
            encoded.push(character);
        } else {
            let mut bytes = [0; 4];
            for byte in character.encode_utf8(&mut bytes).bytes() {
                encoded.push('%');
                encoded.push(char::from(HEX[usize::from(byte >> 4)]));
                encoded.push(char::from(HEX[usize::from(byte & 0x0f)]));
            }
        }
    }
    encoded
}
