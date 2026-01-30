#!/bin/bash
# Deploy only Express API to VPS
# Supports: Docker (default) or PM2
#
# Usage:
#   ./scripts/deploy-express.sh           # Docker
#   ./scripts/deploy-express.sh pm2       # PM2

set -e

DEPLOY_MODE="${1:-docker}"

if ! command -v sshpass &> /dev/null; then
  echo "❌ sshpass não encontrado. Instala: brew install sshpass"
  exit 1
fi

VPS_HOST="10.9.0.1"
VPS_USER="root"
VPS_PASS="k,92+DCm"

# Docker: project in /opt/opstop
# PM2: backend only in /home/opstop-api-express
if [ "$DEPLOY_MODE" = "pm2" ]; then
  REMOTE_DIR="/home/opstop-api-express"
  echo "🚀 Deploy Express API (PM2) to $VPS_USER@$VPS_HOST:$REMOTE_DIR"
else
  REMOTE_DIR="/opt/opstop"
  echo "🚀 Deploy Express API (Docker) to $VPS_USER@$VPS_HOST:$REMOTE_DIR"
fi

# ----- Upload files -----
echo "📤 Uploading files..."
if [ "$DEPLOY_MODE" = "pm2" ]; then
  sshpass -p "$VPS_PASS" rsync -avz \
    --exclude 'node_modules' \
    --exclude '.env' \
    --exclude '.git' \
    --exclude 'storage/uploads/*' \
    backend/ $VPS_USER@$VPS_HOST:$REMOTE_DIR/
else
  sshpass -p "$VPS_PASS" rsync -avz \
    --exclude 'node_modules' \
    --exclude '.git' \
    --exclude '*.log' \
    --exclude '.env.local' \
    --exclude '.env.dev' \
    ./ $VPS_USER@$VPS_HOST:$REMOTE_DIR/
fi

# ----- On VPS: install & restart -----
if [ "$DEPLOY_MODE" = "pm2" ]; then
  sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST << 'ENDSSH'
    set -e
    cd /home/opstop-api-express
    mkdir -p storage/uploads logs

    npm install --omit=dev

    if ! command -v pm2 &> /dev/null; then
      npm install -g pm2
    fi

    pm2 delete opstop-api-express 2>/dev/null || true
    pm2 start ecosystem.config.cjs
    pm2 save

    echo "✅ PM2: opstop-api-express running on port 3001"
    pm2 status
ENDSSH
else
  sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST << 'ENDSSH'
    set -e
    cd /opt/opstop

    docker compose build --no-cache backend
    docker compose up -d backend

    echo "✅ Docker: backend container running"
    docker compose ps backend
    docker compose logs --tail=20 backend
ENDSSH
fi

echo ""
echo "✅ Deploy finished."
if [ "$DEPLOY_MODE" = "pm2" ]; then
  echo "   API: http://$VPS_HOST:3001"
  echo "   Logs: ssh $VPS_USER@$VPS_HOST 'pm2 logs opstop-api-express'"
else
  echo "   API: http://$VPS_HOST:30001 (or BACKEND_PORT from .env)"
  echo "   Logs: ssh $VPS_USER@$VPS_HOST 'docker compose logs -f backend'"
fi