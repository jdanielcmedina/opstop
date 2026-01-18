# Opções de Deploy

Tens várias opções de deploy dependendo do que mudou:

## 🚀 Scripts Disponíveis

### 1. `deploy-quick.sh` - Deploy Rápido (sem rebuild)
**Quando usar**: Mudaste apenas código JavaScript/PHP, sem alterar dependências
- ✅ Mais rápido (apenas upload + restart)
- ✅ Não reconstrói imagens Docker
- ⚠️ Requer que o código seja compatível com a imagem existente

```bash
./deploy-quick.sh
```

### 2. `deploy-backend-only.sh` - Apenas Backend
**Quando usar**: Mudaste apenas código do backend Express
- ✅ Rebuild apenas do backend
- ✅ Frontend não é reconstruído
- ⚠️ Se mudaste dependências do backend, usa `deploy-full.sh`

```bash
./deploy-backend-only.sh
```

### 3. `deploy-frontend-only.sh` - Apenas Frontend
**Quando usar**: Mudaste apenas código do frontend React
- ✅ Rebuild do container (que inclui frontend + backend)
- ⚠️ Mais lento porque reconstrói tudo, mas frontend é rebuild

```bash
./deploy-frontend-only.sh
```

### 4. `deploy-full.sh` - Deploy Completo
**Quando usar**: 
- Primeira vez
- Mudaste dependências (package.json)
- Mudaste Dockerfile
- Mudaste docker-compose.yml
- Problemas e queres começar do zero

```bash
./deploy-full.sh
```

## 📝 Deploy Manual (na VPS)

Se preferires fazer manualmente na VPS:

### Apenas código (sem rebuild)
```bash
ssh root@10.9.0.1
cd /opt/opstop
docker-compose restart backend
```

### Rebuild apenas backend
```bash
ssh root@10.9.0.1
cd /opt/opstop
docker-compose build --no-cache backend
docker-compose up -d backend
```

### Rebuild completo
```bash
ssh root@10.9.0.1
cd /opt/opstop
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## 🔧 Modificar Código Dentro do Container (Temporário)

Se precisares de testar algo rapidamente dentro do container:

```bash
ssh root@10.9.0.1
docker-compose exec backend sh

# Dentro do container:
cd /app
# Editar ficheiros...
# Reiniciar (se necessário):
exit

# Fora do container, reiniciar:
docker-compose restart backend
```

⚠️ **Atenção**: Mudanças dentro do container são temporárias e perdem-se ao fazer rebuild!

## 📊 Comparação

| Tipo | Velocidade | Quando Usar |
|------|-----------|-------------|
| Quick | ⚡⚡⚡ Muito rápido | Apenas código JS/PHP |
| Backend Only | ⚡⚡ Rápido | Mudanças no backend |
| Frontend Only | ⚡ Médio | Mudanças no frontend |
| Full | 🐌 Lento | Dependências, Dockerfiles, primeira vez |

## 💡 Dicas

1. **Para desenvolvimento rápido**: Usa `deploy-quick.sh`
2. **Para produção**: Usa `deploy-full.sh` para garantir consistência
3. **Se algo não funciona**: Faz `deploy-full.sh` para garantir que está tudo atualizado
4. **Logs**: Sempre verifica logs após deploy: `docker-compose logs -f backend`
