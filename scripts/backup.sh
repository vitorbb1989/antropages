#!/bin/bash
# scripts/backup.sh - Backup Script for Antropages

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

BACKUP_DIR="./backups"
DATE=$(date +"%Y%m%d_%H%M%S")

log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Create backup directory
mkdir -p $BACKUP_DIR

log_info "Starting backup - $DATE"

# Backup PostgreSQL database
log_info "Backing up PostgreSQL database..."
docker exec $(docker ps -q -f name=antropages_postgres) \
    pg_dump -U postgres -d editor_platform > $BACKUP_DIR/database_$DATE.sql

log_success "Database backed up to $BACKUP_DIR/database_$DATE.sql"

# Backup Ollama models (if needed - these are large files)
if [ "${BACKUP_OLLAMA:-false}" = "true" ]; then
    log_info "Backing up Ollama models..."
    docker run --rm -v antropages_ollama_models:/data -v $(pwd)/$BACKUP_DIR:/backup \
        alpine tar czf /backup/ollama_models_$DATE.tar.gz -C /data .
    log_success "Ollama models backed up to $BACKUP_DIR/ollama_models_$DATE.tar.gz"
fi

# Backup configuration files
log_info "Backing up configuration..."
tar czf $BACKUP_DIR/config_$DATE.tar.gz \
    docker-compose.yml nginx.conf .env* 2>/dev/null || true

log_success "Configuration backed up to $BACKUP_DIR/config_$DATE.tar.gz"

# Clean old backups (keep last 7 days)
log_info "Cleaning old backups..."
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete 2>/dev/null || true
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete 2>/dev/null || true

log_success "Backup completed - $DATE"
log_info "Backup files stored in: $BACKUP_DIR"