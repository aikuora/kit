#!/bin/sh
# Installs the newest published `aikuora`, the command alone:
#
#   curl --proto '=https' --tlsv1.2 -LsSf https://raw.githubusercontent.com/aikuora/kit/main/tools/release/install.sh | sh
#
# This repository releases several packages, so GitHub's "latest" release may be another's: this
# finds the newest of the command's and runs the installer that release holds, which checks the
# program's checksum. Whoever runs it reads it from a pipe, so nothing runs before the last line: a
# download cut in half does nothing.
set -eu

KIT=aikuora/kit
API=https://api.github.com/repos/$KIT
RELEASES=https://github.com/$KIT/releases
PER_PAGE=100
MAX_PAGES=10
MAX_BYTES=10485760
MAX_SECONDS=120
# What GitHub gives, by the hour, to whoever asks its API without an account.
LIMIT=60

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

# Why a download that ended with the HTTP status $1 failed.
reason() {
  case $1 in
    000) echo "GitHub did not answer. Check your network, and try again." ;;
    2??) echo "the download was cut. Try again." ;;
    403 | 429) echo "GitHub answers a network without an account $LIMIT times an hour, and this one used them all. Try again in an hour." ;;
    *) echo "GitHub answered with the error $1. Try again later." ;;
  esac
}

# Prints the tag of each release in the page $1, a JSON list, with whether it is a draft and whether
# it is a prerelease. Every release has the three fields once, and a quote inside a release's notes
# is escaped, so none of them can pass for a field.
fields() {
  tr '{,' '[\n*]' < "$1" | sed -n \
    -e 's/.*"tag_name": *"\([^"]*\)".*/tag \1/p' \
    -e 's/.*"draft": *\([a-z]*\).*/draft \1/p' \
    -e 's/.*"prerelease": *\([a-z]*\).*/prerelease \1/p' |
    awk '
      $1 == "tag" { tag[++tags] = $2 }
      $1 == "draft" { draft[++drafts] = $2 }
      $1 == "prerelease" { prerelease[++prereleases] = $2 }
      END { for (i = 1; i <= tags; i++) print tag[i], draft[i], prerelease[i] }
    '
}

# Prints the highest version of the command among the releases that `fields` printed into $1.
highest() {
  awk '$1 ~ /^cli-v[0-9]+\.[0-9]+\.[0-9]+$/ && $2 == "false" && $3 == "false" {
    print substr($1, length("cli-v") + 1)
  }' "$1" | sort -t . -k 1,1n -k 2,2n -k 3,3n | tail -n 1
}

# Sets `version` to the newest published one. GitHub lists releases from the newest, so the first
# page with one of the command's holds it.
find_version() {
  page=1
  while [ "$page" -le "$MAX_PAGES" ]; do
    status=$(fetch "$API/releases?per_page=$PER_PAGE&page=$page" "$work/page") ||
      fail "$(reason "$status")"
    fields "$work/page" > "$work/fields"
    version=$(highest "$work/fields")
    if [ -n "$version" ]; then
      return
    fi
    if [ ! -s "$work/fields" ]; then
      break
    fi
    page=$((page + 1))
  done
  fail "no published release of it was found in $RELEASES"
}

# Makes sure the installer finds `sha256sum`: without it, it skips the program's checksum and only
# says so. Some versions of macOS bring `shasum` alone.
need_checksums() {
  if command -v sha256sum > /dev/null; then
    return
  fi
  command -v shasum > /dev/null ||
    fail "it needs sha256sum or shasum, to check what it downloads. Install one, and try again."
  mkdir "$work/bin"
  printf '#!/bin/sh\nexec shasum -a 256 "$@"\n' > "$work/bin/sha256sum"
  chmod +x "$work/bin/sha256sum"
  PATH=$work/bin:$PATH
}

main() {
  command -v curl > /dev/null || fail "it needs curl. Install curl, and try again."
  work=$(mktemp -d) || fail "no temporary folder could be made."
  trap 'rm -rf "$work"' EXIT
  trap 'exit 130' INT
  trap 'exit 143' HUP TERM

  need_checksums
  find_version
  installer=$work/aikuora-installer.sh
  status=$(fetch "$RELEASES/download/cli-v$version/aikuora-installer.sh" "$installer") ||
    fail "$(reason "$status")"
  if ! sh "$installer" < /dev/null; then
    say "The installer of aikuora $version failed, for the reason above."
    exit 1
  fi
}

main
