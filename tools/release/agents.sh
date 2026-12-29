#!/bin/sh
# Installs the newest published `aikuora`, and teaches the coding agent of this folder to use it.
# Run it in the folder of a project:
#
#   curl --proto '=https' --tlsv1.2 -LsSf https://raw.githubusercontent.com/aikuora/kit/main/tools/release/agents.sh | sh
#
# install.sh, beside it, installs the command. This one then adds the skill `aikuora` to the project,
# and never to the home, where every project would get it. Whoever runs it reads it from a pipe, so
# nothing runs before the last line: a download cut in half does nothing.
set -eu

KIT=aikuora/kit
MAIN=https://raw.githubusercontent.com/$KIT/main
BLOBS=https://api.github.com/repos/$KIT/git/blobs
MAX_BYTES=10485760
MAX_SECONDS=120

# Codex and Cursor read a project's skills in `.agents/skills`, and Claude Code in `.claude/skills`.
AGENTS=.agents/skills/aikuora
CLAUDE=.claude/skills/aikuora
# From the folder that holds $CLAUDE to $AGENTS.
CLAUDE_TO_AGENTS=../../$AGENTS

# The same three functions in install.sh and agents.sh, up to `end of the shared functions`: each script
# arrives alone, and needs them before it can download anything. A test holds the two copies equal.
say() {
  printf '%s\n' "$*" >&2
}

fail() {
  say "aikuora was not installed: $*"
  say "Nothing was changed."
  exit 1
}

# Downloads the address $1 into the file $2 and prints the HTTP status, 000 with no answer. It fails
# unless the whole file arrived. `--proto` holds for redirects too.
fetch() {
  curl --proto '=https' --tlsv1.2 --silent --show-error --fail --location \
    --connect-timeout 30 --max-time "$MAX_SECONDS" --max-filesize "$MAX_BYTES" \
    --output "$2" --write-out '%{http_code}' "$1"
}
# end of the shared functions

# Downloads the file $1 of the repository's `main` into $2, or ends.
fetch_from_main() {
  status=$(fetch "$MAIN/$1" "$2") && return
  case $status in
    000) fail "GitHub did not answer. Check your network, and try again." ;;
    2??) fail "the download of $1 was cut. Try again." ;;
    *) fail "GitHub answered with the error $status for $MAIN/$1. Try again later." ;;
  esac
}

# Fails when a folder of the skill's, under $1, is a link that leads out of this project: writing
# through it would give the skill to every project that shares it.
stays_here() {
  here=$(pwd -P)
  for folder in "$1" "$1/skills" "$1/skills/aikuora"; do
    if [ ! -e "$folder" ] && [ ! -L "$folder" ]; then
      return 0
    fi
    # This script's own link, when the skill it leads to was deleted: it is written again.
    if [ ! -e "$folder" ] && [ "$(readlink "$folder")" = "$CLAUDE_TO_AGENTS" ]; then
      return 0
    fi
    real=$(cd "$folder" 2> /dev/null && pwd -P) || return 1
    case $real in
      "${here%/}"/*) ;;
      *) return 1 ;;
    esac
  done
}

# Prints the hash git gives to the file $1.
git_hash() {
  if command -v sha1sum > /dev/null; then
    sum=sha1sum
  else
    sum=shasum
  fi
  bytes=$(wc -c < "$1" | tr -d ' ')
  { printf 'blob %s\0' "$bytes" && cat "$1"; } | "$sum" | cut -d ' ' -f 1
}

# Puts the skill in the folder $1. A file that is there and differs is replaced only if the
# repository ever held it: any other is the person's work.
write_skill() {
  file=$1/SKILL.md
  if [ -L "$file" ] && [ ! -e "$file" ]; then
    kept=true
    say "$file is a link that leads to nothing, so it stays as it is."
    say "To take the skill, delete that link and run the same line again."
    return
  fi
  if [ -e "$file" ]; then
    if cmp -s "$work/SKILL.md" "$file"; then
      return
    fi
    status=$(fetch "$BLOBS/$(git_hash "$file")" "$work/blob" 2> /dev/null) || {
      keep "$file" "$status"
      return
    }
  fi
  # Beside the file and then renamed, so an agent never reads half of it. `mktemp` makes a file of its
  # own: one with a fixed name could be the person's, or a link to anywhere.
  mkdir -p "$1" || unwritten "$file"
  part=$(mktemp "$1/.SKILL.md.XXXXXX") || unwritten "$file"
  if ! { cat "$work/SKILL.md" > "$part" && chmod 644 "$part" && mv -f "$part" "$file"; }; then
    rm -f "$part"
    unwritten "$file"
  fi
}

unwritten() {
  say "aikuora is installed, but $1 could not be written, for the reason above."
  exit 1
}

# Says why the skill $1 stays, after GitHub answered $2 to whether it is one it published.
keep() {
  kept=true
  if [ "$2" = 404 ]; then
    say "$1 was changed after it was added, so it stays as it is."
    say "To take the new one, delete that file and run the same line again."
  else
    say "$1 stays as it is: GitHub did not say whether it is an older one or one you changed."
    say "To update it, run the same line again in an hour."
  fi
}

add_skill() {
  if [ . -ef "$HOME" ]; then
    say "This is your home folder, so no skill was added: a skill belongs to a project."
    say "To teach a coding agent, go to a project's folder and run the same line there."
    return
  fi
  if ! stays_here .agents || ! stays_here .claude; then
    say "No skill was added: .agents or .claude in this folder leads out of it, through a link."
    say "A skill belongs to one project. Make them its own folders, and run the same line again."
    return
  fi
  kept=
  write_skill "$AGENTS"
  if [ -L .claude ] || [ -L .claude/skills ] || [ -e "$CLAUDE" ] || [ -L "$CLAUDE" ]; then
    # From behind a link, a relative one would not lead to the other folder, and what is there may
    # be the person's. Often it already is the same file.
    cmp -s "$AGENTS/SKILL.md" "$CLAUDE/SKILL.md" || write_skill "$CLAUDE"
  else
    { mkdir -p .claude/skills && ln -s "$CLAUDE_TO_AGENTS" "$CLAUDE"; } || unwritten "$CLAUDE"
  fi
  if [ -n "$kept" ]; then
    say "aikuora is installed. This folder's skill was not updated."
    return
  fi
  say "This folder's coding agent has the skill aikuora, in $AGENTS and $CLAUDE."
  say "Open a new terminal here, and start your agent."
}

main() {
  command -v curl > /dev/null || fail "it needs curl. Install curl, and try again."
  [ -n "${HOME:-}" ] || fail "HOME is not set, so your home folder is not known."
  [ -w . ] || fail "this folder cannot be written. Go to your project's folder, and try again."
  # With it, `cd` could go to a folder of another place that has the same name.
  unset CDPATH
  work=$(mktemp -d) || fail "no temporary folder could be made."
  trap 'rm -rf "$work"' EXIT
  trap 'exit 130' INT
  trap 'exit 143' HUP TERM

  # Both before anything changes.
  fetch_from_main skills/aikuora/SKILL.md "$work/SKILL.md"
  fetch_from_main tools/release/install.sh "$work/install.sh"
  sh "$work/install.sh" < /dev/null || exit 1
  add_skill
}

main
