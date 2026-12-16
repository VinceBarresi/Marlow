#!/usr/bin/env bash
# Reload the local shop database before evals. Products, orders, and accounts go back to the seed.
# Store notes and help articles are restored too. Any other database name is refused.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

echo "Reseeding the local datalab database."
node server/scripts/seed.mjs | node server/scripts/exec-sql.mjs
node server/scripts/exec-sql.mjs < server/sql/008_runner_customers.sql
node server/scripts/exec-sql.mjs < server/sql/011_shop_copy.sql

if docker compose exec -T redis redis-cli INCR cache:version >/dev/null 2>&1; then
  echo "Cleared the API catalog cache."
fi
