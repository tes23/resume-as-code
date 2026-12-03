#!/bin/sh
# Installs git hooks that run scripts/check-leaks.sh before every commit:
#   pre-commit  checks the staged files
#   commit-msg  checks the commit message
# An existing hook is never overwritten. The script then prints the line to add to it yourself.
set -eu

root=$(git rev-parse --show-toplevel)
hooks=$(git rev-parse --git-path hooks)
case "$hooks" in /*) ;; *) hooks="$root/$hooks" ;; esac
mkdir -p "$hooks"

install_hook() {
  name="$1"
  line="$2"
  file="$hooks/$name"
  if [ -e "$file" ]; then
    if grep -q "scripts/check-leaks.sh" "$file"; then
      echo "install-hooks: $name already runs the leak check"
    else
      echo "install-hooks: $name exists, not changed. Add this line to $file yourself:"
      echo "  $line"
    fi
    return
  fi
  printf '#!/bin/sh\n# Installed by scripts/install-hooks.sh\n%s\n' "$line" > "$file"
  chmod +x "$file"
  echo "install-hooks: installed $name"
}

# The hooks skip the check on branches that do not have the script yet.
check='c="$(git rev-parse --show-toplevel)/scripts/check-leaks.sh"; [ ! -f "$c" ] || sh "$c"'
install_hook pre-commit "$check --staged"
install_hook commit-msg "$check --message \"\$1\" || exit 1"
