#!/bin/bash
# Database backup script for FEMS
# Usage: ./backup.sh [output_dir]

OUTPUT_DIR="${1:-./backups}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="${OUTPUT_DIR}/fems_db_${TIMESTAMP}.sql"

mkdir -p "$OUTPUT_DIR"

echo "Backing up fems_db to ${BACKUP_FILE}..."
mysqldump -h "${DB_HOST:-localhost}" -P "${DB_PORT:-3306}" \
  -u "${DB_USER:-root}" -p"${DB_PASSWORD:-k3v1n3mysql}" \
  --single-transaction --routines --triggers \
  fems_db > "$BACKUP_FILE"

if [ $? -eq 0 ]; then
  echo "Backup completed: ${BACKUP_FILE}"
  gzip -f "$BACKUP_FILE"
  echo "Compressed: ${BACKUP_FILE}.gz"
else
  echo "Backup failed!"
  exit 1
fi
