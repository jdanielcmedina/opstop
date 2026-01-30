# Status da Migração para Appwrite

## ✅ Concluído

### Configuração Base
- [x] `backend/src/config/appwrite.js` - Configuração do Appwrite
- [x] `backend/src/middleware/appwriteAuth.js` - Middleware de autenticação
- [x] `backend/src/utils/appwriteHelpers.js` - Helpers para Appwrite
- [x] `backend/src/services/AppwriteStorageService.js` - Storage migrado para Appwrite
- [x] `scripts/setup-appwrite-collections.js` - Script para criar coleções

### Controllers Migrados
- [x] `backend/src/controllers/AppwriteAuthController.js` - Autenticação completa

### Rotas Atualizadas
- [x] `backend/src/routes/auth.js` - Usa AppwriteAuthController

## 🚧 Em Progresso

### Controllers a Migrar
- [ ] PostsController
- [ ] CommentsController
- [ ] ReactionsController
- [ ] UsersController
- [ ] MessagesController
- [ ] ReportsController
- [ ] AdsController
- [ ] ModerationController
- [ ] AdminController

### Outros
- [ ] Atualizar `backend/src/server.js` para usar Appwrite
- [ ] Criar bucket de storage no Appwrite
- [ ] Executar script de criação de coleções
- [ ] Atualizar variáveis de ambiente
- [ ] Testar todos os endpoints

## 📋 Próximos Passos

1. **Executar script de coleções:**
   ```bash
   cd backend
   node ../scripts/setup-appwrite-collections.js
   ```

2. **Criar bucket de storage no Appwrite:**
   - Aceder ao Appwrite Console
   - Criar bucket "uploads" com permissões apropriadas

3. **Migrar controllers restantes:**
   - Começar pelos mais críticos (Posts, Comments)
   - Depois os outros

4. **Atualizar variáveis de ambiente:**
   - Adicionar `APPWRITE_ENDPOINT`
   - Adicionar `APPWRITE_PROJECT_ID`
   - Adicionar `APPWRITE_API_KEY`
   - Adicionar `APPWRITE_STORAGE_BUCKET_ID`

5. **Testar tudo:**
   - Testar autenticação
   - Testar criação de posts
   - Testar uploads
   - Testar todos os endpoints

## 🔄 Compatibilidade

A migração mantém compatibilidade com o frontend atual:
- JWT tokens ainda são usados (gerados após login no Appwrite)
- Estrutura de resposta da API mantida
- Frontend não precisa de mudanças imediatas

## 📝 Notas

- Todos os IDs são agora strings (Appwrite format)
- Queries SQL foram convertidas para Appwrite Query API
- Storage usa Appwrite Storage em vez de sistema de ficheiros
- Autenticação usa Appwrite Auth mas mantém JWT para compatibilidade
