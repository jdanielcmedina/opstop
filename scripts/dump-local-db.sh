#!/bin/bash
# Dump da base de dados local para fazer deploy/migração
# Usage: ./scripts/dump-local-db.sh [output_file]

set -e

DB_NAME="${DB_NAME:-opstop_dev}"
DB_USER="${DB_USER:-opstop}"
OUTPUT_FILE="${1:-scripts/opstop_local_dump_$(date +%Y%m%d_%H%M%S).sql}"

# Find psql and pg_dump in common Homebrew locations
if command -v psql &> /dev/null; then
  PSQL_CMD="psql"
  PG_DUMP_CMD="pg_dump"
elif [ -f /opt/homebrew/opt/postgresql@16/bin/psql ]; then
  export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"
  PSQL_CMD="/opt/homebrew/opt/postgresql@16/bin/psql"
  PG_DUMP_CMD="/opt/homebrew/opt/postgresql@16/bin/pg_dump"
elif [ -f /usr/local/opt/postgresql@16/bin/psql ]; then
  export PATH="/usr/local/opt/postgresql@16/bin:$PATH"
  PSQL_CMD="/usr/local/opt/postgresql@16/bin/psql"
  PG_DUMP_CMD="/usr/local/opt/postgresql@16/bin/pg_dump"
elif [ -f /opt/homebrew/bin/psql ]; then
  export PATH="/opt/homebrew/bin:$PATH"
  PSQL_CMD="/opt/homebrew/bin/psql"
  PG_DUMP_CMD="/opt/homebrew/bin/pg_dump"
elif [ -f /usr/local/bin/psql ]; then
  export PATH="/usr/local/bin:$PATH"
  PSQL_CMD="/usr/local/bin/psql"
  PG_DUMP_CMD="/usr/local/bin/pg_dump"
else
  echo "❌ PostgreSQL não encontrado!"
  exit 1
fi

echo "💾 Dumping local database: $DB_NAME"

# Check if database exists
if ! $PSQL_CMD -U $DB_USER -d $DB_NAME -c '\q' 2>/dev/null; then
  echo "❌ Base de dados $DB_NAME não existe!"
  echo "   Executa: ./scripts/setup-local-db.sh"
  exit 1
fi

# Get absolute path for output
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ "$OUTPUT_FILE" != /* ]]; then
  OUTPUT_FILE="$SCRIPT_DIR/$OUTPUT_FILE"
fi

# Create dump
echo "   Criando dump..."
$PG_DUMP_CMD -U $DB_USER -d $DB_NAME --clean --if-exists --no-owner --no-acl > "$OUTPUT_FILE"

echo "✅ Dump criado: $OUTPUT_FILE"
echo ""
echo "📤 Para aplicar na VPS:"
echo "   scp $OUTPUT_FILE root@10.9.0.1:/opt/opstop/"
echo "   ssh root@10.9.0.1 'cd /opt/opstop && docker compose exec -T postgres psql -U opstop -d opstop < $OUTPUT_FILE'"
