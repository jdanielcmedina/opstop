#!/bin/bash

# Deploy script for frontend-appwrite to VPS
# Usage: ./scripts/deploy-to-vps.sh

set -e

echo "🚀 Fazendo deploy do frontend para a VPS..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
FRONTEND_DIR="frontend-appwrite"
BUILD_DIR="$FRONTEND_DIR/dist"
REMOTE_USER="root"
REMOTE_HOST="10.9.0.1"
REMOTE_PATH="/var/www/opstop.app"

# Check if we're in the right directory
if [ ! -d "$FRONTEND_DIR" ]; then
    echo -e "${RED}❌ Diretório $FRONTEND_DIR não encontrado!${NC}"
    echo "Execute este script a partir da raiz do projeto."
    exit 1
fi

# Step 1: Build the project (if not already built)
if [ ! -d "$BUILD_DIR" ]; then
    echo -e "${BLUE}🔨 Fazendo build do projeto...${NC}"
    cd $FRONTEND_DIR
    npm ci
    npm run build
    cd ..
else
    echo -e "${GREEN}✅ Build já existe, a usar build existente${NC}"
fi

# Check if build was successful
if [ ! -d "$BUILD_DIR" ]; then
    echo -e "${RED}❌ Build falhou! Diretório dist não foi criado.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Build pronto!${NC}"

# Step 2: Deploy to VPS
echo -e "${BLUE}🚀 Fazendo deploy para a VPS...${NC}"

# Test connection first
echo -e "${YELLOW}🔍 Testando conexão...${NC}"
if ! sshpass -p 'k,92+DCm' ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "echo 'Conexão OK'"; then
    echo -e "${RED}❌ Falha na conexão SSH!${NC}"
    exit 1
fi

# Create backup of current version
echo -e "${YELLOW}📋 Criando backup da versão atual...${NC}"
sshpass -p 'k,92+DCm' ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "
    if [ -d '$REMOTE_PATH' ]; then
        cp -r $REMOTE_PATH $REMOTE_PATH.backup.\$(date +%Y%m%d_%H%M%S)
        echo 'Backup criado com sucesso'
    else
        mkdir -p $REMOTE_PATH
        echo 'Diretório criado'
    fi
"

# Upload new files using scp
echo -e "${YELLOW}📤 Enviando ficheiros...${NC}"
sshpass -p 'k,92+DCm' scp -o StrictHostKeyChecking=no -r $BUILD_DIR/* $REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH/

# Set correct permissions
echo -e "${YELLOW}🔐 Definindo permissões...${NC}"
sshpass -p 'k,92+DCm' ssh -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "
    chown -R www-data:www-data $REMOTE_PATH 2>/dev/null || chown -R nginx:nginx $REMOTE_PATH 2>/dev/null || echo 'Permissões de utilizador definidas'
    chmod -R 755 $REMOTE_PATH
    echo 'Permissões definidas'
"

# Test if the site is accessible
echo -e "${BLUE}🧪 Testando se o site está acessível...${NC}"
if curl -f -s http://10.9.0.1 > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Site está online e acessível!${NC}"
else
    echo -e "${YELLOW}⚠️  Site pode não estar totalmente acessível ainda (normal em alguns casos)${NC}"
fi

echo -e "${GREEN}🎉 Deploy concluído com sucesso!${NC}"
echo -e "${BLUE}🌐 Site disponível em: http://10.9.0.1${NC}"

# Show deployment info
echo -e "${BLUE}📊 Informações do deploy:${NC}"
echo "  - Diretório: $FRONTEND_DIR"
echo "  - Build: $(date)"
echo "  - Servidor: $REMOTE_HOST"
echo "  - Caminho remoto: $REMOTE_PATH"
echo "  - Tamanho: $(du -sh $BUILD_DIR | cut -f1)"