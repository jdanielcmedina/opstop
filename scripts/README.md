# OpStop - Alertas de Trânsito

Aplicação web para alertas de trânsito em tempo real.

## 🚀 Estrutura do Projeto

```
opstop.app/
├── backend/          # Backend Express.js + API
├── frontend/         # Frontend React + Vite
├── scripts/          # Scripts de desenvolvimento e deploy
└── docker-compose.yml # Produção (VPS apenas)
```

## 💻 Desenvolvimento Local

**Sem Docker!** Desenvolvimento nativo com Node.js.

### Pré-requisitos
- Node.js 20+
- PostgreSQL (local ou remoto na VPS)

### Verificar Configuração

Antes de iniciar, verifica se tudo está configurado:

```bash
./scripts/check-dev-setup.sh
```

Este script verifica:
- ✅ Node.js instalado
- ✅ PostgreSQL instalado e a correr
- ✅ BD local `opstop_dev` criada
- ✅ Dependencies instaladas
- ✅ `.env` configurado corretamente

### Iniciar Desenvolvimento

```bash
./scripts/dev.sh
```

Isto vai:
- ✅ Instalar dependências (se necessário)
- ✅ Verificar PostgreSQL e BD local
- ✅ Iniciar Backend na porta 3001 (com hot reload)
- ✅ Iniciar Frontend na porta 5173 (com hot reload)

### Acessos Locais

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001/api
- **Health Check**: http://localhost:3001/api/health

### Parar Desenvolvimento

```bash
./scripts/dev-stop.sh
```

Ou simplesmente `Ctrl+C` no terminal onde está a correr.

### Base de Dados Local

#### 1. Instalar PostgreSQL

**macOS (Homebrew):**
```bash
brew install postgresql@16
brew services start postgresql@16
```

**Ou instala Postgres.app:** https://postgresapp.com/

#### 2. Configurar BD Local

```bash
./scripts/setup-local-db.sh
```

Este script:
- ✅ Cria a base de dados `opstop_dev`
- ✅ Cria o utilizador `opstop` com password `opstop_dev_password`
- ✅ Aplica o schema completo (`scripts/opstop_postgres.sql`)

#### 3. Configuração Backend

O script `dev.sh` cria automaticamente `backend/.env` com:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=opstop_dev
DB_USER=opstop
DB_PASSWORD=opstop_dev_password
API_PREFIX=/api
PORT=3001
NODE_ENV=development
JWT_SECRET=dev_jwt_secret_change_in_production
CORS_ORIGIN=http://localhost:5173
```

#### 4. Usar BD Remota (VPS)

Se preferires usar a BD da VPS em desenvolvimento:

```bash
cp backend/.env.remote.example backend/.env.remote
# Edita backend/.env.remote e define DB_PASSWORD (da VPS)
```

O `dev.sh` detecta automaticamente `.env.remote` e usa essas credenciais.

**Requisitos:**
- VPN ligada à VPS
- Postgres na VPS com porta `15432` exposta (já configurado no `docker-compose.yml`)

## 🚀 Deploy para VPS

### Deploy Completo (com rebuild)

```bash
./scripts/deploy.sh
```

Este script:
- ✅ Faz upload de todos os ficheiros para a VPS
- ✅ Reconstrói os containers Docker
- ✅ Reinicia os serviços
- ✅ Garante que o Node.js nunca cai (PM2)

### Deploy Rápido (apenas código)

```bash
./scripts/deploy-quick.sh
```

Este script:
- ✅ Faz upload apenas dos ficheiros de código
- ✅ Copia para dentro do container
- ✅ Reinicia PM2 (sem rebuild)
- ⚡ Muito mais rápido!

**Usa quando:**
- Mudaste apenas código JavaScript
- Não mudaste dependências
- Não mudaste Dockerfiles

## 🔒 Garantia de Uptime na VPS

O servidor Node.js **NUNCA vai abaixo** porque:

1. **PM2 no Container**: Process manager que reinicia automaticamente
2. **Docker Restart Policy**: `restart: unless-stopped`
3. **Health Checks**: PostgreSQL verificado antes de iniciar backend
4. **Auto-restart Config**: PM2 configurado com múltiplas proteções

### Verificar Status na VPS

```bash
ssh root@10.9.0.1
cd /opt/opstop
docker compose ps
docker compose logs -f backend
docker compose exec backend pm2 status
```

## 📝 Scripts Disponíveis

| Script | Descrição |
|--------|-----------|
| `scripts/check-dev-setup.sh` | Verifica se o ambiente de desenvolvimento está configurado |
| `scripts/dev.sh` | Inicia ambiente de desenvolvimento local |
| `scripts/dev-stop.sh` | Para ambiente de desenvolvimento |
| `scripts/setup-local-db.sh` | Configura PostgreSQL local (cria BD e aplica schema) |
| `scripts/dump-local-db.sh` | Cria dump da BD local (para migração/deploy) |
| `scripts/restore-to-vps.sh` | Restaura dump local para a VPS |
| `scripts/deploy.sh` | Deploy completo para VPS (com rebuild) |
| `scripts/deploy-quick.sh` | Deploy rápido (apenas código) |

## 🛠️ Comandos Úteis

### Desenvolvimento Local

```bash
# Configurar BD local (primeira vez)
./scripts/setup-local-db.sh

# Iniciar
./scripts/dev.sh

# Parar
./scripts/dev-stop.sh

# Criar dump da BD local
./scripts/dump-local-db.sh

# Restaurar dump na VPS
./scripts/restore-to-vps.sh [dump_file]

# Instalar dependências manualmente
cd backend && npm install
cd frontend && npm install
```

### Produção (VPS)

```bash
# Deploy completo
./scripts/deploy.sh

# Deploy rápido (apenas código)
./scripts/deploy-quick.sh

# Ver logs
ssh root@10.9.0.1 "cd /opt/opstop && docker compose logs -f"

# Reiniciar
ssh root@10.9.0.1 "cd /opt/opstop && docker compose restart backend"

# Ver status PM2
ssh root@10.9.0.1 "cd /opt/opstop && docker compose exec backend pm2 status"
```

## 📚 Estrutura de URLs

### Desenvolvimento Local
- Frontend: `http://localhost:5173`
- API: `http://localhost:3001/api/posts`
- Health: `http://localhost:3001/api/health`

### Produção (VPS)
- Frontend: `https://opstop.org/`
- API: `https://opstop.org/api/posts`
- Health: `https://opstop.org/api/health`

## 🔧 Troubleshooting

### Backend não inicia localmente
```bash
# Verificar se Node.js está instalado
node --version

# Instalar dependências
cd backend && npm install

# Verificar .env
cat backend/.env
```

### Frontend não conecta à API
Verificar `CORS_ORIGIN` no `backend/.env` e URL da API no frontend.

### Deploy falha
```bash
# Verificar conexão SSH
ssh root@10.9.0.1

# Ver logs na VPS
ssh root@10.9.0.1 "cd /opt/opstop && docker compose logs backend"
```

## 📦 Ficheiros Docker (Apenas VPS)

Os ficheiros Docker estão apenas para produção na VPS:
- `docker-compose.yml` - Configuração produção
- `backend/Dockerfile` - Build produção com PM2
- `frontend/Dockerfile` - Build frontend (não usado, integrado no backend)

**Não precisas de Docker localmente!**
