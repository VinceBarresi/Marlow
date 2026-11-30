#!/usr/bin/env bash
# Download a pinned ktlint binary and run it from the repo root.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
version=1.5.0
bindir="$root/.tools/ktlint-$version"
bin="$bindir/ktlint"

if [[ ! -x "$bin" ]]; then
  mkdir -p "$bindir"
  tmp=$(mktemp -d)
  curl -fsSL -o "$tmp/ktlint" "https://github.com/pinterest/ktlint/releases/download/${version}/ktlint"
  mv "$tmp/ktlint" "$bin"
  chmod +x "$bin"
  rm -rf "$tmp"
fi

cd "$root"
args=("$@")
has_path=false
for arg in "${args[@]+"${args[@]}"}"; do
  case "$arg" in
    -*) ;;
    *) has_path=true ;;
  esac
done
if [[ "$has_path" == false ]]; then
  args+=("android/**/*.kt" "android/**/*.kts")
fi

exec "$bin" --relative "${args[@]}"
