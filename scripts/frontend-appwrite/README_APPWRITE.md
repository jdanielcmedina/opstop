# Frontend Appwrite - Guia de Configuração

## ✅ Status Atual

O frontend está parcialmente migrado para usar o Appwrite SDK diretamente:

### ✅ Completado:
- ✅ Configuração Appwrite (`src/config/appwrite.js`)
- ✅ Hook de autenticação (`src/hooks/useAppwriteAuth.js`)
- ✅ Serviços Appwrite:
  - ✅ `appwritePosts.js` - Posts
  - ✅ `appwriteComments.js` - Comentários
  - ✅ `appwriteReactions.js` - Reações
- ✅ Páginas atualizadas:
  - ✅ `Login.jsx`
  - ✅ `AuthCallback.jsx`
  - ✅ `Home.jsx` (parcial - ainda usa serviços antigos)
  - ✅ `LoginModal.jsx`

### ⏳ Pendente:
- ⏳ Atualizar `Home.jsx` para usar `appwritePosts.js`
- ⏳ Atualizar componentes Feed para usar serviços Appwrite
- ⏳ Criar serviços para Messages, Moderation, Admin
- ⏳ Atualizar páginas restantes (Settings, Messages, etc.)

## 🚀 Configuração Inicial

### 1. Variáveis de Ambiente

Cria um ficheiro `.env` na pasta `frontend-appwrite`:

```env
VITE_APPWRITE_ENDPOINT=https://appwrite.wiot.network/v1
VITE_APPWRITE_PROJECT_ID=opstop
VITE_APPWRITE_STORAGE_BUCKET_ID=uploads
```

### 2. Instalar Dependências

```bash
cd frontend-appwrite
npm install
```

### 3. Configurar Appwrite Console

1. **Criar Storage Bucket:**
   - Nome: `uploads`
   - Permissões: `read("any")`, `create("users")`, `update("users")`, `delete("users")`

2. **Configurar OAuth (Google):**
   - Provider: Google
   - Client ID: (do Google Console)
   - Client Secret: (do Google Console)
   - Redirect URL: `https://seu-dominio.com/auth/callback`

3. **Verificar Permissões das Collections:**
   - Todas as collections devem ter permissões adequadas
   - Users podem ler/escrever seus próprios documentos
   - Admins podem ler/escrever todos os documentos

## 📝 Como Usar

### Autenticação

```javascript
import { useAppwriteAuth } from '@/hooks/useAppwriteAuth';

function MyComponent() {
  const { user, userProfile, loading, login, register, logout, loginWithGoogle } = useAppwriteAuth();
  
  // Login
  const handleLogin = async () => {
    const result = await login(email, password);
    if (result.success) {
      // Login successful
    }
  };
}
```

### Posts

```javascript
import { getPosts, createPost } from '@/services/appwritePosts';

// Get posts
const { posts, total } = await getPosts({
  category: 'all',
  districts: ['Lisboa'],
  limit: 20
});

// Create post
const result = await createPost({
  title: 'Título',
  description: 'Descrição',
  category: 'traffic',
  district: 'Lisboa'
}, [file1, file2]);
```

## 🔄 Próximos Passos

1. Atualizar `Home.jsx` para usar `appwritePosts.js`
2. Atualizar `Feed.jsx` e `PostCard.jsx`
3. Criar `appwriteMessages.js`
4. Criar `appwriteModeration.js`
5. Criar `appwriteAdmin.js`
6. Atualizar todas as páginas restantes

## ⚠️ Notas

- IDs são strings no Appwrite (não números)
- URLs de ficheiros: use `getFileUrl(fileId)`
- Sessões são geridas automaticamente pelo Appwrite
- Não é necessário guardar tokens manualmente
