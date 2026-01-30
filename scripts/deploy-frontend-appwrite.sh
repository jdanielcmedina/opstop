#!/bin/bash

# Deploy script for frontend-appwrite
# Usage: ./scripts/deploy-frontend-appwrite.sh

set -e

echo "🚀 Iniciando deploy do frontend Appwrite..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
FRONTEND_DIR="frontend-appwrite"
BUILD_DIR="$FRONTEND_DIR/dist"
REMOTE_USER="opstop"
REMOTE_HOST="wiot.network"
REMOTE_PATH="/var/www/opstop.app"

# Check if we're in the right directory
if [ ! -d "$FRONTEND_DIR" ]; then
    echo -e "${RED}❌ Diretório $FRONTEND_DIR não encontrado!${NC}"
    echo "Execute este script a partir da raiz do projeto."
    exit 1
fi

# Step 1: Install dependencies
echo -e "${BLUE}📦 Instalando dependências...${NC}"
cd $FRONTEND_DIR
npm ci

# Step 2: Build the project
echo -e "${BLUE}🔨 Fazendo build do projeto...${NC}"
npm run build

# Check if build was successful
if [ ! -d "dist" ]; then
    echo -e "${RED}❌ Build falhou! Diretório dist não foi criado.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Build concluído com sucesso!${NC}"

# Step 3: Deploy to server
echo -e "${BLUE}🚀 Fazendo deploy para o servidor...${NC}"

# Create backup of current version
echo -e "${YELLOW}📋 Criando backup da versão atual...${NC}"
ssh $REMOTE_USER@$REMOTE_HOST "
    if [ -d '$REMOTE_PATH' ]; then
        sudo cp -r $REMOTE_PATH $REMOTE_PATH.backup.$(date +%Y%m%d_%H%M%S)
        echo 'Backup criado com sucesso'
    fi
"

# Upload new files
echo -e "${YELLOW}📤 Enviando ficheiros...${NC}"
rsync -avz --delete dist/ $REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH/

# Set correct permissions
echo -e "${YELLOW}🔐 Definindo permissões...${NC}"
ssh $REMOTE_USER@$REMOTE_HOST "
    sudo chown -R www-data:www-data $REMOTE_PATH
    sudo chmod -R 755 $REMOTE_PATH
"

# Test if the site is accessible
echo -e "${BLUE}🧪 Testando se o site está acessível...${NC}"
if curl -f -s https://opstop.app > /dev/null; then
    echo -e "${GREEN}✅ Site está online e acessível!${NC}"
else
    echo -e "${YELLOW}⚠️  Site pode não estar totalmente acessível ainda...${NC}"
fi

cd ..

echo -e "${GREEN}🎉 Deploy concluído com sucesso!${NC}"
echo -e "${BLUE}🌐 Site disponível em: https://opstop.app${NC}"

# Show deployment info
echo -e "${BLUE}📊 Informações do deploy:${NC}"
echo "  - Diretório: $FRONTEND_DIR"
echo "  - Build: $(date)"
echo "  - Servidor: $REMOTE_HOST"
echo "  - Caminho remoto: $REMOTE_PATH"