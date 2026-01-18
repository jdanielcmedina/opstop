# 🚀 Deploy OpStop na VPS

## Opção 1: Deploy Automático (do teu computador)

**Requisito**: `sshpass` instalado (`brew install sshpass` no macOS ou `apt-get install sshpass` no Linux)

```bash
./deploy-vps.sh
```

## Opção 2: Deploy Manual (executar na VPS)

### Passo 1: Conectar à VPS

```bash
ssh root@10.9.0.1
# Password: k,92+DCm
```

### Passo 2: Criar diretório e fazer upload dos ficheiros

Na VPS:
```bash
mkdir -p /opt/opstop
cd /opt/opstop
```

No teu computador (outro terminal):
```bash
# Instalar rsync se necessário
# macOS: brew install rsync
# Linux: apt-get install rsync

rsync -avz --exclude 'node_modules' --exclude '.git' --exclude 'dist' \
  ./ root@10.9.0.1:/opt/opstop/
```

### Passo 3: Executar setup na VPS

Na VPS:
```bash
cd /opt/opstop
bash setup-vps.sh
```

## Configuração CloudPanel

Após o deploy, configura o proxy reverso no CloudPanel:

### Para API (`/api/*`)
- **Location**: `/api/`
- **Proxy Pass**: `http://localhost:30001/api/`
- **Proxy Pass Reverse**: `http://localhost:30001/api/`

### Para Frontend (`/*`)
- **Location**: `/`
- **Proxy Pass**: `http://localhost:30002/`
- **Proxy Pass Reverse**: `http://localhost:30002/`

## URLs Finais

- Frontend: `https://opstop.org/`
- API: `https://opstop.org/api/posts`, `https://opstop.org/api/users`, etc.
- Health: `https://opstop.org/api/health`

## Comandos Úteis (na VPS)

```bash
cd /opt/opstop

# Ver logs
docker-compose logs -f

# Reiniciar
docker-compose restart

# Parar
docker-compose down

# Atualizar
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```
