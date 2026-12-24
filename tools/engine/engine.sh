#!/bin/sh
# The engine this repository is tested against: Aikuora Engine's local run, from a clone of the
# engine's repository at the pinned commit below, under a Compose project of this worktree's own.
#
#   engine.sh fetch      makes target/engine a clone of the engine checked out at ENGINE_COMMIT,
#                        and reuses one already at it
#   engine.sh up         builds and starts the engine, and prints how to sign in
#   engine.sh ports      prints the host ports of the engine's services
#   engine.sh down       stops and removes the engine, volumes included
#   engine.sh images     builds each of the engine's images from the checkout, as
#                        aikuora-kit-e2e/<name>:local, for the test of `aikuora dev`
#   engine.sh released <tag>  copies to contracts/engine/images.json the digest of each image the
#                        engine's release <tag>, such as engine-v0.1.0, published; fails unless
#                        ENGINE_COMMIT is that release's commit, so what is tested is what is run
#   engine.sh contracts  fails when a copy in contracts/engine differs by one byte from the file of
#                        the same name in the checkout's contracts/external, or, for compose.yaml,
#                        from its deploy/dev/compose.yaml, or when that file is absent
#
# `up`, `ports` and `down` run the checkout's deploy/local/run.sh, whose header says what each
# does, with the same arguments and AIKUORA_LOCAL_PROJECT set to
# `<repo>-<cksum of this worktree's path>`, so the engine is a Compose project of this worktree's
# own, never the one a checkout of the engine runs for itself. run.sh keeps that project's keys,
# secrets and ports in target/engine/target/local/<project>/.
set -eu
# What names this repository's engine; from here on, the script is the same in each repository.
repo=kit
# renovate: datasource=git-refs depName=https://github.com/aikuora/engine currentValue=main
ENGINE_COMMIT=91bc68829e1215eaf9a2656928a8d92574328efc
url=https://github.com/aikuora/engine
cd "$(dirname "$0")/../.."
root=$(pwd)
engine=target/engine

fetch() {
  # target/engine is a repository of its own, and the variables git gives a hook, such as GIT_DIR
  # and GIT_INDEX_FILE, name this one.
  unset $(git rev-parse --local-env-vars)
  if [ "$(git -C "$engine" rev-parse -q --verify HEAD 2>/dev/null || true)" = "$ENGINE_COMMIT" ]; then
    return
  fi
  if [ ! -d "$engine/.git" ]; then
    git clone --quiet --no-checkout "$url" "$engine"
  fi
  # A clone made before the pin moved lacks the new commit.
  git -C "$engine" cat-file -e "$ENGINE_COMMIT^{commit}" 2>/dev/null ||
    git -C "$engine" fetch --quiet origin "$ENGINE_COMMIT"
  git -C "$engine" checkout --quiet --detach "$ENGINE_COMMIT"
}

run() {
  if [ ! -f "$engine/deploy/local/run.sh" ]; then
    echo "target/engine holds no engine: run \`sh tools/engine/engine.sh fetch\` first" >&2
    exit 1
  fi
  AIKUORA_LOCAL_PROJECT="$repo-$(printf '%s' "$root" | cksum | cut -d' ' -f1)" \
    sh "$engine/deploy/local/run.sh" "$@"
}

images() {
  if [ ! -f "$engine/Dockerfile" ]; then
    echo "target/engine holds no engine: run \`sh tools/engine/engine.sh fetch\` first" >&2
    exit 1
  fi
  for name in conductor vault egress sandbox model issuer keys standin; do
    docker build --quiet --target "$name" --tag "aikuora-kit-e2e/$name:local" "$engine"
  done
}

released() {
  tag=${1:?the release, such as engine-v0.1.0}
  commit=$(git ls-remote "$url" "refs/tags/$tag" "refs/tags/$tag^{}" | tail -1 | cut -f1)
  if [ "$commit" != "$ENGINE_COMMIT" ]; then
    echo "$tag is the commit ${commit:-of no tag}: set ENGINE_COMMIT to it first" >&2
    exit 1
  fi
  curl --fail --silent --show-error --location --proto '=https' \
    --output contracts/engine/images.json "$url/releases/download/$tag/images.json"
}

contracts() {
  if [ ! -d "$engine/contracts/external" ]; then
    echo "target/engine holds no contracts: run \`sh tools/engine/engine.sh fetch\` first" >&2
    exit 1
  fi
  differ=0
  for copy in contracts/engine/*; do
    case $copy in
      # Published with the engine's release, so no checkout holds it: `released` copies it.
      */images.json) continue ;;
      # What runs the engine from its images, a contract as much as its APIs are.
      */compose.yaml) pinned=$engine/deploy/dev/compose.yaml ;;
      *) pinned=$engine/contracts/external/${copy#contracts/engine/} ;;
    esac
    if [ ! -f "$copy" ]; then
      echo "contracts/engine holds no copy" >&2
      differ=1
    elif [ ! -f "$pinned" ]; then
      echo "$copy: the engine at $ENGINE_COMMIT has no such contract" >&2
      differ=1
    elif ! cmp -s "$copy" "$pinned"; then
      echo "$copy: differs from the engine's at $ENGINE_COMMIT" >&2
      differ=1
    fi
  done
  if [ "$differ" -ne 0 ]; then
    exit 1
  fi
  echo "contracts/engine equals the engine's contracts at $ENGINE_COMMIT"
}

case "${1:-}" in
  fetch) fetch ;;
  up | ports | down) run "$@" ;;
  images) images ;;
  released) released "${2:-}" ;;
  contracts) contracts ;;
  *)
    echo "usage: engine.sh fetch|up|ports|down|images|released <tag>|contracts" >&2
    exit 2
    ;;
esac
