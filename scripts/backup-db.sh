#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
CONTAINER_NAME="${MYSQL_CONTAINER:-chess-arena-mysql}"
DB_USER="${MYSQL_USER:-chess_arena}"
DB_NAME="${MYSQL_DATABASE:-chess_arena}"
DB_PASSWORD="${MYSQL_PASSWORD:?MYSQL_PASSWORD must be set}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUTPUT_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

echo "[chess-arena] Creating MySQL backup -> ${OUTPUT_FILE}"
docker exec -e MYSQL_PWD="${DB_PASSWORD}" "${CONTAINER_NAME}" \
  mysqldump --user="${DB_USER}" --single-transaction --routines --triggers --no-tablespaces "${DB_NAME}" \
  | gzip > "${OUTPUT_FILE}"

echo "[chess-arena] Backup completed ($(du -h "${OUTPUT_FILE}" | cut -f1))."
