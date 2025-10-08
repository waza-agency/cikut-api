#!/bin/bash

##############################################################################
# Setup Cron Job for Database Backups
# Schedules daily backups at 2:00 AM UTC
##############################################################################

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_SCRIPT="${SCRIPT_DIR}/backup-database.sh"
CRON_SCHEDULE="0 2 * * *"

echo "Setting up database backup cron job..."

# Check if running as root or with sudo
if [ "$EUID" -ne 0 ]; then
    echo "This script should be run with sudo for system-wide cron setup"
    echo "Attempting to add to current user's crontab..."
fi

# Check if backup script exists
if [ ! -f "${BACKUP_SCRIPT}" ]; then
    echo "Error: Backup script not found at ${BACKUP_SCRIPT}"
    exit 1
fi

# Make sure backup script is executable
chmod +x "${BACKUP_SCRIPT}"

# Create temporary file for new crontab
TEMP_CRON=$(mktemp)

# Export current crontab (ignore errors if no crontab exists)
crontab -l > "${TEMP_CRON}" 2>/dev/null || true

# Check if cron job already exists
if grep -q "${BACKUP_SCRIPT}" "${TEMP_CRON}"; then
    echo "Cron job already exists. Updating..."
    # Remove existing entry
    sed -i "\|${BACKUP_SCRIPT}|d" "${TEMP_CRON}"
fi

# Add new cron job
echo "" >> "${TEMP_CRON}"
echo "# Database backup for recording_app_db - Daily at 2:00 AM UTC" >> "${TEMP_CRON}"
echo "${CRON_SCHEDULE} ${BACKUP_SCRIPT} >> ${SCRIPT_DIR}/../logs/backup-cron.log 2>&1" >> "${TEMP_CRON}"

# Install new crontab
crontab "${TEMP_CRON}"

# Clean up
rm "${TEMP_CRON}"

echo "✓ Cron job installed successfully"
echo "  Schedule: ${CRON_SCHEDULE} (Daily at 2:00 AM UTC)"
echo "  Script: ${BACKUP_SCRIPT}"
echo ""
echo "To view installed cron jobs: crontab -l"
echo "To remove this cron job: crontab -e (then delete the line)"
