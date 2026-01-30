# Migração da API para Appwrite

## Plano de Migração

### Fase 1: Configuração Base ✅
- [x] Criar configuração Appwrite (`backend/src/config/appwrite.js`)
- [x] Criar middleware de autenticação Appwrite (`backend/src/middleware/appwriteAuth.js`)
- [ ] Instalar dependências (`node-appwrite`)
- [ ] Configurar variáveis de ambiente

### Fase 2: Estrutura de Dados
- [ ] Criar/configurar coleções no Appwrite
- [ ] Configurar índices e permissões
- [ ] Mapear schema PostgreSQL → Appwrite Collections

### Fase 3: Autenticação
- [ ] Migrar AuthController para Appwrite Auth
- [ ] Atualizar rotas de autenticação
- [ ] Migrar OAuth Google para Appwrite OAuth
- [ ] Atualizar frontend para usar Appwrite SDK

### Fase 4: Controllers
- [ ] PostsController
- [ ] CommentsController
- [ ] ReactionsController
- [ ] UsersController
- [ ] ReportsController
- [ ] MessagesController
- [ ] AdsController
- [ ] ModerationController
- [ ] AdminController

### Fase 5: Storage
- [ ] Migrar uploads para Appwrite Storage
- [ ] Atualizar StorageService
- [ ] Migrar imagens existentes (se necessário)

### Fase 6: Migração de Dados
- [ ] Criar script de migração
- [ ] Migrar utilizadores
- [ ] Migrar posts
- [ ] Migrar comentários
- [ ] Migrar reações
- [ ] Migrar outros dados

### Fase 7: Testes
- [ ] Testar todos os endpoints
- [ ] Testar autenticação
- [ ] Testar uploads
- [ ] Verificar permissões

## Mapeamento de Tabelas → Coleções

| PostgreSQL Table | Appwrite Collection | Notas |
|-----------------|---------------------|-------|
| users | users | Usar Appwrite Users nativo |
| posts | posts | |
| comments | comments | |
| reactions | reactions | |
| reports | reports | |
| ads | ads | |
| subscriptions | subscriptions | |
| moderator_applications | moderatorApplications | |
| ad_impressions | adImpressions | |
| post_views | postViews | |
| site_analytics | siteAnalytics | |
| ad_requests | adRequests | |
| validations | validations | |
| messages | messages | |
| magic_links | magicLinks | |
| activity_logs | activityLogs | |
| deleted_conversations | deletedConversations | |
| moderators | moderators | |
| moderation_actions | moderationActions | |

## Diferenças Principais

### Autenticação
- **Antes**: JWT custom + bcrypt
- **Depois**: Appwrite Auth (sessions, OAuth, etc.)

### Base de Dados
- **Antes**: PostgreSQL com queries SQL
- **Depois**: Appwrite Databases (NoSQL-like com queries)

### Storage
- **Antes**: Sistema de ficheiros local
- **Depois**: Appwrite Storage

### IDs
- **Antes**: SERIAL (inteiros)
- **Depois**: Unique IDs (strings)

## Notas Importantes

1. **Users**: Appwrite tem sistema nativo de utilizadores. Precisamos migrar dados customizados para atributos.
2. **IDs**: Todos os IDs serão strings no Appwrite. Precisamos atualizar todas as referências.
3. **Queries**: Appwrite usa queries diferentes de SQL. Precisamos reescrever todas as queries.
4. **Permissões**: Appwrite tem sistema de permissões diferente. Precisamos configurar corretamente.
