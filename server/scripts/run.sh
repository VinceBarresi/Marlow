#!/usr/bin/env bash
# Start Node with the repo .env when that file exists. CI does not have one.
set -euo pipefail
cd "$(dirname "$0")/.."
args=()
if [[ -f ../.env ]]; then
  args+=(--env-file=../.env)
fi
export LANGSMITH_TRACING="${LANGSMITH_TRACING:-true}"
exec node "${args[@]}" "$@"
