#!/bin/sh
# Installs `aikuora` as a developer does, from the files `build.sh` made instead of a Release, into
# a throwaway home. Fails unless the program runs at the version built, a new shell finds it, and the
# installer warns about another `aikuora` that comes earlier on the PATH.
#
#   try.sh <folder> <version>
set -eu
files=$(cd "${1:?the folder that holds the installer and the archives}" && pwd)
version=${2:?the version that was built}
home=$(mktemp -d)
trap 'rm -rf "$home"' EXIT
system=/usr/bin:/bin:/usr/sbin:/sbin

mkdir "$home/older"
printf '#!/bin/sh\necho an older aikuora\n' > "$home/older/aikuora"
chmod +x "$home/older/aikuora"

env -i HOME="$home" PATH="$home/older:$system" AIKUORA_DOWNLOAD_URL="file://$files" \
  sh "$files/aikuora-installer.sh" > "$home/output" 2>&1 || {
  cat "$home/output"
  exit 1
}
cat "$home/output"

expect() {
  if [ "$2" != "$3" ]; then
    echo "$1: expected \"$3\", got \"$2\"" >&2
    exit 1
  fi
}
expect "the installed program" "$("$home/.aikuora/bin/aikuora" --version)" "aikuora $version"
# The single quotes keep $HOME for the new shell.
# shellcheck disable=SC2016
found=$(env -i HOME="$home" PATH="$home/older:$system" sh -c '. "$HOME/.profile"; command -v aikuora')
expect "what a new shell runs" "$found" "$home/.aikuora/bin/aikuora"
if ! grep -q 'shadowed by other commands in your PATH: aikuora' "$home/output"; then
  echo "the installer did not warn about the aikuora earlier on the PATH" >&2
  exit 1
fi
echo "aikuora $version installs and runs"
