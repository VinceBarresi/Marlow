#!/usr/bin/env bash
# Read changed paths on stdin. Write typescript/ios/android=true|false for GitHub Actions.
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
