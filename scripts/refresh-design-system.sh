#!/usr/bin/env bash
# Refresh the design system in a prototype project.
# Skips git pull and materialize when cache and project are already up to date.
# Usage: refresh-design-system.sh <project-dir>
set -euo pipefail

PROJECT_DIR="${1:-}"
[[ -n "$PROJECT_DIR" ]] || { echo "Usage: refresh-design-system.sh <project-dir>" >&2; exit 1; }
PROJECT_DIR="$(cd "$PROJECT_DIR" && pwd)"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROTOTYPE_APP_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
CLI="$PROTOTYPE_APP_ROOT/scripts/design-system-refresh-cli.js"

if [[ ! -f "$CLI" ]]; then
  echo "ERROR: design-system-refresh-cli.js not found — run npm run build:main in Prototype-app" >&2
  exit 1
fi

node "$CLI" "$PROJECT_DIR" "$PROTOTYPE_APP_ROOT"
