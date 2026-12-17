#!/usr/bin/env bash
# Recreate a local database and apply every migration in order (local/dev only).
set -euo pipefail
DB_HOST="${PGHOST:-127.0.0.1}"; DB_PORT="${PGPORT:-54322}"; DB_USER="${PGUSER:-postgres}"; DB_NAME="${1:-aisle_arena}"
export PGHOST="$DB_HOST" PGPORT="$DB_PORT" PGUSER="$DB_USER"
psql -q -d postgres -c "drop database if exists $DB_NAME with (force)" -c "create database $DB_NAME"
for f in "$(dirname "$0")"/../supabase/migrations/*.sql; do
  psql -q -v ON_ERROR_STOP=1 -d "$DB_NAME" -f "$f" >/dev/null || { echo "failed: $f"; exit 1; }
done
echo "migrated $DB_NAME"
