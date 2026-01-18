#!/bin/bash
# Verifica se o ambiente de desenvolvimento está configurado
# Usage: ./scripts/check-dev-setup.sh

echo "🔍 Verificando ambiente de desenvolvimento..."

ERRORS=0

# Check Node.js
if command -v node &> /dev/null; then
  NODE_VERSION=$(node --version)
  echo "✅ Node.js: $NODE_VERSION"
else
  echo "❌ Node.js não encontrado"
  ERRORS=$((ERRORS + 1))
fi

# Check PostgreSQL
PSQL_CMD=""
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
fi

if [ -n "$PSQL_CMD" ]; then
  PG_VERSION=$($PSQL_CMD --version | awk '{print $3}')
  echo "✅ PostgreSQL: $PG_VERSION"
  
  if $PG_ISREADY_CMD -q 2>/dev/null; then
    echo "✅ PostgreSQL está a correr"
    
    # Check if local DB exists
    if $PSQL_CMD -U opstop -d opstop_dev -c '\q' 2>/dev/null; then
      USER_COUNT=$($PSQL_CMD -U opstop -d opstop_dev -t -c "SELECT COUNT(*) FROM users;" 2>/dev/null | xargs)
      echo "✅ BD local 'opstop_dev' existe ($USER_COUNT utilizadores)"
    else
      echo "❌ BD local 'opstop_dev' não existe"
      echo "   Executa: ./scripts/setup-local-db.sh"
      ERRORS=$((ERRORS + 1))
    fi
  else
    echo "❌ PostgreSQL não está a correr"
    echo "   Inicia: brew services start postgresql@16"
    ERRORS=$((ERRORS + 1))
  fi
else
  echo "❌ PostgreSQL não encontrado"
  echo "   Instala: brew install postgresql@16"
  ERRORS=$((ERRORS + 1))
fi

# Check backend
if [ -d "backend/node_modules" ]; then
  echo "✅ Backend dependencies instaladas"
else
  echo "⚠️  Backend dependencies não instaladas"
  echo "   Executa: cd backend && npm install"
fi

if [ -f "backend/.env" ]; then
  DB_HOST=$(grep "^DB_HOST=" backend/.env | cut -d'=' -f2)
  if [ "$DB_HOST" = "localhost" ]; then
    echo "✅ Backend .env configurado para BD local"
  else
    echo "⚠️  Backend .env aponta para: $DB_HOST"
    if [ "$DB_HOST" = "10.9.0.1" ]; then
      echo "   Para usar BD local, edita backend/.env: DB_HOST=localhost"
    fi
  fi
else
  echo "⚠️  Backend .env não existe (será criado pelo dev.sh)"
fi

# Check frontend
if [ -d "frontend/node_modules" ]; then
  echo "✅ Frontend dependencies instaladas"
else
  echo "⚠️  Frontend dependencies não instaladas"
  echo "   Executa: cd frontend && npm install"
fi

echo ""
if [ $ERRORS -eq 0 ]; then
  echo "✅ Ambiente pronto para desenvolvimento!"
  echo "   Inicia com: ./scripts/dev.sh"
else
  echo "❌ Encontrados $ERRORS problema(s). Corrige antes de iniciar."
  exit 1
fi
