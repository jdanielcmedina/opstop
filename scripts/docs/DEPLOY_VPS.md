# Deploy na VPS - OpStop

## Pré-requisitos

- Acesso SSH à VPS (10.9.0.1)
- Docker e Docker Compose instalados (o script instala automaticamente)

## Deploy Automático

Executa o script de deploy:

```bash
./deploy-vps.sh
```

Este script vai:
1. Conectar à VPS
2. Instalar Docker se necessário
3. Fazer upload de todos os ficheiros
4. Criar ficheiros `.env` com passwords geradas
5. Construir e iniciar os containers
6. Inicializar a base de dados PostgreSQL

## Configuração Manual (se necessário)

### 1. Conectar à VPS

```bash
ssh root@10.9.0.1
# Password: k,92+DCm
```

### 2. Navegar para o diretório do projeto

```bash
cd /opt/opstop
```

### 3. Editar variáveis de ambiente

```bash
nano .env
```

Configurações importantes:
- `POSTGRES_PASSWORD`: Password da base de dados
- `JWT_SECRET`: Secret para JWT tokens
- `CORS_ORIGIN`: URL do frontend (ex: `https://opstop.org`)

### 4. Iniciar/Reiniciar containers

```bash
docker-compose up -d --build
```

### 5. Ver logs

```bash
# Todos os serviços
docker-compose logs -f

# Apenas backend
docker-compose logs -f backend

# Apenas frontend
docker-compose logs -f frontend

# Apenas postgres
docker-compose logs -f postgres
```

## Configuração CloudPanel

### Proxy Reverso para API

No CloudPanel, configura um proxy reverso:

**Para a API** (`opstop.org/api/*`):
- **Location**: `/api/`
- **Proxy Pass**: `http://localhost:30001/api/`
- **Proxy Pass Reverse**: `http://localhost:30001/api/`

**Para o Frontend** (`opstop.org/*`):
- **Location**: `/`
- **Proxy Pass**: `http://localhost:30002/`
- **Proxy Pass Reverse**: `http://localhost:30002/`

### Exemplo de configuração Nginx (se configuraste manualmente)

```nginx
server {
    listen 80;
    server_name opstop.org;

    # Frontend
    location / {
        proxy_pass http://localhost:30002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # API
    location /api/ {
        proxy_pass http://localhost:30001/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Portas

- **Backend API**: `30001` (interno: 3001)
- **Frontend**: `30002` (interno: 80)
- **PostgreSQL**: `5432` (apenas interno, não exposto)

## Comandos Úteis

### Parar containers
```bash
docker-compose down
```

### Reiniciar um serviço
```bash
docker-compose restart backend
```

### Entrar no container
```bash
# Backend
docker-compose exec backend sh

# Postgres
docker-compose exec postgres psql -U opstop -d opstop
```

### Ver estado dos containers
```bash
docker-compose ps
```

### Atualizar código
```bash
# Na VPS
cd /opt/opstop
git pull  # se usares git
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## Troubleshooting

### Container não inicia
```bash
docker-compose logs [service-name]
```

### Base de dados não conecta
1. Verifica se o container postgres está a correr: `docker-compose ps`
2. Verifica logs: `docker-compose logs postgres`
3. Verifica variáveis de ambiente: `cat .env`

### Porta já em uso
Altera a porta no `.env` e reinicia: `docker-compose up -d`

### Rebuild completo
```bash
docker-compose down -v  # ⚠️ Remove volumes (apaga BD)
docker-compose build --no-cache
docker-compose up -d
# Depois inicializa BD novamente: ./init-db.sh
```

## Estrutura de URLs

Após configuração:
- **Frontend**: `https://opstop.org/`
- **API**: `https://opstop.org/api/posts`, `https://opstop.org/api/users`, etc.
- **Health Check**: `https://opstop.org/api/health`
- **Uploads**: `https://opstop.org/api/uploads/...`
