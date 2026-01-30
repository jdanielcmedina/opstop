# Guia de Migração para Appwrite

## ✅ O que já está migrado

### Configuração Base
- ✅ `backend/src/config/appwrite.js` - Cliente Appwrite configurado
- ✅ `backend/src/middleware/appwriteAuth.js` - Middleware de autenticação
- ✅ `backend/src/utils/appwriteHelpers.js` - Helpers úteis
- ✅ `backend/src/services/AppwriteStorageService.js` - Storage migrado
- ✅ `scripts/setup-appwrite-collections.js` - Script para criar coleções

### Controllers Migrados
- ✅ `backend/src/controllers/AppwriteAuthController.js` - Autenticação completa

### Rotas Atualizadas
- ✅ `backend/src/routes/auth.js` - Usa AppwriteAuthController

## 📋 Próximos Passos

### 1. Executar Script de Coleções

```bash
cd backend
node ../scripts/setup-appwrite-collections.js
```

**Nota:** Certifica-te que:
- As variáveis de ambiente estão configuradas (APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY)
- A base de dados "opstop" já existe no Appwrite

### 2. Criar Bucket de Storage

No Appwrite Console:
1. Vai a Storage
2. Cria um bucket chamado "uploads"
3. Configura permissões:
   - Read: `any`
   - Create: `users`
   - Update: `users`
   - Delete: `users`

### 3. Atualizar Variáveis de Ambiente

Adiciona ao `backend/.env`:

```env
# Appwrite Configuration
APPWRITE_ENDPOINT=https://appwrite.wiot.network/v1
APPWRITE_PROJECT_ID=opstop
APPWRITE_API_KEY=your-api-key-here
APPWRITE_STORAGE_BUCKET_ID=uploads
```

### 4. Migrar Controllers Restantes

Para cada controller, seguir este padrão:

#### Exemplo: PostsController

1. **Substituir imports:**
```javascript
// Antes
import pool from '../config/database.js';
import { StorageService } from '../services/StorageService.js';

// Depois
import { databases, COLLECTIONS, DATABASE_ID } from '../config/appwrite.js';
import { AppwriteStorageService } from '../services/AppwriteStorageService.js';
import { Query, ID } from 'node-appwrite';
import { formatPostWithAuthor, getUserDocument } from '../utils/appwriteHelpers.js';
```

2. **Converter queries SQL para Appwrite:**
```javascript
// Antes (SQL)
const [posts] = await pool.query(`
  SELECT * FROM posts WHERE isactive = ? AND category = ?
`, [true, category]);

// Depois (Appwrite)
const posts = await databases.listDocuments(
  DATABASE_ID,
  COLLECTIONS.POSTS,
  [
    Query.equal('isActive', true),
    Query.equal('category', category),
    Query.limit(parseInt(limit)),
    Query.offset(parseInt(offset)),
    Query.orderDesc('$createdAt')
  ]
);
```

3. **Converter INSERT para createDocument:**
```javascript
// Antes
const [result] = await pool.query(`
  INSERT INTO posts (userid, title, ...) VALUES (?, ?, ...)
`, [userId, title, ...]);
const postId = result.insertId;

// Depois
const post = await databases.createDocument(
  DATABASE_ID,
  COLLECTIONS.POSTS,
  ID.unique(),
  {
    userId,
    title,
    ...
  }
);
const postId = post.$id;
```

4. **Converter UPDATE para updateDocument:**
```javascript
// Antes
await pool.query(`UPDATE posts SET title = ? WHERE id = ?`, [title, postId]);

// Depois
await databases.updateDocument(
  DATABASE_ID,
  COLLECTIONS.POSTS,
  postId,
  { title }
);
```

5. **Converter DELETE para deleteDocument (ou soft delete):**
```javascript
// Antes
await pool.query(`DELETE FROM posts WHERE id = ?`, [postId]);

// Depois (soft delete)
await databases.updateDocument(
  DATABASE_ID,
  COLLECTIONS.POSTS,
  postId,
  { isActive: false }
);

// Ou hard delete
await databases.deleteDocument(DATABASE_ID, COLLECTIONS.POSTS, postId);
```

6. **Atualizar StorageService:**
```javascript
// Antes
const result = StorageService.uploadFile(file);
if (result.success) {
  imageUrls.push(result.url);
}

// Depois
const result = await AppwriteStorageService.uploadFile(file);
if (result.success) {
  imageUrls.push(result.url);
}
```

### 5. Atualizar Rotas

Para cada rota, atualizar o middleware:

```javascript
// Antes
import { authenticate } from '../middleware/auth.js';

// Depois
import { authenticate } from '../middleware/appwriteAuth.js';
```

### 6. Atualizar server.js

Atualizar o health check:

```javascript
// Antes
const pool = (await import('./config/database.js')).default;
await pool.query('SELECT 1', []);

// Depois
const { databases, DATABASE_ID } = await import('./config/appwrite.js');
await databases.get(DATABASE_ID);
```

## 🔄 Diferenças Importantes

### IDs
- **Antes:** Números inteiros (SERIAL)
- **Depois:** Strings (Appwrite unique IDs)

### Queries
- **Antes:** SQL com JOINs
- **Depois:** Appwrite Query API (sem JOINs - fazer queries separadas)

### Relações
- **Antes:** Foreign keys e JOINs
- **Depois:** Guardar IDs como strings e fazer queries separadas

### Storage
- **Antes:** Sistema de ficheiros local
- **Depois:** Appwrite Storage (URLs diferentes)

## 📝 Checklist de Migração por Controller

Para cada controller:

- [ ] Substituir imports (database → appwrite)
- [ ] Converter todas as queries SQL
- [ ] Atualizar StorageService calls
- [ ] Atualizar formatação de respostas (IDs são strings)
- [ ] Testar todos os endpoints
- [ ] Atualizar rotas para usar novo middleware

## 🧪 Testar

Após migrar cada controller:

1. Testar criação (POST)
2. Testar listagem (GET)
3. Testar atualização (PUT)
4. Testar eliminação (DELETE)
5. Testar com autenticação
6. Testar sem autenticação (se aplicável)
7. Testar uploads de ficheiros

## ⚠️ Notas Importantes

1. **Compatibilidade:** A migração mantém compatibilidade com o frontend (JWT tokens, estrutura de resposta)

2. **IDs:** Todos os IDs são agora strings. Atualizar qualquer código que compare IDs como números.

3. **Queries Complexas:** Queries com múltiplos JOINs precisam ser divididas em múltiplas queries Appwrite.

4. **Performance:** Appwrite pode ter limites de rate. Considerar caching se necessário.

5. **Migração de Dados:** Se houver dados existentes no PostgreSQL, criar script de migração separado.

## 🚀 Ordem Recomendada de Migração

1. ✅ AuthController (já feito)
2. PostsController (crítico)
3. CommentsController (depende de Posts)
4. ReactionsController (depende de Posts/Comments)
5. UsersController
6. MessagesController
7. ReportsController
8. AdsController
9. ModerationController
10. AdminController

## 📞 Suporte

Se encontrares problemas:
1. Verificar logs do Appwrite
2. Verificar variáveis de ambiente
3. Verificar permissões das coleções
4. Verificar formato dos dados (IDs como strings)
