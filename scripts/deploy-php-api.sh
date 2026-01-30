#!/bin/bash

# Deploy PHP API to VPS
# Usage: ./scripts/deploy-php-api.sh

set -e

VPS_HOST="10.9.0.1"
VPS_USER="root"
VPS_PASSWORD="k,92+DCm"
REMOTE_PATH="/home/opstop/htdocs/opstop.org"
LOCAL_PATH="opstopPHP/opstop.org"

echo "🚀 Fazendo deploy da API PHP para a VPS..."

# Check if sshpass is installed
if ! command -v sshpass &> /dev/null; then
    echo "❌ sshpass não está instalado. Instala com: brew install hudochenkov/sshpass/sshpass"
    exit 1
fi

# Test connection
echo "🔍 Testando conexão..."
sshpass -p "$VPS_PASSWORD" ssh -o StrictHostKeyChecking=no "$VPS_USER@$VPS_HOST" "echo 'Conexão OK'" || {
    echo "❌ Erro ao conectar à VPS"
    exit 1
}

# Create backup
echo "📋 Criando backup..."
sshpass -p "$VPS_PASSWORD" ssh -o StrictHostKeyChecking=no "$VPS_USER@$VPS_HOST" "
    if [ -d '$REMOTE_PATH/api' ]; then
        BACKUP_DIR=\"/home/opstop/backups/opstop.org/api.\$(date +%Y%m%d_%H%M%S)\"
        mkdir -p /home/opstop/backups/opstop.org
        cp -r '$REMOTE_PATH/api' \"\$BACKUP_DIR\"
        echo '✅ Backup criado: '\$BACKUP_DIR
    fi
"

# Create directories
echo "📁 Criando diretórios..."
sshpass -p "$VPS_PASSWORD" ssh -o StrictHostKeyChecking=no "$VPS_USER@$VPS_HOST" "
    mkdir -p '$REMOTE_PATH/api/routes'
    mkdir -p '$REMOTE_PATH/api/src'
    mkdir -p '$REMOTE_PATH/media/posts'
    mkdir -p '$REMOTE_PATH/media/avatars'
    mkdir -p '$REMOTE_PATH/media/ads'
    mkdir -p '$REMOTE_PATH/media/comments'
    chmod -R 755 '$REMOTE_PATH/media'
"

# Deploy files
echo "📤 Enviando ficheiros..."
sshpass -p "$VPS_PASSWORD" rsync -avz --delete \
    --exclude='vendor' \
    --exclude='.env' \
    --exclude='.git' \
    "$LOCAL_PATH/api/" "$VPS_USER@$VPS_HOST:$REMOTE_PATH/api/"

# Ensure .env symlink exists (config is in /home/opstop/config/opstop.org/api/.env)
echo "🔗 Verificando symlink do .env..."
sshpass -p "$VPS_PASSWORD" ssh -o StrictHostKeyChecking=no "$VPS_USER@$VPS_HOST" "
    if [ ! -L '$REMOTE_PATH/api/.env' ] && [ -f '/home/opstop/config/opstop.org/api/.env' ]; then
        ln -sf /home/opstop/config/opstop.org/api/.env '$REMOTE_PATH/api/.env'
        echo '✅ Symlink do .env criado'
    fi
"

# Set permissions
echo "🔐 Definindo permissões..."
sshpass -p "$VPS_PASSWORD" ssh -o StrictHostKeyChecking=no "$VPS_USER@$VPS_HOST" "
    chown -R opstop:opstop '$REMOTE_PATH/api'
    chown -R opstop:opstop '$REMOTE_PATH/media'
    chmod -R 755 '$REMOTE_PATH/api'
    chmod -R 755 '$REMOTE_PATH/media'
    # Remove .env from api directory if it's a regular file (should be symlink)
    if [ -f '$REMOTE_PATH/api/.env' ] && [ ! -L '$REMOTE_PATH/api/.env' ]; then
        echo '⚠️  .env encontrado como ficheiro regular. Deve ser symlink. Verifica manualmente.'
    fi
"

# Install composer dependencies if composer.json exists
echo "📦 Verificando dependências Composer..."
sshpass -p "$VPS_PASSWORD" ssh -o StrictHostKeyChecking=no "$VPS_USER@$VPS_HOST" "
    if [ -f '$REMOTE_PATH/api/composer.json' ]; then
        cd '$REMOTE_PATH/api'
        if [ ! -d 'vendor' ] || [ 'composer.json' -nt 'vendor' ]; then
            if command -v composer &> /dev/null; then
                composer install --no-dev --optimize-autoloader
                echo '✅ Dependências instaladas'
            else
                echo '⚠️  Composer não encontrado. Instala manualmente.'
            fi
        else
            echo '✅ Dependências já atualizadas'
        fi
    fi
"

echo "✅ Deploy concluído com sucesso!"
echo "🌐 API disponível em: https://opstop.org/api"
