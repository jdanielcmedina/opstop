# Status do Deploy

## ✅ Concluído

1. **Frontend** - Deploy completo para `/home/opstop/htdocs/opstop.org/`
2. **Backend PHP** - Ficheiros enviados para `/home/opstop/htdocs/opstop.org/api/`
3. **CORS** - Configurado no PHP (headers enviados corretamente)
4. **Configuração API** - Frontend detecta automaticamente produção/dev:
   - Produção: usa `/api` (mesma origem)
   - Desenvolvimento: usa `http://localhost:8000/api`
5. **.env criado** - Com CORS configurado para produção e dev

## ⚠️ Pendente

### 1. Configurar Password da Base de Dados

```bash
ssh root@10.9.0.1
nano /home/opstop/htdocs/opstop.org/api/.env
# Adicionar: DB_PASSWORD=sua_password_aqui
```

### 2. Nginx - Rotas da API

A rota `/api/*` ainda não está a processar corretamente. Testar diretamente:
- `https://opstop.org/api/public/index.php` - Deve funcionar
- `https://opstop.org/api/health` - Precisa de ajuste no Nginx

**Solução temporária**: Usar `/api/public/` diretamente no frontend enquanto o rewrite não está 100% funcional.

### 3. Testar CORS

Após corrigir as rotas, testar:
```bash
curl -H "Origin: https://opstop.org" https://opstop.org/api/health
```

## 📝 Configuração Atual

- **Frontend URL**: https://opstop.org
- **API URL (temporária)**: https://opstop.org/api/public/
- **API URL (ideal)**: https://opstop.org/api/

## 🔧 Próximos Passos

1. Configurar password da BD no `.env`
2. Ajustar Nginx para processar `/api/*` corretamente
3. Testar endpoints da API
4. Atualizar frontend se necessário (usar `/api/public/` temporariamente)
