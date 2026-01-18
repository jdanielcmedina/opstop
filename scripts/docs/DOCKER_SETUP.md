# Docker Setup - OpStop

Este projeto usa Docker Compose para executar o backend Express, frontend React e base de dados PostgreSQL.

## Estrutura

- **Backend**: Node.js + Express (porta 3001)
- **Frontend**: React + Vite servido com Nginx (porta 80)
- **Database**: PostgreSQL 16 (porta 5432)

## Pré-requisitos

- Docker
- Docker Compose

## Configuração

1. Copia o ficheiro `.env.example` para `.env` na raiz do projeto:
```bash
cp .env.example .env
```

2. Edita o `.env` com as tuas configurações:
   - Credenciais da base de dados PostgreSQL
   - JWT Secret
   - Portas (se necessário)
   - CORS Origin (URL do frontend)

3. Cria um ficheiro `.env` no diretório `backend/` com as mesmas variáveis de base de dados:
```bash
cp .env.example backend/.env
```

## Primeira Execução

1. Constrói e inicia os containers:
```bash
docker-compose up -d --build
```

2. Verifica o estado dos containers:
```bash
docker-compose ps
```

3. Vê os logs:
```bash
docker-compose logs -f
```

## Atualização

Para atualizar os containers com as últimas alterações:

```bash
./update-docker.sh
```

Ou manualmente:
```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## Comandos Úteis

### Ver logs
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

### Parar containers
```bash
docker-compose down
```

### Parar e remover volumes (⚠️ apaga dados da BD)
```bash
docker-compose down -v
```

### Reiniciar um serviço específico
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

## Migração de MySQL para PostgreSQL

Se estás a migrar de MySQL, precisas de:

1. Exportar dados do MySQL
2. Converter o schema SQL para PostgreSQL
3. Importar para PostgreSQL

### Schema PostgreSQL

O schema precisa de ser adaptado para PostgreSQL:
- `AUTO_INCREMENT` → `SERIAL` ou `GENERATED ALWAYS AS IDENTITY`
- `DATETIME` → `TIMESTAMP`
- `TEXT` → `TEXT` (igual)
- `VARCHAR` → `VARCHAR` (igual)
- `BOOLEAN` → `BOOLEAN` (igual, mas valores podem ser diferentes)

## Troubleshooting

### Container não inicia
```bash
docker-compose logs [service-name]
```

### Base de dados não conecta
Verifica:
- Variáveis de ambiente no `.env`
- Se o container postgres está a correr: `docker-compose ps`
- Logs do postgres: `docker-compose logs postgres`

### Porta já em uso
Altera a porta no `.env` e no `docker-compose.yml`

### Rebuild completo
```bash
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d
```

## Volumes

- `postgres_data`: Dados persistentes do PostgreSQL
- `./backend/storage/uploads`: Ficheiros uploadados

## Rede

Todos os serviços estão na rede `opstop-network` e podem comunicar usando os nomes dos serviços:
- Backend → Postgres: `postgres:5432`
- Frontend → Backend: `backend:3001` (se necessário)
