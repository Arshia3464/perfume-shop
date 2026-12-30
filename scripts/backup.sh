#!/usr/bin/env bash
# ==============================================================================
# Automated PostgreSQL + RustFS Media Backup Script
# Usage:
#   chmod +x scripts/backup.sh
#   ./scripts/backup.sh
#
# Optional off-server sync:
#   Set BACKUP_RCLONE_REMOTE="remote:bucket/perfume-backups" in .env (requires rclone)
#
# Recommended cron (daily at 03:00 AM):
#   0 3 * * * cd /root/perfume-shop && ./scripts/backup.sh >> /var/log/perfume-backup.log 2>&1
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

PG_OUT="${BACKUP_DIR}/pg_${PG_DB}_${TIMESTAMP}.sql.gz"
MEDIA_OUT="${BACKUP_DIR}/media_${TIMESTAMP}.tar.gz"

echo "[$(date -Iseconds)] Backing up PostgreSQL -> ${PG_OUT}"
docker compose exec -T db pg_dump -U "$PG_USER" -d "$PG_DB" --no-owner --clean --if-exists | gzip > "$PG_OUT"

echo "[$(date -Iseconds)] Backing up RustFS media volume -> ${MEDIA_OUT}"
docker compose exec -T storage tar -czf - /data > "$MEDIA_OUT" 2>/dev/null || echo "[$(date -Iseconds)] Warning: media tar skipped"

if [ -n "${BACKUP_RCLONE_REMOTE:-}" ] && command -v rclone >/dev/null 2>&1; then
  echo "[$(date -Iseconds)] Syncing backups off-server to ${BACKUP_RCLONE_REMOTE}..."
  rclone copy "$BACKUP_DIR" "$BACKUP_RCLONE_REMOTE" --include "*.gz"
fi

echo "[$(date -Iseconds)] Pruning local backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -type f -name "*.gz" -mtime +"$RETENTION_DAYS" -delete

echo "[$(date -Iseconds)] Backup complete: DB=$(du -h "$PG_OUT" | cut -f1)"
