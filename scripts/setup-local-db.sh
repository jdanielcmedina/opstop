#!/bin/bash
# Setup PostgreSQL local para desenvolvimento
# Usage: ./scripts/setup-local-db.sh

set -e

echo "🗄️  Setting up local PostgreSQL database..."

# Find psql in common Homebrew locations and add to PATH
if command -v psql &> /dev/null; then
  PSQL_CMD="psql"
  PG_ISREADY_CMD="pg_isready"
elif [ -f /opt/homebrew/opt/postgresql@16/bin/psql ]; then
  export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"
  PSQL_CMD="/opt/homebrew/opt/postgresql@16/bin/psql"
  PG_ISREADY_CMD="/opt/homebrew/opt/postgresql@16/bin/pg_isready"
elif [ -f /usr/local/opt/postgresql@16/bin/psql ]; then
  export PATH="/usr/local/opt/postgresql@16/bin:$PATH"
  PSQL_CMD="/usr/local/opt/postgresql@16/bin/psql"
  PG_ISREADY_CMD="/usr/local/opt/postgresql@16/bin/pg_isready"
elif [ -f /opt/homebrew/bin/psql ]; then
  export PATH="/opt/homebrew/bin:$PATH"
  PSQL_CMD="/opt/homebrew/bin/psql"
  PG_ISREADY_CMD="/opt/homebrew/bin/pg_isready"
elif [ -f /usr/local/bin/psql ]; then
  export PATH="/usr/local/bin:$PATH"
  PSQL_CMD="/usr/local/bin/psql"
  PG_ISREADY_CMD="/usr/local/bin/pg_isready"
else
  echo "❌ PostgreSQL não encontrado!"
  echo ""
  echo "📦 Instala PostgreSQL:"
  echo "   brew install postgresql@16"
  echo "   brew services start postgresql@16"
  echo ""
  echo "Ou instala via Postgres.app: https://postgresapp.com/"
  exit 1
fi

echo "✅ PostgreSQL encontrado: $PSQL_CMD"

# Check if PostgreSQL is running
if ! $PG_ISREADY_CMD -q 2>/dev/null; then
  echo "⚠️  PostgreSQL não está a correr!"
  echo ""
  echo "🚀 Inicia PostgreSQL:"
  echo "   brew services start postgresql@16"
  echo "   # ou se usares Postgres.app, inicia a app"
  exit 1
fi

echo "✅ PostgreSQL está a correr"

# Get PostgreSQL version
PG_VERSION=$($PSQL_CMD --version | awk '{print $3}' | cut -d. -f1 2>/dev/null || echo "?")

echo "📋 PostgreSQL Version: $PG_VERSION"

# Create database and user if they don't exist
DB_NAME="opstop_dev"
DB_USER="opstop"
DB_PASSWORD="opstop_dev_password"

echo ""
echo "🔧 Criando base de dados e utilizador..."

# Try to connect as current user first, then try postgres user
if $PSQL_CMD -U $(whoami) -d postgres -c '\q' 2>/dev/null; then
  PG_CONNECT_USER=$(whoami)
elif $PSQL_CMD -U postgres -d postgres -c '\q' 2>/dev/null; then
  PG_CONNECT_USER="postgres"
else
  echo "❌ Não consegui conectar ao PostgreSQL!"
  echo "   Tenta: $PSQL_CMD -d postgres"
  exit 1
fi

echo "   Conectado como: $PG_CONNECT_USER"

# Create user (ignore error if exists)
$PSQL_CMD -U $PG_CONNECT_USER -d postgres -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';" 2>/dev/null || echo "   ✅ Utilizador $DB_USER já existe"

# Create database (ignore error if exists)
$PSQL_CMD -U $PG_CONNECT_USER -d postgres -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;" 2>/dev/null || echo "   ✅ Base de dados $DB_NAME já existe"

# Grant privileges
$PSQL_CMD -U $PG_CONNECT_USER -d postgres -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;" 2>/dev/null || true

echo "✅ Base de dados criada: $DB_NAME"
echo "✅ Utilizador criado: $DB_USER"

# Check if schema exists
SCHEMA_FILE="scripts/opstop_postgres.sql"
if [ ! -f "$SCHEMA_FILE" ]; then
  echo "⚠️  Schema file não encontrado: $SCHEMA_FILE"
  exit 1
fi

echo ""
echo "📊 Aplicando schema..."

# Get absolute path to schema file
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCHEMA_FILE="$SCRIPT_DIR/opstop_postgres.sql"

if [ ! -f "$SCHEMA_FILE" ]; then
  echo "❌ Schema file não encontrado: $SCHEMA_FILE"
  exit 1
fi

# Apply schema (suppress "already exists" errors)
$PSQL_CMD -U $DB_USER -d $DB_NAME -f "$SCHEMA_FILE" 2>&1 | grep -v "already exists" | grep -v "does not exist" || true

echo "✅ Schema aplicado!"

echo ""
echo "📝 Credenciais para backend/.env:"
echo "   DB_HOST=localhost"
echo "   DB_NAME=$DB_NAME"
echo "   DB_USER=$DB_USER"
echo "   DB_PASSWORD=$DB_PASSWORD"
echo "   DB_PORT=5432"
echo ""
echo "✅ PostgreSQL local configurado!"
