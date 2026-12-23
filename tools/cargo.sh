#!/bin/sh
# Runs cargo with the given arguments. On a developer's machine it compiles through sccache, whose
# cache holds at most 4 GB so the Mac's disk does not fill; the CI caches with rust-cache instead.
# GitHub Actions is told apart by GITHUB_ACTIONS as well as CI, since the nightly run unsets CI so
# that moon runs every task. sccache runs by its path: proto's shim would look for `.prototools`
# in each crate's folder.
set -eu
if [ -z "${CI:-}" ] && [ -z "${GITHUB_ACTIONS:-}" ]; then
  RUSTC_WRAPPER="$(proto bin sccache --reporter text)"
  SCCACHE_CACHE_SIZE=4G
  export RUSTC_WRAPPER SCCACHE_CACHE_SIZE
fi
exec cargo "$@"
