# Deploy da API Express.js para a VPS

A API Express substitui a API PHP. Tens **duas opções**: Docker ou PM2.

---

## Opção 1: Docker (recomendado)

A API e a base de dados (PostgreSQL) correm em containers. Boa para isolar e para usar Postgres.

### Pré-requisitos na VPS
- Docker e Docker Compose
- Porta 3001 (ou 30001) livre

### 1. Primeira vez

```bash
# Na tua máquina: envia o projeto
rsync -avz --exclude 'node_modules' --exclude '.git' \
  ./ root@10.9.0.1:/opt/opstop/

# Na VPS
ssh root@10.9.0.1
cd /opt/opstop

# Cria .env (ou copia do teu .env.example)
cp .env.example .env
# editar .env: POSTGRES_*, JWT_SECRET, CORS_ORIGIN, etc.

cp backend/.env.example backend/.env
# editar backend/.env com as mesmas variáveis

# Sobe os containers (Postgres + Backend)
docker compose up -d --build
```

### 2. Deploys seguintes

```bash
./scripts/deploy.sh
```

Ou manualmente:

```bash
rsync -avz --exclude 'node_modules' --exclude '.git' \
  ./ root@10.9.0.1:/opt/opstop/

ssh root@10.9.0.1 "cd /opt/opstop && docker compose build --no-cache backend && docker compose up -d backend"
```

### 3. Nginx a apontar para a API Express

O `api.opstop.org` hoje faz proxy para PHP (porta 8080 → fastcgi). Para Express, o proxy deve ir para a porta do container.

No `docker-compose.yml` a porta do backend é `30001:3001` (ou `BACKEND_PORT` no .env).

Cria/atualiza o vhost (ex: `/etc/nginx/sites-available/api.opstop.org`):

```nginx
server {
  listen 80;
  listen [::]:80;
  listen 443 ssl;
  listen [::]:443 ssl;
  server_name api.opstop.org;

  ssl_certificate     /etc/letsencrypt/live/opstop.org/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/opstop.org/privkey.pem;

  if ($scheme != "https") {
    rewrite ^ https://$host$request_uri permanent;
  }

  location /uploads/ {
    alias /opt/opstop/backend/storage/uploads/;
    expires 30d;
  }

  # Tudo o resto → API Express (porta do container no host)
  location / {
    proxy_pass http://127.0.0.1:30001;   # ou a porta em BACKEND_PORT
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_redirect off;

    add_header 'Access-Control-Allow-Origin' '*' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS, PATCH' always;
    add_header 'Access-Control-Allow-Headers' 'Content-Type, Authorization, X-Requested-With' always;
    add_header 'Access-Control-Allow-Credentials' 'true' always;
  }
}
```

Depois:

```bash
nginx -t && systemctl reload nginx
```

### Comandos úteis (Docker)

```bash
docker compose ps
docker compose logs -f backend
docker compose restart backend
docker compose down && docker compose up -d --build
```

---

## Opção 2: PM2 (sem Docker)

A API corre direto no Node com PM2. Usas a base de dados que já exists na VPS (MySQL ou Postgres).

### Pré-requisitos na VPS
- Node 18+ e npm
- PM2: `npm install -g pm2`
- MySQL **ou** PostgreSQL já instalado e com a BD `opstop`

### 1. Diretório na VPS

```bash
# Exemplo: /home/opstop-api-express
mkdir -p /home/opstop-api-express
mkdir -p /home/opstop-api-express/storage/uploads
mkdir -p /home/opstop-api-express/logs
```

### 2. Enviar o backend

```bash
# Na tua máquina
rsync -avz \
  --exclude 'node_modules' \
  --exclude '.env' \
  --exclude '.git' \
  backend/ root@10.9.0.1:/home/opstop-api-express/
```

### 3. Ficheiro .env na VPS

Cria `/home/opstop-api-express/.env`:

```env
NODE_ENV=production
PORT=3001

# Se usares PostgreSQL (como no backend atual)
DB_HOST=localhost
DB_PORT=5432
DB_USER=opstop
DB_PASSWORD=xxx
DB_NAME=opstop

# Se usares MySQL (precisas de trocar pg por mysql2 no backend)
# DB_HOST=localhost
# DB_PORT=3306
# DB_USER=opstop
# DB_PASSWORD=xxx
# DB_NAME=opstop

JWT_SECRET=teu-jwt-secret
CORS_ORIGIN=https://opstop.org
```

### 4. Instalar e arrancar com PM2

```bash
ssh root@10.9.0.1

cd /home/opstop-api-express
npm install --omit=dev

# Arrancar
pm2 start ecosystem.config.cjs

# Persistir após reboot
pm2 startup
pm2 save
```

### 5. Nginx para PM2

O backend está em `http://127.0.0.1:3001`. No Nginx:

```nginx
location / {
  proxy_pass http://127.0.0.1:3001;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
  # ... CORS se necessário
}
```

### Comandos PM2

```bash
pm2 status
pm2 logs opstop-api-express
pm2 restart opstop-api-express
pm2 stop opstop-api-express
```

---

## Resumo

| | Docker | PM2 |
|---|--------|-----|
| BD | Postgres no container | MySQL ou Postgres já na VPS |
| Isolamento | Sim | Não |
| Complexidade | Mais (Docker, compose) | Menos (Node + PM2) |
| Deploy | `./scripts/deploy.sh` ou `docker compose up -d --build` | rsync + `pm2 restart` |

- Se queres **Postgres** e menos “configuração” de BD na VPS → **Docker**.
- Se já tens **MySQL/Postgres** na VPS e preferes não usar Docker → **PM2**.

---

## Usar o script de deploy (Docker)

O `scripts/deploy.sh` atual:
1. Faz rsync do projeto para `/opt/opstop`
2. Entra na VPS e faz `docker compose build` e `docker compose restart backend`

Para funcionar com a API Express em Docker, basta:
- Ter `docker-compose.yml` e `backend/Dockerfile` corretos (já tens)
- Ter `.env` e `backend/.env` na VPS
- Ajustar o Nginx para fazer proxy para a porta do backend (ex. 30001) em vez do PHP.

---

## Migrar de PHP (MySQL) para Express

- **Com Docker (Postgres)**: precisas de exportar dados do MySQL, converter para Postgres e importar. Há ferramentas para isso (ex. `pgloader`).
- **Com PM2 e MySQL**: podes alterar o `backend` para usar `mysql2` em vez de `pg` e manter a mesma BD. O `backend` atual está feito para Postgres; seria preciso um `database.js` e queries compatíveis com MySQL.

Se quiseres, posso esboçar o `database.js` para MySQL e as alterações mínimas nas rotas.