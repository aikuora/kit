#!/bin/sh
# Builds what a release of `aikuora` attaches, with cargo-dist, into target/distrib. The release
# workflow and a developer run it the same way, and it publishes nothing.
#
#   build.sh version          prints the version of the crate `cli`, which every file carries
#   build.sh binary <target>  builds the program for one Rust target and packs it with its checksum
#   build.sh installer        writes the shell installer, which holds the checksum of every archive
#                             `binary` left here, whichever machine built it, and sha256.sum, beside
#                             the schema of `aikuora dev --stdio`
set -eu
cd "$(dirname "$0")/../.."
built=target/distrib
# What each archive's build says of it, its checksum included, kept out of `built` until the
# installer is made: a build copies what every manifest it finds there says into its own, so a
# target built again would go on with its old checksum in the others'.
manifests=$built/manifests

# `--locked`, which cargo-dist does not pass to its own build, refuses a Cargo.lock that the crate's
# version or dependencies left behind, so what is built is what the lockfile says.
version() {
  metadata=$(cargo metadata --locked --format-version 1) || return
  printf '%s' "$metadata" |
    jq --raw-output '.packages[] | select(.name == "cli" and .source == null) | .version'
}

# cargo-dist reads the tag `cli-v0.1.0` as a package named `cli`, and the released one is named
# `aikuora`, so it is given the version alone, and dist-workspace.toml puts `cli-` back in the
# address the installer downloads from.
build() {
  tag=v$(version)
  mkdir -p "$manifests"
  # Written whole or not at all: `installer` reads every manifest there.
  dist build --tag="$tag" --output-format=json "$@" > "$manifests/part"
}

case "${1:-}" in
  version) version ;;
  binary)
    target=${2:?the Rust target, such as aarch64-apple-darwin}
    build --artifacts=local --target="$target"
    mv "$manifests/part" "$manifests/$target-dist-manifest.json"
    ;;
  installer)
    cp "$manifests"/*-dist-manifest.json "$built"
    build --artifacts=global
    rm "$manifests/part" "$built"/*-dist-manifest.json
    cp contracts/command.schema.json "$built"
    ;;
  *)
    echo "usage: build.sh version|binary <target>|installer" >&2
    exit 2
    ;;
esac
