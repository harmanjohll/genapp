#!/bin/bash
# Ship one change to the course: check it, open a pull request, merge it, and wait until it is live (v0.51).
#
#   201/tools/ship.sh "201 v0.51: what changed" body.md 0.51
#
# Run it from anywhere in the repository, on the branch that holds the change, with the change committed.
# The first argument is the pull request's title, the second a file holding its description, and the third the
# version in the page footer; leave the third out for a change that does not move the version, such as an audit.
#   CHECKED=1  skips the checks, when they have just passed on this very commit.
#   RESET=1    moves this branch on to the new main once merged, so the next change starts from what is live.
# It needs git, Node, curl, and the GitHub CLI (gh) signed in with write access to the repository.
set -euo pipefail

TITLE="${1:?Please give a title for the pull request}"
BODY="${2:?Please give a file that holds the pull request description}"
VER="${3:-}"
[ -f "$BODY" ] || { echo "There is no file at $BODY."; exit 1; }
BODY="$(cd "$(dirname "$BODY")" && pwd)/$(basename "$BODY")"

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
REPO="$(git remote get-url origin | sed -E 's#\.git$##; s#.*[:/]([^/:]+)/([^/]+)$#\1/\2#')"
SITE="https://${REPO%%/*}.github.io/${REPO#*/}/201/"

[ "$BRANCH" != main ] || { echo "Please ship from a branch, not from main."; exit 1; }
[ -z "$(git status --porcelain -- 201)" ] || { echo "201/ has changes that are not committed yet. Please commit them first."; exit 1; }
if [ -n "$VER" ] && ! grep -q "<span data-version>$VER</span>" 201/index.html; then
  echo "The footer in 201/index.html does not show version $VER yet."; exit 1
fi

if [ "${CHECKED:-}" != 1 ]; then
  echo "Running the checks; this takes about eight minutes."
  LAST="$(node 201/tools/check.mjs 2>&1 | tail -1 || true)"
  echo "$LAST"
  case "$LAST" in
    "All "*" PASS") ;;
    *) echo "Not every check passed, so nothing was shipped."; exit 1 ;;
  esac
fi

git push -q -u origin "$BRANCH"
N="$(gh api "repos/$REPO/pulls" -f title="$TITLE" -f head="$BRANCH" -f base=main -F body=@"$BODY" --jq .number)"
echo "Opened pull request $N."

STATE=""
for _ in $(seq 1 24); do
  STATE="$(gh api "repos/$REPO/pulls/$N" --jq .mergeable_state)"
  [ "$STATE" = clean ] && break
  sleep 5
done
[ "$STATE" = clean ] || { echo "Pull request $N cannot merge yet (GitHub says $STATE). Please look at it on GitHub."; exit 1; }
gh api -X PUT "repos/$REPO/pulls/$N/merge" -f merge_method=merge -f commit_title="$TITLE (#$N)" --jq .merged >/dev/null
echo "Merged pull request $N."

if [ "${RESET:-}" = 1 ]; then
  git fetch -q origin main
  git checkout -q -B "$BRANCH" origin/main
  git push -q --force-with-lease origin "$BRANCH"
  echo "$BRANCH now starts from the new main."
fi

if [ -n "$VER" ]; then
  echo "Waiting for version $VER to show at $SITE"
  for _ in $(seq 1 40); do
    if curl -s "$SITE?n=$RANDOM" | grep -q "data-version>$VER<"; then echo "Live: version $VER."; exit 0; fi
    sleep 15
  done
  echo "Version $VER is not live after ten minutes. GitHub Pages may be slow; please look at the repository's Pages settings."
  exit 1
fi
