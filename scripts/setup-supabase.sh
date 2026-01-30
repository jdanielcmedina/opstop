#!/bin/bash
# Setup Supabase self-hosted for multiple projects
# Usage: ./scripts/setup-supabase.sh

set -e

echo "🚀 Setting up Supabase self-hosted instances..."

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "❌ Por favor executa como root (sudo)"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
apt-get update

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "📦 Installing Docker..."
    apt-get install -y docker.io
else
    echo "✅ Docker já está instalado"
fi

# Check if docker-compose is installed
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "📦 Installing docker-compose..."
    apt-get install -y docker-compose-plugin
else
    echo "✅ Docker Compose já está instalado"
fi

# Install git if not present
if ! command -v git &> /dev/null; then
    apt-get install -y git
fi

# Create base directory
SUPABASE_DIR="/opt/supabase"
mkdir -p $SUPABASE_DIR
cd $SUPABASE_DIR

# Clone Supabase repository if not exists
if [ ! -d "supabase" ]; then
    echo "📥 Cloning Supabase repository..."
    git clone --depth 1 https://github.com/supabase/supabase.git
fi

# Check if docker directory exists
if [ ! -d "supabase/docker" ]; then
    echo "❌ Diretório supabase/docker não encontrado após clone"
    exit 1
fi

cd supabase/docker

# Projects configuration
PROJECTS=("estousemluz" "opstop" "menurb")

# Port mappings for each project
declare -A KONG_HTTP
declare -A KONG_HTTPS
declare -A STUDIO
declare -A POSTGRES
declare -A GOTRUE
declare -A REALTIME
declare -A STORAGE
declare -A FUNCTIONS
declare -A ANALYTICS

KONG_HTTP["estousemluz"]=18000
KONG_HTTPS["estousemluz"]=18443
STUDIO["estousemluz"]=13000
POSTGRES["estousemluz"]=15433
GOTRUE["estousemluz"]=19999
REALTIME["estousemluz"]=14000
STORAGE["estousemluz"]=15000
FUNCTIONS["estousemluz"]=19000
ANALYTICS["estousemluz"]=14001

KONG_HTTP["opstop"]=28000
KONG_HTTPS["opstop"]=28443
STUDIO["opstop"]=23000
POSTGRES["opstop"]=25433
GOTRUE["opstop"]=29999
REALTIME["opstop"]=24000
STORAGE["opstop"]=25000
FUNCTIONS["opstop"]=29000
ANALYTICS["opstop"]=24001

KONG_HTTP["menurb"]=38000
KONG_HTTPS["menurb"]=38443
STUDIO["menurb"]=33000
POSTGRES["menurb"]=35433
GOTRUE["menurb"]=39999
REALTIME["menurb"]=34000
STORAGE["menurb"]=35000
FUNCTIONS["menurb"]=39000
ANALYTICS["menurb"]=34001

# Setup each project
for PROJECT in "${PROJECTS[@]}"; do
    echo ""
    echo "🔧 Setting up $PROJECT..."
    
    PROJECT_DIR="$SUPABASE_DIR/$PROJECT"
    mkdir -p $PROJECT_DIR
    
    # Copy docker-compose template
    cp docker-compose.yml $PROJECT_DIR/
    
    # Create .env file from template if exists, otherwise create default
    if [ -f ".env.example" ]; then
        cp .env.example $PROJECT_DIR/.env
    elif [ -f ".env" ]; then
        cp .env $PROJECT_DIR/.env
    else
        # Create basic .env file
        cat > $PROJECT_DIR/.env << 'ENVEOF'
POSTGRES_PASSWORD=your-super-secret-and-long-postgres-password
JWT_SECRET=your-super-secret-jwt-token-with-at-least-32-characters-long
ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU
ENVEOF
    fi
    
    cd $PROJECT_DIR
    
    # Generate secrets
    POSTGRES_PASSWORD=$(openssl rand -base64 32 | tr -d '\n' | tr -d '/')
    JWT_SECRET=$(openssl rand -base64 32 | tr -d '\n' | tr -d '/')
    
    # Update .env file using Python for safe string replacement
    POSTGRES_PASSWORD_ESC=$(echo "$POSTGRES_PASSWORD" | sed 's/[[\.*^$()+?{|]/\\&/g')
    JWT_SECRET_ESC=$(echo "$JWT_SECRET" | sed 's/[[\.*^$()+?{|]/\\&/g')
    
    python3 << EOF
import re
import sys

POSTGRES_PASSWORD = "$POSTGRES_PASSWORD_ESC"
JWT_SECRET = "$JWT_SECRET_ESC"

env_file = '.env'
with open(env_file, 'r') as f:
    content = f.read()

# Replace passwords and secrets
content = re.sub(r'POSTGRES_PASSWORD=.*', f'POSTGRES_PASSWORD={POSTGRES_PASSWORD}', content)
content = re.sub(r'JWT_SECRET=.*', f'JWT_SECRET={JWT_SECRET}', content)

with open(env_file, 'w') as f:
    f.write(content)
EOF
    
    # Update docker-compose.yml with custom ports
    # Format: HOST_PORT:CONTAINER_PORT
    sed -i "s|\"8000:8000\"|\"${KONG_HTTP[$PROJECT]}:8000\"|g" docker-compose.yml
    sed -i "s|8000:8000|${KONG_HTTP[$PROJECT]}:8000|g" docker-compose.yml
    sed -i "s|\"8443:8443\"|\"${KONG_HTTPS[$PROJECT]}:8443\"|g" docker-compose.yml
    sed -i "s|8443:8443|${KONG_HTTPS[$PROJECT]}:8443|g" docker-compose.yml
    sed -i "s|\"3000:3000\"|\"${STUDIO[$PROJECT]}:3000\"|g" docker-compose.yml
    sed -i "s|3000:3000|${STUDIO[$PROJECT]}:3000|g" docker-compose.yml
    sed -i "s|\"5432:5432\"|\"${POSTGRES[$PROJECT]}:5432\"|g" docker-compose.yml
    sed -i "s|5432:5432|${POSTGRES[$PROJECT]}:5432|g" docker-compose.yml
    sed -i "s|\"9999:9999\"|\"${GOTRUE[$PROJECT]}:9999\"|g" docker-compose.yml
    sed -i "s|9999:9999|${GOTRUE[$PROJECT]}:9999|g" docker-compose.yml
    sed -i "s|\"4000:4000\"|\"${REALTIME[$PROJECT]}:4000\"|g" docker-compose.yml
    sed -i "s|4000:4000|${REALTIME[$PROJECT]}:4000|g" docker-compose.yml
    sed -i "s|- 4000:4000|- ${REALTIME[$PROJECT]}:4000|g" docker-compose.yml
    # Analytics also uses port 4000 internally, but we need to replace the host port
    # Analytics uses port 4000 internally, replace host port
    sed -i "s|14000:4000|${ANALYTICS[$PROJECT]}:4000|g" docker-compose.yml
    sed -i "s|24000:4000|${ANALYTICS[$PROJECT]}:4000|g" docker-compose.yml
    sed -i "s|34000:4000|${ANALYTICS[$PROJECT]}:4000|g" docker-compose.yml
    sed -i "s|\"5000:5000\"|\"${STORAGE[$PROJECT]}:5000\"|g" docker-compose.yml
    sed -i "s|5000:5000|${STORAGE[$PROJECT]}:5000|g" docker-compose.yml
    sed -i "s|\"9000:9000\"|\"${FUNCTIONS[$PROJECT]}:9000\"|g" docker-compose.yml
    sed -i "s|9000:9000|${FUNCTIONS[$PROJECT]}:9000|g" docker-compose.yml
    
    # Update container names to avoid conflicts
    sed -i "s|container_name: supabase_|container_name: supabase_${PROJECT}_|g" docker-compose.yml
    sed -i "s|container_name: studio|container_name: supabase_${PROJECT}_studio|g" docker-compose.yml
    sed -i "s|container_name: kong|container_name: supabase_${PROJECT}_kong|g" docker-compose.yml
    sed -i "s|container_name: auth|container_name: supabase_${PROJECT}_auth|g" docker-compose.yml
    sed -i "s|container_name: rest|container_name: supabase_${PROJECT}_rest|g" docker-compose.yml
    sed -i "s|container_name: realtime|container_name: supabase_${PROJECT}_realtime|g" docker-compose.yml
    sed -i "s|container_name: storage|container_name: supabase_${PROJECT}_storage|g" docker-compose.yml
    sed -i "s|container_name: functions|container_name: supabase_${PROJECT}_functions|g" docker-compose.yml
    sed -i "s|container_name: postgres|container_name: supabase_${PROJECT}_postgres|g" docker-compose.yml
    
    # Update network names
    sed -i "s|supabase_network|supabase_${PROJECT}_network|g" docker-compose.yml
    
    # Update volume names
    sed -i "s|supabase_db_|supabase_${PROJECT}_db_|g" docker-compose.yml
    sed -i "s|supabase_storage_|supabase_${PROJECT}_storage_|g" docker-compose.yml
    
    echo "✅ $PROJECT configured"
    echo "   Kong HTTP: ${KONG_HTTP[$PROJECT]}"
    echo "   Kong HTTPS: ${KONG_HTTPS[$PROJECT]}"
    echo "   Studio: ${STUDIO[$PROJECT]}"
    echo "   Postgres: ${POSTGRES[$PROJECT]}"
    echo ""
done

echo ""
echo "✅ Setup complete!"
echo ""
echo "Para iniciar cada instância:"
for PROJECT in "${PROJECTS[@]}"; do
    echo "  cd /opt/supabase/$PROJECT && docker compose up -d"
done
echo ""
echo "Para parar:"
for PROJECT in "${PROJECTS[@]}"; do
    echo "  cd /opt/supabase/$PROJECT && docker compose down"
done
