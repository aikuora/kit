#!/bin/sh
# Installs `aikuora` as a developer does, from the files `build.sh` made instead of a Release, into
# a throwaway home. Fails unless the program runs at the version built, a new shell finds it, and the
# installer warns about another `aikuora` that comes earlier on the PATH. Then it does the same with
# install.sh and agents.sh, each piped to `sh` in a home of its own, while stand-in/curl answers with
# those files as if they were the newest Release. A program changed after it was built must be refused.
#
#   try.sh <folder> <version>
set -eu
scripts=$(cd "$(dirname "$0")" && pwd)
repository=$(cd "$scripts/../.." && pwd)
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

# What GitHub answers: the Release, and the files of `main`, which are this checkout's.
answers=$home/answers
kit=repos/aikuora/kit
download=$answers/github.com/aikuora/kit/releases/download/cli-v$version
main=$answers/raw.githubusercontent.com/aikuora/kit/main
mkdir -p "$answers/api.github.com/$kit" "$download" "$main/tools/release" "$main/skills/aikuora"
printf '[{"tag_name": "ui-v99.0.0", "draft": false, "prerelease": false},
  {"tag_name": "cli-v%s", "draft": false, "prerelease": false}]' "$version" \
  > "$answers/api.github.com/$kit/releases?per_page=100&page=1"
cp "$files/aikuora-installer.sh" "$download"
cp "$scripts/install.sh" "$main/tools/release"
cp "$repository/skills/aikuora/SKILL.md" "$main/skills/aikuora"

# Pipes the script $1 to `sh`, in the folder `project` of a new home, `$home/$1`.
pipe() {
  mkdir -p "$home/$1/project"
  (
    cd "$home/$1/project"
    env -i HOME="$home/$1" PATH="$scripts/stand-in:$system" ANSWERS="$answers" \
      AIKUORA_DOWNLOAD_URL="file://$files" sh < "$scripts/$1"
  )
  expect "the program of $1" "$("$home/$1/.aikuora/bin/aikuora" --version)" "aikuora $version"
}
pipe install.sh
expect "what install.sh left in the folder" "$(ls -A "$home/install.sh/project")" ""
pipe agents.sh
for place in .agents .claude; do
  cmp "$repository/skills/aikuora/SKILL.md" "$home/agents.sh/project/$place/skills/aikuora/SKILL.md"
done

altered=$home/altered
mkdir "$altered"
cp "$files"/*.tar.gz "$altered"
for archive in "$altered"/*.tar.gz; do
  echo altered >> "$archive"
done
mkdir "$home/refused"
if env -i HOME="$home/refused" PATH="$scripts/stand-in:$system" ANSWERS="$answers" \
  AIKUORA_DOWNLOAD_URL="file://$altered" sh < "$scripts/install.sh"; then
  echo "a program that does not match its checksum was installed" >&2
  exit 1
fi
expect "what a refused program left" "$(ls -A "$home/refused")" ""
echo "aikuora $version installs and runs, by its installer, install.sh and agents.sh"
