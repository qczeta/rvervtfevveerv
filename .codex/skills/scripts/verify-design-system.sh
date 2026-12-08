#!/usr/bin/env bash
# Verify Olympus design system materialization in a prototype project.
# Usage: verify-design-system.sh [project-dir]
set -euo pipefail

ROOT="${1:-.}"
ROOT="$(cd "$ROOT" && pwd)"
FAIL=0

check() {
  if [[ -f "$ROOT/$1" || -d "$ROOT/$1" ]]; then
    echo "  ✔  $1"
  else
    echo "  ✖  missing: $1"
    FAIL=1
  fi
}

echo "▶ Olympus design system verification — $ROOT"
check "design-manifest.json"
check "shell-constraints.json"
check "AGENTS.md"
check "src/design-system/meta.json"
check "src/design-system/tokens"
check "src/components/zeta"
check "src/components/shadcn"
check "src/components/shadcncraft"
check "src/icons"

if [[ -f "$ROOT/tailwind.config.ts" ]]; then
  if grep -q "olympusTailwindConfig" "$ROOT/tailwind.config.ts"; then
    echo "  ✔  tailwind.config.ts uses olympusTailwindConfig"
  else
    echo "  ✖  tailwind.config.ts is not wired to olympusTailwindConfig"
    FAIL=1
  fi
else
  echo "  ✖  missing: tailwind.config.ts"
  FAIL=1
fi

COMMIT=""
if [[ -f "$ROOT/src/design-system/meta.json" ]]; then
  META_SOURCE=$(node -e "try{const m=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));console.log(m.source||m.profile||'')}catch{process.exit(1)}" "$ROOT/src/design-system/meta.json" 2>/dev/null || true)
  COMMIT=$(node -e "try{const m=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));console.log(m.commit||'')}catch{process.exit(1)}" "$ROOT/src/design-system/meta.json" 2>/dev/null || true)
  if [[ "$META_SOURCE" == "olympus" ]]; then
    echo "  ✔  meta.source/profile: $META_SOURCE"
  else
    echo "  ✖  meta does not identify Olympus"
    FAIL=1
  fi
  if [[ -n "$COMMIT" ]]; then
    echo "  ℹ  commit: ${COMMIT:0:12}"
  fi
fi

if node -e "const m=require(process.argv[1]); process.exit(JSON.stringify(m).includes('@zetaglobal/olympus/compositions') ? 0 : 1)" "$ROOT/design-manifest.json" 2>/dev/null; then
  check "src/components/olympus/compositions.ts"
  check "src/components/olympus/patterns"
fi

STALE=0
OLYMPUS_REPOSITORY="${PROTOTYPE_OLYMPUS_REPOSITORY:-}"
OLYMPUS_REF="${PROTOTYPE_OLYMPUS_REF:-main}"
if command -v git >/dev/null 2>&1 && [[ -n "$COMMIT" && -n "$OLYMPUS_REPOSITORY" ]]; then
  REMOTE_COMMIT=$(git ls-remote "$OLYMPUS_REPOSITORY" "refs/heads/$OLYMPUS_REF" 2>/dev/null | awk '{print $1}' || true)
  if [[ -n "$REMOTE_COMMIT" && "$COMMIT" != "$REMOTE_COMMIT" ]]; then
    echo "  ⚠  Olympus is stale — local ${COMMIT:0:12} → remote ${REMOTE_COMMIT:0:12}"
    echo "     Use Olympus Design Studio → Refresh design system before UI work."
    STALE=1
  elif [[ -n "$REMOTE_COMMIT" ]]; then
    echo "  ✔  matches Olympus/$OLYMPUS_REF (${COMMIT:0:12})"
  else
    echo "  ℹ  could not reach GitHub to check Olympus freshness"
  fi
elif [[ -n "$COMMIT" ]]; then
  echo "  ℹ  set PROTOTYPE_OLYMPUS_REPOSITORY to check Olympus freshness"
fi

if [[ "$FAIL" -eq 1 ]]; then
  echo ""
  echo "Use Olympus Design Studio → Refresh design system, then reopen the project."
  exit 1
fi

if [[ "$STALE" -eq 1 ]]; then
  echo ""
  echo "⚠ Olympus copy is behind GitHub main — refresh before continuing UI work."
  exit 2
fi

echo "✔ Olympus design system materialized and complete"
exit 0
