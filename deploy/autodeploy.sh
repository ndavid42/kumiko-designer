#!/usr/bin/env bash
# Run every few minutes by kumiko-autodeploy.timer (see deploy/README.md).
# When GitHub has a newer main, it fast-forwards this checkout. The site is static,
# so the web server serves the new files straight away; nothing needs a restart.
set -euo pipefail
cd "$(dirname "$0")/.."

git fetch -q origin main
target=$(git rev-parse origin/main)
current=$(git rev-parse HEAD)
[ "$target" = "$current" ] && exit 0

echo "Updating ${current:0:7} -> ${target:0:7}..."
git merge -q --ff-only origin/main
echo "Now serving ${target:0:7}."
