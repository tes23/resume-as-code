#!/bin/sh
# Stops private words (your name, employers, e-mail, phone, ...) from reaching the repository.
#
# The word list is one entry per line, matched case-insensitively as plain text.
# Empty lines and lines starting with # are ignored. It is read from $CV_LEAK_WORDLIST,
# or else cv/private/check-leaks.txt. Without a word list the check does nothing.
# Matches are reported as file and line only, the matched word is never printed.
#
# Usage: sh scripts/check-leaks.sh [--staged | --all | --history | --message <file>]
#   --staged          staged files: content and names (default, used by the pre-commit hook)
#   --all             every tracked and untracked, not ignored file in the working tree
#   --history         every commit on branches, tags and remote branches (not stashes):
#                     file contents and commit messages
#   --message <file>  a commit message file (used by the commit-msg hook)
set -eu
# Split command output on newlines only, so file names may contain spaces.
IFS='
'

mode="${1:---staged}"
root=$(git rev-parse --show-toplevel)
list="${CV_LEAK_WORDLIST:-$root/cv/private/check-leaks.txt}"

if [ ! -f "$list" ]; then
  echo "check-leaks: no word list at $list, skipping"
  exit 0
fi

words=$(mktemp)
trap 'rm -f "$words"' EXIT
grep -v -e '^[[:space:]]*#' -e '^[[:space:]]*$' "$list" | sed 's/[[:space:]]*$//' > "$words" || true
if [ ! -s "$words" ]; then
  echo "check-leaks: word list is empty, skipping"
  exit 0
fi

found=0
report() { echo "  $1"; found=1; }

# Resolve the message file before changing to the repository root.
msg=""
if [ "$mode" = "--message" ]; then
  msg="$(cd "$(dirname "${2:?--message needs a file}")" && pwd)/$(basename "$2")"
fi

cd "$root"
case "$mode" in
  --staged)
    files=$(git -c core.quotePath=false diff --cached --name-only --diff-filter=ACMR)
    for f in $files; do
      if printf '%s\n' "$f" | grep -q -i -F -f "$words"; then report "$f (file name)"; fi
      for n in $(git show ":$f" | grep -I -n -i -F -f "$words" | cut -d: -f1); do report "$f:$n"; done
    done
    ;;
  --all)
    for f in $(git -c core.quotePath=false ls-files -co --exclude-standard); do
      [ -f "$f" ] || continue
      if printf '%s\n' "$f" | grep -q -i -F -f "$words"; then report "$f (file name)"; fi
      for n in $(grep -I -n -i -F -f "$words" "$f" | cut -d: -f1); do report "$f:$n"; done
    done
    ;;
  --history)
    revs=$(git rev-list --branches --tags --remotes)
    if [ -n "$revs" ]; then
      # One line per commit and file that contains a word: <commit>:<path>
      for hit in $(git grep -I -l -i -F -f "$words" $revs -- || true); do report "$hit"; done
      for rev in $revs; do
        if git log -1 --format=%B "$rev" | grep -q -i -F -f "$words"; then report "$rev (commit message)"; fi
      done
    fi
    ;;
  --message)
    for n in $(grep -v '^#' "$msg" | grep -n -i -F -f "$words" | cut -d: -f1); do report "commit message line $n"; done
    ;;
  *)
    echo "usage: sh scripts/check-leaks.sh [--staged | --all | --history | --message <file>]" >&2
    exit 2
    ;;
esac

if [ "$found" -ne 0 ]; then
  echo "check-leaks: private words found at the places above. Remove them before committing." >&2
  exit 1
fi
echo "check-leaks: no private words found ($mode)"
