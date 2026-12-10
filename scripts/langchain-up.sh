#!/usr/bin/env bash
# Build the self-hosted LangGraph Agent Server and run it beside Postgres and Redis.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required." >&2
  exit 1
fi

echo "Starting Postgres and Redis"
docker compose up -d --wait postgres redis

exists=$(docker compose exec -T postgres psql -U datalab -d datalab -tAc "SELECT 1 FROM pg_database WHERE datname = 'langgraph'" | tr -d '[:space:]')
if [[ "$exists" != "1" ]]; then
  echo "Creating the langgraph database"
  docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -c "CREATE DATABASE langgraph"
fi

if [[ ! -d services/agent/node_modules ]]; then
  echo "Installing the agent"
  npm install --prefix services/agent
fi

echo "Building the Agent Server image"
(cd services/agent && npx langgraphjs build -t marlow-agent)

docker compose -f docker-compose.yml -f docker-compose.langchain.yml up -d agent
echo "Agent Server: http://127.0.0.1:8123/ok"
