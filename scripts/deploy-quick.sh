#!/bin/bash
# Quick deploy - Only updates code files (no rebuild)
# Usage: ./scripts/deploy-quick.sh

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

echo "⚡ Quick deploy (code only)..."

# Upload only source files
echo "📤 Uploading source files..."
sshpass -p "$VPS_PASS" rsync -avz \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude 'dist' \
  --exclude '*.log' \
  --exclude '.env.local' \
  --exclude '.env.dev' \
  --exclude '.dev-pids' \
  ./backend/src/ $VPS_USER@$VPS_HOST:$PROJECT_DIR/backend/src/

# Copy to container and restart
sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST << 'ENDSSH'
set -e
cd /opt/opstop

echo "📦 Copying files to container..."
docker compose cp backend/src backend:/app/src

echo "🔄 Restarting backend (PM2 will reload)..."
docker compose exec backend pm2 restart opstop-api-express

echo "✅ Quick deploy complete!"
echo ""
echo "📝 Backend logs (last 5 lines):"
docker compose logs --tail=5 backend
ENDSSH

echo ""
echo "✅ Quick deploy completed!"
