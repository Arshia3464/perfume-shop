#!/usr/bin/env bash
# ==============================================================================
# Automated PostgreSQL Backup Script for Docker Compose Production Stack
# Usage:
#   chmod +x scripts/backup.sh
#   ./scripts/backup.sh
#
# Recommended cron (daily at 03:00 AM):
#   0 3 * * * cd /path/to/perfume-shop && ./scripts/backup.sh >> /var/log/perfume-backup.log 2>&1
# ==============================================================================
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

PG_USER="${POSTGRES_USER:-postgres}"
PG_DB="${POSTGRES_DB:-perfumedb}"

mkdir -p "$BACKUP_DIR"

OUT_FILE="${BACKUP_DIR}/pg_${PG_DB}_${TIMESTAMP}.sql.gz"

echo "[$(date -Iseconds)] Starting PostgreSQL backup -> ${OUT_FILE}"
docker compose exec -T db pg_dump -U "$PG_USER" -d "$PG_DB" --no-owner --clean --if-exists | gzip > "$OUT_FILE"

echo "[$(date -Iseconds)] Removing backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -type f -name "pg_${PG_DB}_*.sql.gz" -mtime +"$RETENTION_DAYS" -delete

echo "[$(date -Iseconds)] Backup complete: $(du -h "$OUT_FILE" | cut -f1)"
