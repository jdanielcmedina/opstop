# Resumo da Migração para Appwrite

## ✅ Migração Concluída

O projeto foi migrado com sucesso de Express.js + MongoDB para Appwrite.

## 📋 O que foi feito:

### 1. **Código Frontend Adaptado**
- ✅ Substituído `axios` por SDK do Appwrite
- ✅ Criado `src/config/appwrite.js` com configuração do Appwrite
- ✅ Reescrito `src/utils/api.js` para usar Appwrite SDK
- ✅ Adaptado `src/utils/auth.js` para usar Appwrite Authentication
- ✅ Atualizados todos os componentes para usar as novas APIs

### 2. **Database e Collections Criadas no Appwrite**
- ✅ Database: `opstop`
- ✅ 11 Collections criadas com todas as colunas e índices:
  - `users` - Usuários
  - `posts` - Publicações
  - `comments` - Comentários
  - `ads` - Anúncios
  - `reactions` - Reações
  - `reports` - Denúncias
  - `subscriptions` - Assinaturas
  - `moderatorApplications` - Candidaturas de moderadores
  - `adImpressions` - Impressões de anúncios
  - `postViews` - Visualizações de posts
  - `siteAnalytics` - Analytics do site

### 3. **Storage**
- ✅ Bucket `media` já existe no Appwrite

## 🔧 Configuração Necessária

### Variáveis de Ambiente

Crie um arquivo `.env` na pasta `frontend/` com:

```env
VITE_APPWRITE_ENDPOINT=https://appwrite.wiot.network/v1
VITE_APPWRITE_PROJECT_ID=default-opstop
VITE_APPWRITE_DATABASE_ID=opstop
VITE_APPWRITE_STORAGE_ID=media
```

### Instalação de Dependências

```bash
cd frontend
npm install
```

## 🚀 Como Usar

1. **Instalar dependências:**
   ```bash
   npm install
   ```

2. **Configurar variáveis de ambiente:**
   - Copie `.env.example` para `.env`
   - Ajuste os valores se necessário

3. **Iniciar o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```

## 📝 Notas Importantes

### Diferenças entre MongoDB e Appwrite

1. **IDs**: Appwrite usa UUIDs ao invés de ObjectIds do MongoDB
2. **Datas**: Armazenadas como strings ISO 8601 ou DateTime
3. **Queries**: Usa Query builder do Appwrite SDK
4. **Autenticação**: Gerenciada pelo Appwrite (não precisa de JWT manual)
5. **Storage**: Arquivos gerenciados pelo Appwrite Storage

### Permissões

As permissões foram configuradas com `row_security` ativado. Para controle mais fino de acesso (ex: apenas admins podem ver reports), você precisará configurar as permissões no console do Appwrite ou usar validação no código.

### Migração de Dados

Se você tem dados existentes no MongoDB, será necessário criar um script de migração para converter os dados para o formato do Appwrite. Isso está fora do escopo desta migração.

## 🔍 Verificação

Para verificar se tudo está funcionando:

1. Acesse o console do Appwrite: https://appwrite.wiot.network/console/project-default-opstop
2. Verifique se todas as collections estão criadas
3. Teste o registro e login de usuários no frontend
4. Teste criar um post

## 📚 Documentação

- Documentação completa do setup: `APPWRITE_SETUP.md`
- SDK do Appwrite: https://appwrite.io/docs

