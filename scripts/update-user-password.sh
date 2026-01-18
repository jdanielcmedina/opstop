#!/bin/bash
# Atualiza a password de um utilizador na BD remota
# Usage: ./scripts/update-user-password.sh <email> <password>

set -e

if [ $# -lt 2 ]; then
  echo "❌ Uso: ./scripts/update-user-password.sh <email> <password>"
  exit 1
fi

EMAIL="$1"
PASSWORD="$2"

VPS_HOST="10.9.0.1"
VPS_USER="root"
VPS_PASS="k,92+DCm"
PROJECT_DIR="/opt/opstop"

echo "🔐 Atualizando password para: $EMAIL"

# Generate password hash locally
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/../backend"

HASH=$(node --input-type=module -e "
import bcrypt from 'bcryptjs';
const hash = await bcrypt.hash('$PASSWORD', 10);
console.log(hash);
")

cd "$SCRIPT_DIR/../"

echo "📤 Atualizando na VPS..."

# Escape the hash for SQL
ESCAPED_HASH=$(echo "$HASH" | sed "s/\$/\\\$/g")

sshpass -p "$VPS_PASS" ssh -o StrictHostKeyChecking=no $VPS_USER@$VPS_HOST "cd $PROJECT_DIR && docker compose exec -T postgres psql -U opstop -d opstop -c \"UPDATE users SET password = '$ESCAPED_HASH' WHERE email = '$EMAIL';\"" 2>&1

echo ""
echo "✅ Password atualizada para $EMAIL"
