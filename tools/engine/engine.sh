#!/bin/sh
# The engine this repository is tested against: Aikuora Engine's local run, from a clone of the
# engine's repository at the pinned commit below, under a Compose project of this worktree's own.
#
#   engine.sh fetch      makes target/engine a clone of the engine checked out at ENGINE_COMMIT,
#                        and reuses one already at it
#   engine.sh up         builds and starts the engine, and prints how to sign in
#   engine.sh ports      prints the host ports of the engine's services
#   engine.sh down       stops and removes the engine, volumes included
#   engine.sh contracts  fails when a copy in contracts/engine differs by one byte from the file of
#                        the same name in the checkout's contracts/external, or when that file is
#                        absent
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
ENGINE_COMMIT=5a28c876aa732f7d925f108471c16ae53a8827f6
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

contracts() {
  if [ ! -d "$engine/contracts/external" ]; then
    echo "target/engine holds no contracts: run \`sh tools/engine/engine.sh fetch\` first" >&2
    exit 1
  fi
  differ=0
  for copy in contracts/engine/*; do
    pinned=$engine/contracts/external/${copy#contracts/engine/}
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
  contracts) contracts ;;
  *)
    echo "usage: engine.sh fetch|up|ports|down|contracts" >&2
    exit 2
    ;;
esac
