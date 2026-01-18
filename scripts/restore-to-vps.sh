#!/bin/bash
# Restore dump local para a VPS
# Usage: ./scripts/restore-to-vps.sh [dump_file]

set -e

VPS_HOST="10.9.0.1"
VPS_USER="root"
VPS_PASS="k,92+DCm"
PROJECT_DIR="/opt/opstop"

# Find latest dump if not provided
if [ -z "$1" ]; then
  DUMP_FILE=$(ls -t scripts/opstop_local_dump_*.sql 2>/dev/null | head -1)
  if [ -z "$DUMP_FILE" ]; then
    echo "❌ Nenhum dump encontrado!"
    echo "   Cria um dump: ./scripts/dump-local-db.sh"
    exit 1
  fi
  echo "📁 Usando dump mais recente: $DUMP_FILE"
else
  DUMP_FILE="$1"
fi

if [ ! -f "$DUMP_FILE" ]; then
  echo "❌ Ficheiro não encontrado: $DUMP_FILE"
  exit 1
fi

echo "📤 Enviando dump para VPS..."
sshpass -p "$VPS_PASS" scp -o StrictHostKeyChecking=no "$DUMP_FILE" $VPS_USER@$VPS_HOST:$PROJECT_DIR/

DUMP_NAME=$(basename "$DUMP_FILE")

echo "📊 Aplicando dump na VPS..."
sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST << ENDSSH
cd $PROJECT_DIR
docker compose exec -T postgres psql -U opstop -d opstop < $DUMP_NAME
echo "✅ Dump aplicado na VPS!"
ENDSSH

echo ""
echo "🔄 Reiniciando backend na VPS..."
sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST "cd $PROJECT_DIR && docker compose restart backend"

echo ""
echo "✅ Restore completo!"
