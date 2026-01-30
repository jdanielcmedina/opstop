#!/bin/bash

# Build script for frontend-appwrite
# Usage: ./scripts/build-frontend.sh

set -e

echo "🚀 Fazendo build do frontend Appwrite..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
FRONTEND_DIR="frontend-appwrite"
BUILD_DIR="$FRONTEND_DIR/dist"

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

cd ..

echo -e "${GREEN}🎉 Build concluído!${NC}"
echo -e "${BLUE}📁 Ficheiros prontos em: $BUILD_DIR${NC}"

echo ""
echo -e "${YELLOW}📋 Para fazer deploy manual:${NC}"
echo "1. Acede ao servidor: ssh opstop@wiot.network"
echo "2. Faz backup: sudo cp -r /var/www/opstop.app /var/www/opstop.app.backup.\$(date +%Y%m%d_%H%M%S)"
echo "3. Envia os ficheiros do diretório $BUILD_DIR para /var/www/opstop.app"
echo "4. Define permissões: sudo chown -R www-data:www-data /var/www/opstop.app && sudo chmod -R 755 /var/www/opstop.app"

echo ""
echo -e "${BLUE}📊 Informações do build:${NC}"
echo "  - Diretório: $FRONTEND_DIR"
echo "  - Build: $(date)"
echo "  - Tamanho: $(du -sh $BUILD_DIR | cut -f1)"