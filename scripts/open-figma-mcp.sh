#!/usr/bin/env bash
# Usage: bash scripts/open-figma-mcp.sh [figma-file-url]
set -euo pipefail

figma_url="${1:-}"
if [[ -z "$figma_url" ]]; then exec /usr/bin/open -a Figma; fi
figma_link='^https://(www\.)?figma\.com/(design|file)/([A-Za-z0-9]{1,128})([/?#].*)?$'
if [[ ! "$figma_url" =~ $figma_link ]]; then
  printf '%s\n' 'Use an HTTPS link to a Figma Design file.' >&2
  exit 1
fi
exec /usr/bin/open -a Figma "figma://file/${BASH_REMATCH[3]}"
