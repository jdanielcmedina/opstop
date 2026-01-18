#!/bin/bash
# Deploy to VPS - Updates files inside container
# Usage: ./scripts/deploy.sh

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

echo "🚀 Deploying OpStop to VPS..."

# Upload project files
echo "📤 Uploading files to VPS..."
sshpass -p "$VPS_PASS" rsync -avz \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude 'dist' \
  --exclude '*.log' \
  --exclude '.env.local' \
  --exclude '.env.dev' \
  --exclude '.dev-pids' \
  ./ $VPS_USER@$VPS_HOST:$PROJECT_DIR/

# Deploy on VPS
sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST << 'ENDSSH'
set -e
cd /opt/opstop

echo "🔄 Updating files in container..."

# Copy backend files to container
echo "  📦 Updating backend files..."
docker compose cp backend/src backend:/app/src 2>/dev/null || echo "    ⚠️  Could not copy, will rebuild"

# Copy frontend files to container (if needed)
echo "  📦 Frontend is built in container, rebuilding..."

# Rebuild and restart
echo "🔨 Rebuilding containers..."
docker compose build --no-cache backend

echo "🔄 Restarting backend container..."
docker compose restart backend

echo "⏳ Waiting for services..."
sleep 5

echo "✅ Deployment complete!"
echo ""
echo "📋 Container status:"
docker compose ps

echo ""
echo "📝 Backend logs (last 10 lines):"
docker compose logs --tail=10 backend
ENDSSH

echo ""
echo "✅ Deploy completed successfully!"
