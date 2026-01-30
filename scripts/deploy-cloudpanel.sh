#!/bin/bash
# Deploy to CloudPanel htdocs - Backend and Frontend as Node.js
# Usage: ./scripts/deploy-cloudpanel.sh

set -e

# Check if sshpass is available
if ! command -v sshpass &> /dev/null; then
    echo "❌ sshpass não encontrado!"
    echo "Instala com: brew install sshpass"
    exit 1
fi

VPS_HOST="10.9.0.1"
VPS_USER="root"
VPS_PASS="k,92+DCm"
PROJECT_DIR="/opt/opstop"
HTDOCS_DIR="/home/opstop/htdocs/opstop.org"

echo "🚀 Deploying OpStop to CloudPanel htdocs..."

# Upload project files to htdocs
echo "📤 Uploading backend and frontend to htdocs..."
sshpass -p "$VPS_PASS" rsync -avz \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude 'dist' \
  --exclude '*.log' \
  --exclude '.env.local' \
  --exclude '.env.dev' \
  --exclude '.dev-pids' \
  backend/ $VPS_USER@$VPS_HOST:$HTDOCS_DIR/backend/

sshpass -p "$VPS_PASS" rsync -avz \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude 'dist' \
  --exclude '*.log' \
  --exclude '.env.local' \
  --exclude '.env.dev' \
  frontend/ $VPS_USER@$VPS_HOST:$HTDOCS_DIR/frontend/

# Deploy on VPS
sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST << ENDSSH
set -e

echo "🔧 Configurando CloudPanel deployment..."

# 1. Modificar docker-compose.yml para manter apenas postgres
cd $PROJECT_DIR
cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:16-alpine
    container_name: opstop-postgres
    restart: unless-stopped
    ports:
      - "15432:5432"
    environment:
      POSTGRES_DB: \${POSTGRES_DB:-opstop}
      POSTGRES_USER: \${POSTGRES_USER:-opstop}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:-opstop_password}
      PGDATA: /var/lib/postgresql/data/pgdata
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - opstop-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER:-opstop}"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
    driver: local

networks:
  opstop-network:
    driver: bridge
EOF

# 2. Parar e remover container opstop (backend)
echo "🛑 Parando container opstop..."
cd $PROJECT_DIR
docker compose stop backend 2>/dev/null || true
docker compose rm -f backend 2>/dev/null || true
docker stop opstop 2>/dev/null || true
docker rm opstop 2>/dev/null || true

# 3. Criar estrutura de pastas no htdocs
echo "📁 Criando estrutura de pastas..."
mkdir -p $HTDOCS_DIR/backend
mkdir -p $HTDOCS_DIR/frontend
chown -R opstop:opstop $HTDOCS_DIR

# 4. Instalar Node.js se não existir
if ! command -v node &> /dev/null; then
    echo "📦 Instalando Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi

# 5. Instalar PM2 se não existir
if ! command -v pm2 &> /dev/null; then
    echo "📦 Instalando PM2..."
    npm install -g pm2
fi

# 6. Instalar dependências do backend
echo "📦 Instalando dependências do backend..."
cd $HTDOCS_DIR/backend
npm install --production

# 7. Instalar dependências do frontend e build
echo "📦 Instalando dependências do frontend..."
cd $HTDOCS_DIR/frontend
npm install
npm run build

# 8. Configurar variáveis de ambiente do backend
cd $HTDOCS_DIR/backend
if [ ! -f .env ]; then
    echo "📝 Criando .env do backend..."
    cat > .env << 'ENVEOF'
DB_HOST=localhost
DB_PORT=15432
DB_NAME=opstop
DB_USER=opstop
DB_PASSWORD=opstop_password
API_PREFIX=/api
PORT=3001
NODE_ENV=production
FRONTEND_URL=https://opstop.org
BACKEND_URL=https://opstop.org
ENVEOF
fi

# 9. Criar pasta de uploads
mkdir -p $HTDOCS_DIR/backend/storage/uploads
chown -R opstop:opstop $HTDOCS_DIR

# 10. Parar processos PM2 existentes
echo "🛑 Parando processos PM2 existentes..."
pm2 stop opstop-backend 2>/dev/null || true
pm2 delete opstop-backend 2>/dev/null || true

# 11. Iniciar backend com PM2
echo "🚀 Iniciando backend com PM2..."
cd $HTDOCS_DIR/backend
pm2 start src/server.js --name opstop-backend --node-args="--experimental-modules"
pm2 save
pm2 startup

echo "✅ Configuração concluída!"
echo ""
echo "📋 Status PM2:"
pm2 status

echo ""
echo "📝 Logs PM2 (últimas 10 linhas):"
pm2 logs opstop-backend --lines 10 --nostream

ENDSSH

echo ""
echo "✅ Deploy to CloudPanel completed successfully!"
echo "🌐 Backend disponível em: http://$(sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST "hostname -I | awk '{print \$1}'"):3001"
