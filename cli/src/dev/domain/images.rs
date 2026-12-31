//! The engine's images: each one the engine's release published, by its digest, so what runs is what
//! was released whatever its tag comes to name.

use std::collections::BTreeMap;

use serde::Deserialize;

use crate::deploy::digest;

/// Each engine program of the Compose file, run from the image `AIKUORA_IMAGE_<NAME>` names.
pub const PROGRAMS: [&str; 8] = [
    "conductor",
    "vault",
    "egress",
    "sandbox",
    "model",
    "issuer",
    "keys",
    "standin",
];
/// What the engine's release lists; empty while none is published.
const PUBLISHED: &str = include_str!("../../../../contracts/engine/images.json");

/// The image of each engine program.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Images(BTreeMap<&'static str, String>);

#[derive(Deserialize)]
struct Published {
    images: BTreeMap<String, Image>,
}

#[derive(Deserialize)]
struct Image {
    image: String,
    digest: String,
}

impl Images {
    /// The published ones, or `None` when this build was made before the engine published them all.
    pub fn published() -> Option<Self> {
        Self::listed(PUBLISHED)
    }

    fn listed(list: &str) -> Option<Self> {
        let list: Published = serde_json::from_str(list).ok()?;
        let named = PROGRAMS.map(|program| {
            let Image { image, digest } = list.images.get(program)?;
            Some((program, format!("{image}@{digest}")))
        });
        named.into_iter().collect::<Option<_>>().map(Self)
    }

    /// Those `pattern` names, `{name}` standing for each program's.
    pub fn named(pattern: &str) -> Self {
        let named = PROGRAMS.map(|program| (program, pattern.replace("{name}", program)));
        Self(named.into())
    }

    /// What tells this engine from another: its images, by the names it runs them from.
    pub fn engine(&self) -> String {
        let named: Vec<&str> = self.0.values().map(String::as_str).collect();
        digest(&named.join("\n"))
    }

    /// The setting the Compose file reads each image from, and the image.
    pub fn settings(&self) -> impl Iterator<Item = (String, String)> {
        self.0.iter().map(|(program, image)| {
            let setting = format!("AIKUORA_IMAGE_{}", program.to_uppercase());
            (setting, image.clone())
        })
    }
}

#[cfg(test)]
mod tests {
    use serde_json::{Value, json};

    use super::*;

    fn release(programs: &[&str]) -> String {
        let images = programs.iter().map(|program| {
            let image = json!({
                "image": format!("registry.example/{program}"),
                "digest": format!("sha256:{}", "0".repeat(64)),
                "platforms": ["linux/amd64", "linux/arm64"],
            });
            ((*program).to_owned(), image)
        });
        json!({"images": Value::Object(images.collect())}).to_string()
    }

    #[test]
    fn every_image_is_named_by_its_digest_or_none_is() {
        let images = Images::listed(&release(&PROGRAMS)).unwrap();
        for (setting, image) in images.settings() {
            assert!(image.contains("@sha256:"), "{setting} {image}");
        }
        assert_eq!(images.settings().count(), PROGRAMS.len());
        assert_ne!(images.engine(), Images::named("{name}:local").engine());
        assert_eq!(Images::listed(&release(&PROGRAMS[1..])), None);
    }

    #[test]
    fn this_repositorys_list_is_whole_or_empty() {
        let list: Published = serde_json::from_str(PUBLISHED).unwrap();
        assert_eq!(Images::published().is_none(), list.images.is_empty());
    }
}
