#!/usr/bin/env bash
# Backs up a running FallGuard stack: the database and the recorded videos.
# Run from the repo root on the machine that runs the stack (WSL, Linux or the Azure VM):
#
#   bash deploy/backup/backup.sh <output folder> [compose files...]
#   bash deploy/backup/backup.sh ~/fallguard-backup                       # local stack
#   bash deploy/backup/backup.sh ~/fallguard-backup -f docker-compose.yml -f docker-compose.azure.yml
#
# Writes: fallguard-db.dump (pg_dump custom format), recordings.tar.gz (clips + snapshots),
# version.txt and SHA256SUMS. Restore with deploy/backup/restore.sh. The files hold people's
# emails and videos: keep them out of git (backups/ is git-ignored).
set -euo pipefail

OUT=${1:?usage: backup.sh <output folder> [-f compose files...]}
shift
COMPOSE=(docker compose "$@")
mkdir -p "$OUT"
OUT=$(cd "$OUT" && pwd)

echo "database..."
"${COMPOSE[@]}" exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "${POSTGRES_DB:-fallguard}" -Fc' > "$OUT/fallguard-db.dump"

echo "recordings..."
"${COMPOSE[@]}" exec -T stream-hub tar -C /app/data -czf - . > "$OUT/recordings.tar.gz"

git log -1 --format='code: %h %d %s' > "$OUT/version.txt" 2>/dev/null || true
(cd "$OUT" && sha256sum fallguard-db.dump recordings.tar.gz version.txt > SHA256SUMS)
ls -la "$OUT"
echo "done: $OUT"
