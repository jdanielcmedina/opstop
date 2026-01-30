#!/bin/bash
# Add missing columns to local PostgreSQL database
# Usage: ./scripts/add-user-columns-local.sh

set -e

# Load environment variables from backend/.env
if [ -f "backend/.env" ]; then
    export $(grep -v '^#' backend/.env | xargs)
fi

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-opstop}"
DB_USER="${DB_USER:-opstop}"
DB_PASSWORD="${DB_PASSWORD:-opstop_password}"

echo "🔧 Adding missing columns to users table in local database..."
echo "   Database: $DB_NAME@$DB_HOST:$DB_PORT"
echo ""

# Use PGPASSWORD to pass password non-interactively
export PGPASSWORD="$DB_PASSWORD"

psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f scripts/add-user-columns.sql

unset PGPASSWORD

echo ""
echo "✅ Columns added successfully!"
