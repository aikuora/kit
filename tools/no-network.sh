#!/bin/sh
# Proves that a test needs no network once what it uses is downloaded: runs the test's program once
# with the network, then again with every destination dropped but this machine's own and Docker's
# networks, and fails if either run fails. The test leaves nothing running between the two, and is
# the one that limits how long each start may take.
#
#   no-network.sh <program> [<argument>...]
#
# It changes the machine's firewall, so it runs only on GitHub's Linux runners, which are thrown
# away. The runner itself is cut off too: it goes on once the rules are gone, before GitHub gives it
# up for lost, so the second run is stopped after LIMIT.
set -eu
LIMIT=480
# Answers at a fixed address and port, from this machine and from a container, or not at all.
OUTSIDE=registry.npmjs.org
CONTAINER=busybox:1.37.0
if [ "${GITHUB_ACTIONS:-}" != true ] || [ "$(uname)" != Linux ]; then
  echo "no-network.sh changes the firewall: it runs only on GitHub's Linux runners" >&2
  exit 2
fi
: "${1:?the program of the test}"

# Docker sends what leaves its containers through DOCKER-USER before any rule of its own; where it
# has made no such chain, as for IPv6 when it is off, FORWARD is all there is.
forwarded() {
  if sudo "$1" --wait --list DOCKER-USER --numeric > /dev/null 2>&1; then
    echo DOCKER-USER
  else
    echo FORWARD
  fi
}

cut_off() {
  for tables in iptables ip6tables; do
    sudo "$tables" --wait --new-chain NO-NETWORK
    # This machine, Docker's default network, and each network a Compose project makes.
    for inside in lo docker0 br-+; do
      sudo "$tables" --wait --append NO-NETWORK --out-interface "$inside" --jump RETURN
    done
    sudo "$tables" --wait --append NO-NETWORK --jump DROP
    sudo "$tables" --wait --insert OUTPUT --jump NO-NETWORK
    sudo "$tables" --wait --insert "$(forwarded "$tables")" --jump NO-NETWORK
  done
}

restore() {
  for tables in iptables ip6tables; do
    sudo "$tables" --wait --delete OUTPUT --jump NO-NETWORK
    sudo "$tables" --wait --delete "$(forwarded "$tables")" --jump NO-NETWORK
    sudo "$tables" --wait --flush NO-NETWORK
    sudo "$tables" --wait --delete-chain NO-NETWORK
  done 2> /dev/null || true
}

from_here() {
  curl --silent --output /dev/null --max-time 5 --resolve "$OUTSIDE:443:$address" "https://$OUTSIDE"
}

from_a_container() {
  docker run --rm "$CONTAINER" nc -z -w 5 "$address" 443
}

timed() {
  name=$1
  shift
  started=$(date +%s)
  "$@"
  echo "$name: $(($(date +%s) - started)) s" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
}

docker pull --quiet "$CONTAINER"
address=$(getent ahostsv4 "$OUTSIDE" | awk 'NR == 1 { print $1 }')
# Both reach it now, so not reaching it below is the firewall's doing.
from_here
from_a_container
timed "With the network, downloads included" "$@"

trap restore EXIT
trap 'exit 1' HUP INT TERM
cut_off
if from_here || from_a_container; then
  echo "the network is still reachable" >&2
  exit 1
fi
timed "With no network" timeout --kill-after 10 "$LIMIT" "$@"
