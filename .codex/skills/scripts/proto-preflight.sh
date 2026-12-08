#!/usr/bin/env bash
# Olympus Design Studio writes .proto/preflight.json — this script only displays it.
set -euo pipefail
ROOT="${1:-.}"
FILE="$ROOT/.proto/preflight.json"
if [[ ! -f "$FILE" ]]; then
  echo "✖ Missing $FILE — open this project in Olympus Design Studio to run preflight." >&2
  exit 1
fi
cat "$FILE"
