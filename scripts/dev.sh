#!/bin/bash
# Start local development environment (without Docker)
# Usage: ./scripts/dev.sh

set -e

echo "🚀 Starting OpStop development environment..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado!"
    echo "Instala Node.js: https://nodejs.org/"
    exit 1
fi

# Using remote database (VPS) - no local PostgreSQL needed
echo "ℹ️  Usando base de dados remota (VPS)"
echo "   Certifica-te que a VPN está ligada para aceder à VPS"

# Backend setup
echo ""
echo "📦 Setting up backend..."
cd backend

if [ ! -d "node_modules" ]; then
    echo "  Installing backend dependencies..."
    npm install
fi

if [ ! -f ".env" ]; then
    echo "  Creating backend/.env..."
    cat > .env << 'EOF'
# Application
APP_DEBUG=true
APP_ENV=development

# Database (PostgreSQL) - VPS remota
# Configuração da BD remota (via .env.remote ou aqui diretamente)
DB_HOST=10.9.0.1
DB_NAME=opstop
DB_USER=opstop
DB_PASSWORD=COPIAR_DA_VPS
DB_PORT=15432

# JWT
JWT_SECRET=dev_jwt_secret_change_in_production
JWT_EXPIRATION=86400

# Email (optional for dev)
EMAIL_HOST=smtp.zeptomail.eu
EMAIL_PORT=587
EMAIL_USER=emailapikey
EMAIL_PASS=
EMAIL_FROM=noreply@opstop.org
EMAIL_FROM_NAME=OPSTOP

# Frontend
FRONTEND_URL=http://localhost:5173

# CORS (em dev, localhost:* é sempre aceite)
CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://localhost:3001,http://127.0.0.1:5173,http://127.0.0.1:5174

# Upload
UPLOAD_MAX_SIZE=5242880
UPLOAD_DIR=storage/uploads/

# API
API_PREFIX=/api
PORT=3001
NODE_ENV=development
EOF
    echo "  ✅ Created backend/.env"
fi

# Use VPS DB (always use remote)
if [ -f .env.remote ]; then
  set -a
  source .env.remote 2>/dev/null || true
  set +a
  echo "  📡 DB from .env.remote → ${DB_HOST:-?}:${DB_PORT:-?}"
else
  # Check if .env has VPS config
  if [ -f .env ] && grep -q "DB_HOST=10.9.0.1" .env 2>/dev/null; then
    DB_HOST=$(grep "^DB_HOST=" .env | cut -d'=' -f2)
    DB_PORT=$(grep "^DB_PORT=" .env | cut -d'=' -f2)
    echo "  📡 DB from .env → ${DB_HOST}:${DB_PORT}"
    echo "  ⚠️  Certifica-te que DB_PASSWORD está correto no .env"
  else
    echo "  ⚠️  Configuração de BD não encontrada!"
    echo "  💡 Cria backend/.env.remote ou edita backend/.env com credenciais da VPS"
  fi
fi

# Start backend in background
echo "  🚀 Starting backend server..."
npm run dev &
BACKEND_PID=$!
echo "  ✅ Backend running (PID: $BACKEND_PID)"

cd ..

# Frontend setup
echo ""
echo "📦 Setting up frontend..."
cd frontend

if [ ! -d "node_modules" ]; then
    echo "  Installing frontend dependencies..."
    npm install
fi

# Start frontend
echo "  🚀 Starting frontend server..."
npm run dev &
FRONTEND_PID=$!
echo "  ✅ Frontend running (PID: $FRONTEND_PID)"

cd ..

echo ""
echo "✅ Development environment started!"
echo ""
echo "📋 Services:"
echo "  - Backend API: http://localhost:3001/api"
echo "  - Frontend: http://localhost:5173"
echo ""
echo "📝 To stop:"
echo "  - Press Ctrl+C or run: ./scripts/dev-stop.sh"
echo ""
echo "💡 PIDs saved to .dev-pids (for stop script)"

# Save PIDs for stop script
echo "$BACKEND_PID" > .dev-pids
echo "$FRONTEND_PID" >> .dev-pids

# Wait for user interrupt
trap "echo ''; echo '🛑 Stopping services...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; rm -f .dev-pids; exit" INT TERM

wait
