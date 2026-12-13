#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 <path-to-backup.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
CONTAINER_NAME="${MYSQL_CONTAINER:-chess-arena-mysql}"
DB_USER="${MYSQL_USER:-chess_arena}"
DB_NAME="${MYSQL_DATABASE:-chess_arena}"
DB_PASSWORD="${MYSQL_PASSWORD:?MYSQL_PASSWORD must be set}"

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "Error: Backup file not found: ${BACKUP_FILE}"
  exit 1
fi

read -r -p "Restore ${BACKUP_FILE} into database '${DB_NAME}'? Existing data may be overwritten. [yes/N]: " CONFIRM
if [ "${CONFIRM}" != "yes" ]; then
  echo "Restore cancelled."
  exit 0
fi

echo "[chess-arena] Restoring ${BACKUP_FILE}..."
gunzip -c "${BACKUP_FILE}" | docker exec -i -e MYSQL_PWD="${DB_PASSWORD}" "${CONTAINER_NAME}" \
  mysql --user="${DB_USER}" "${DB_NAME}"
echo "[chess-arena] Restore completed successfully."
