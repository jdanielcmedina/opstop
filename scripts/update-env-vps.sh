#!/bin/bash
# Update .env file on VPS with production values
# Usage: ./scripts/update-env-vps.sh

set -e

VPS_HOST="10.9.0.1"
VPS_USER="root"
VPS_PASS="k,92+DCm"
PROJECT_DIR="/opt/opstop"

echo "📝 Updating .env on VPS..."

sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST << 'ENDSSH'
set -e
cd /opt/opstop

cat > backend/.env << 'ENVFILE'
APP_DEBUG=false
APP_ENV=production

DB_HOST=postgres
DB_NAME=opstop
DB_USER=opstop
DB_PASSWORD=j5pTP1jbRlKmymDfOEcA
DB_PORT=5432

JWT_SECRET=17dd022b02eb777ec23043ab9cbd590a286592d66eed8e94a861a6fd9002ba1b
JWT_EXPIRATION=86400

EMAIL_HOST=smtp.zeptomail.eu
EMAIL_PORT=587
EMAIL_USER=emailapikey
EMAIL_PASS=yA6KbHtZvQT+w2pZRUE6g5aJ8Ihhr/s7jSm+7i7meMwvLtSyjqE90RNsJYC6cmOI0I7V4f1Xbd5DLoDr79tYLMIxYIMAeJTGTuv4P2uV48xh8ciEYNYmhJyrBLAZF65LdhsnCCkyT/giWA==
EMAIL_FROM=noreply@opstop.org
EMAIL_FROM_NAME=OPSTOP

FRONTEND_URL=https://opstop.org

CORS_ORIGINS=https://opstop.org,http://localhost:5173,http://localhost:5174,http://localhost:8000

UPLOAD_MAX_SIZE=5242880
UPLOAD_DIR=storage/uploads/

API_PREFIX=/api
PORT=3001
NODE_ENV=production
ENVFILE

echo "✅ .env updated on VPS"
ENDSSH

echo "✅ .env file updated successfully!"
