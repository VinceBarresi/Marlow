#!/usr/bin/env bash
# Read changed paths on stdin. Write typescript/ios/android/app=true|false for GitHub Actions.
set -euo pipefail

# npm scripts that do not exercise the shop. A package.json diff of only these lines does not run Cypress or Playwright.
shop_skip_script_line='^[+-][[:space:]]*"(appium:(ios|android)(:run)?|xcuitest|espresso|format:(ios|android)(:check)?|langchain:(dev|run|eval|up))":'

package_json_diff_skips_shop() {
  local diff="$1"
  local changed line
  changed=$(printf '%s\n' "$diff" | grep -E '^[+-]' | grep -vE '^[+-]{3} ' || true)
  if [ -z "${changed}" ]; then
    return 0
  fi
  while IFS= read -r line; do
    [ -z "$line" ] && continue
    if ! printf '%s\n' "$line" | grep -Eq "$shop_skip_script_line"; then
      return 1
    fi
  done <<< "$changed"
  return 0
}

app_changed() {
  local files="$1"
  local app_pattern diff shop
  # Shop, API, and the harness that tests them. Docs, iOS, Android, the concierge, and native or LangChain npm scripts do not.
  app_pattern='^(server|services|web|frontends|cypress|playwright|fixtures)/|^(package-lock\.json|jest\.config\.js|cypress\.config\.ts|playwright\.config\.ts|docker-compose\.yml|docker-compose\.cypress\.yml|docker-compose\.playwright\.yml|Dockerfile\.cypress|Dockerfile\.playwright|scripts/e2e-up\.sh|scripts/e2e-down\.sh|scripts/cypress-docker\.sh|scripts/playwright-docker\.sh)$'
  shop=$(printf '%s\n' "$files" | grep -E "$app_pattern" | grep -vE '^services/agent/' || true)
  if [ -n "${shop}" ]; then
    echo true
    return
  fi
  if ! printf '%s\n' "$files" | grep -qx 'package.json'; then
    echo false
    return
  fi
  if [ -z "${CI_COMPARE_BASE:-}" ]; then
    echo true
    return
  fi
  diff=$(git diff --unified=0 "${CI_COMPARE_BASE}" HEAD -- package.json || true)
  if [ -z "$diff" ] || ! package_json_diff_skips_shop "$diff"; then
    echo true
    return
  fi
  echo false
}

main() {
  local files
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
  echo "app=$(app_changed "$files")"
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main
fi
