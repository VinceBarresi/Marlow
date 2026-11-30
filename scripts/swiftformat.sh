#!/usr/bin/env bash
# Download a pinned SwiftFormat binary and run it from the repo root.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
version=0.64.7
bindir="$root/.tools/swiftformat-$version"
bin="$bindir/swiftformat"

if [[ ! -x "$bin" ]]; then
  mkdir -p "$bindir"
  os=$(uname -s)
  arch=$(uname -m)
  tmp=$(mktemp -d)
  if [[ "$os" == "Darwin" ]]; then
    url="https://github.com/nicklockwood/SwiftFormat/releases/download/${version}/swiftformat.zip"
  elif [[ "$arch" == "aarch64" || "$arch" == "arm64" ]]; then
    url="https://github.com/nicklockwood/SwiftFormat/releases/download/${version}/swiftformat_linux_aarch64.zip"
  else
    url="https://github.com/nicklockwood/SwiftFormat/releases/download/${version}/swiftformat_linux.zip"
  fi
  curl -fsSL -o "$tmp/swiftformat.zip" "$url"
  unzip -q "$tmp/swiftformat.zip" -d "$tmp"
  found=$(find "$tmp" -type f -name 'swiftformat*' ! -name '*.zip' | head -1)
  mv "$found" "$bin"
  chmod +x "$bin"
  rm -rf "$tmp"
fi

cd "$root"
exec "$bin" "$@"
