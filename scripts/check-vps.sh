#!/bin/bash
# Check VPS services status
# Usage: ./scripts/check-vps.sh

set -e

VPS_HOST="10.9.0.1"
VPS_USER="root"
VPS_PASS="k,92+DCm"

echo "🔍 Checking VPS services..."

sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST << 'ENDSSH'
set -e
cd /opt/opstop

echo ""
echo "📋 Container Status:"
docker compose ps

echo ""
echo "🔍 Backend Health Check:"
curl -s http://localhost:30001/api/health || echo "❌ Backend not responding"

echo ""
echo "🔍 Frontend Check:"
curl -s -I http://localhost:30001/ | head -3 || echo "❌ Frontend not responding"

echo ""
echo "📊 PM2 Status:"
docker compose exec backend pm2 status || echo "⚠️  PM2 not available"

echo ""
echo "📝 Recent Backend Logs:"
docker compose logs --tail=10 backend
ENDSSH

echo ""
echo "✅ Check complete!"
