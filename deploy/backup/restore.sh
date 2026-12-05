#!/usr/bin/env bash
# Restores a FallGuard backup (from backup.sh) into a stack: the database and the videos.
# Works for the local stack (WSL / Linux) and a new server (with the Azure compose files).
# Run from the repo root, with the root .env in place:
#
#   bash deploy/backup/restore.sh <backup folder> [compose files...]
#   bash deploy/backup/restore.sh backups/azure-2026-12-05
#   bash deploy/backup/restore.sh backups/azure-2026-12-05 -f docker-compose.yml -f docker-compose.azure.yml
#
# It REPLACES the stack's database and adds the videos. It stops if the database already has
# fall events (set FORCE=1 to replace them anyway). Afterwards start the stack as usual
# (docker compose up -d --build). The .env needs:
#   STREAM_HUB_RETENTION_DAYS=0   the videos keep their recording dates; with the default
#                                 (30 days) stream-hub deletes old ones as soon as it starts
#   the same APP_SECRET as the old server (else saved SMTP / Twilio passwords must be re-entered)
set -euo pipefail

BACKUP=${1:?usage: restore.sh <backup folder> [-f compose files...]}
shift
BACKUP=$(cd "$BACKUP" && pwd)
COMPOSE=(docker compose "$@")

[ -f .env ] || { echo "no .env here: run from the repo root" >&2; exit 1; }
if ! grep -qE '^STREAM_HUB_RETENTION_DAYS=0\s*$' .env; then
  echo "set STREAM_HUB_RETENTION_DAYS=0 in .env first (else old videos are deleted on start)" >&2
  exit 1
fi
(cd "$BACKUP" && sha256sum -c --quiet SHA256SUMS) || { echo "backup files are damaged" >&2; exit 1; }

echo "== starting the database"
"${COMPOSE[@]}" up -d --wait db
"${COMPOSE[@]}" stop api ml-service partitions >/dev/null 2>&1 || true

psql_db() { "${COMPOSE[@]}" exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$1" -Atc "$2"' sh "$@"; }
DBNAME=$("${COMPOSE[@]}" exec -T db sh -c 'echo "${POSTGRES_DB:-fallguard}"')
n=$(psql_db "$DBNAME" "SELECT count(*) FROM incidents" 2>/dev/null || echo 0)
if [ "${n:-0}" != 0 ] && [ "${FORCE:-}" != 1 ]; then
  echo "this database already has $n fall event(s): FORCE=1 to replace it" >&2
  exit 1
fi

echo "== restoring the database"
psql_db postgres "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$DBNAME' AND pid <> pg_backend_pid()" >/dev/null
psql_db postgres "DROP DATABASE IF EXISTS \"$DBNAME\""
"${COMPOSE[@]}" exec -T db sh -c 'createdb -U "$POSTGRES_USER" -O "$POSTGRES_USER" "$1"' sh "$DBNAME"
"${COMPOSE[@]}" exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$1" --no-owner --exit-on-error' sh "$DBNAME" \
  < "$BACKUP/fallguard-db.dump"
# Database-level grant (not in the dump); table grants for ml_service come with the dump.
psql_db "$DBNAME" "DO \$\$ BEGIN IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'ml_service') THEN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO ml_service', current_database()); END IF; END \$\$"

# SMS: the old Twilio account may be gone. Back to the default (messages written to the log);
# set a provider again on the Notifications page. KEEP_SMS=1 keeps the saved one.
if [ "${KEEP_SMS:-}" != 1 ]; then
  psql_db "$DBNAME" "UPDATE notification_settings SET sms_provider = '{}' WHERE sms_provider <> '{}'" >/dev/null
  echo "SMS provider reset to the log (KEEP_SMS=1 keeps it)"
fi

echo "== restoring the videos"
"${COMPOSE[@]}" create stream-hub >/dev/null
"${COMPOSE[@]}" run --rm --no-deps -T --entrypoint sh stream-hub -c 'tar -xzf - -C /app/data' \
  < "$BACKUP/recordings.tar.gz"

echo "== restored"
psql_db "$DBNAME" "SELECT 'organizations: ' || count(*) FROM tenants WHERE status <> 'deleted'"
psql_db "$DBNAME" "SELECT 'users: ' || count(*) FROM users WHERE guest_link_id IS NULL"
psql_db "$DBNAME" "SELECT 'fall events: ' || count(*) FROM incidents WHERE deleted_at IS NULL"
"${COMPOSE[@]}" run --rm --no-deps -T --entrypoint sh stream-hub -c \
  'echo "video clips: $(find /app/data -name "*.mp4" | wc -l)"'
echo "Now start the stack: ${COMPOSE[*]} up -d --build"
