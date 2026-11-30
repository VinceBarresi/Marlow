#!/usr/bin/env bash
# Read changed paths on stdin. Write typescript/ios/android/app=true|false for GitHub Actions.
set -euo pipefail

files=$(cat)

flag() {
  local name="$1"
  local pattern="$2"
  if printf '%s\n' "$files" | grep -Eq "$pattern"; then
    echo "${name}=true"
  else
    echo "${name}=false"
  fi
}

flag typescript '\.(tsx?|mts|cts)$'
flag ios '(^|/)ios/.*\.swift$|^\.swiftformat$'
flag android '(^|/)android/.*\.kts?$|^\.editorconfig$'
# Shop, API, and the harness that tests them. Docs, iOS, and Android do not.
flag app '^(server|services|web|frontends|cypress|playwright|fixtures)/|^(package\.json|package-lock\.json|jest\.config\.js|cypress\.config\.ts|playwright\.config\.ts|docker-compose\.yml|docker-compose\.cypress\.yml|docker-compose\.playwright\.yml|Dockerfile\.cypress|Dockerfile\.playwright|scripts/e2e-up\.sh|scripts/e2e-down\.sh|scripts/cypress-docker\.sh|scripts/playwright-docker\.sh)$'
