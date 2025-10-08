#!/bin/bash

##############################################################################
# Database Backup Script for Recording Application
# Performs daily backups with 30-day retention policy
# Schedule with cron: 0 2 * * * /path/to/backup-database.sh
##############################################################################

set -euo pipefail

# Configuration
BACKUP_DIR="${DB_BACKUP_DIR:-/var/backups/recording_app}"
DB_NAME="${DB_NAME:-recording_app_db}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${DB_USER:-app_user}"
RETENTION_DAYS="${DB_BACKUP_RETENTION_DAYS:-30}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"
LOG_FILE="${BACKUP_DIR}/backup.log"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "${LOG_FILE}"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "${LOG_FILE}" >&2
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1" | tee -a "${LOG_FILE}"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "${LOG_FILE}"
}

# Create backup directory if it doesn't exist
mkdir -p "${BACKUP_DIR}"

log "Starting database backup for ${DB_NAME}"

# Check if PostgreSQL client is installed
if ! command -v pg_dump &> /dev/null; then
    error "pg_dump not found. Please install PostgreSQL client tools."
    exit 1
fi

# Check if database is accessible
if ! PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" -c '\q' 2>/dev/null; then
    error "Cannot connect to database ${DB_NAME} on ${DB_HOST}:${DB_PORT}"
    exit 1
fi

# Perform backup
log "Creating backup: ${BACKUP_FILE}"
if PGPASSWORD="${DB_PASSWORD}" pg_dump \
    -h "${DB_HOST}" \
    -p "${DB_PORT}" \
    -U "${DB_USER}" \
    -d "${DB_NAME}" \
    --format=plain \
    --no-owner \
    --no-acl \
    --verbose \
    2>> "${LOG_FILE}" | gzip > "${BACKUP_FILE}"; then

    BACKUP_SIZE=$(du -h "${BACKUP_FILE}" | cut -f1)
    success "Backup created successfully: ${BACKUP_FILE} (${BACKUP_SIZE})"
else
    error "Backup failed"
    exit 1
fi

# Verify backup integrity
log "Verifying backup integrity..."
if gzip -t "${BACKUP_FILE}" 2>/dev/null; then
    success "Backup integrity verified"
else
    error "Backup file is corrupted"
    exit 1
fi

# Remove old backups (retention policy)
log "Applying retention policy: keeping backups from last ${RETENTION_DAYS} days"
DELETED_COUNT=0
while IFS= read -r old_backup; do
    if [ -f "${old_backup}" ]; then
        rm -f "${old_backup}"
        ((DELETED_COUNT++))
        log "Deleted old backup: $(basename "${old_backup}")"
    fi
done < <(find "${BACKUP_DIR}" -name "${DB_NAME}_*.sql.gz" -type f -mtime "+${RETENTION_DAYS}")

if [ ${DELETED_COUNT} -gt 0 ]; then
    log "Removed ${DELETED_COUNT} old backup(s)"
else
    log "No old backups to remove"
fi

# Display backup statistics
TOTAL_BACKUPS=$(find "${BACKUP_DIR}" -name "${DB_NAME}_*.sql.gz" -type f | wc -l)
TOTAL_SIZE=$(du -sh "${BACKUP_DIR}" | cut -f1)

log "Backup statistics:"
log "  - Total backups: ${TOTAL_BACKUPS}"
log "  - Total size: ${TOTAL_SIZE}"
log "  - Latest backup: ${BACKUP_FILE}"

success "Database backup completed successfully"

# Optional: Send notification (uncomment and configure as needed)
# if command -v mail &> /dev/null; then
#     echo "Database backup completed: ${BACKUP_FILE}" | \
#         mail -s "Database Backup Success - ${DB_NAME}" admin@example.com
# fi

exit 0
