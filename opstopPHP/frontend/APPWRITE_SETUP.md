# Configuração Frontend Appwrite

## ✅ O que foi feito

1. **Instalado Appwrite SDK** (`npm install appwrite`)
2. **Criada configuração Appwrite** (`src/config/appwrite.js`)
3. **Criado hook de autenticação** (`src/hooks/useAppwriteAuth.js`)
4. **Criados serviços Appwrite:**
   - `src/services/appwritePosts.js` - Posts
   - `src/services/appwriteComments.js` - Comentários
   - `src/services/appwriteReactions.js` - Reações
5. **Atualizadas páginas:**
   - `src/pages/Login.jsx` - Usa Appwrite diretamente
   - `src/pages/AuthCallback.jsx` - OAuth callback do Appwrite
   - `src/pages/Home.jsx` - Usa `useAppwriteAuth`
   - `src/components/common/LoginModal.jsx` - Usa Appwrite diretamente

## 📝 Variáveis de Ambiente

Cria um ficheiro `.env` na pasta `frontend-appwrite`:

```env
VITE_APPWRITE_ENDPOINT=https://appwrite.wiot.network/v1
VITE_APPWRITE_PROJECT_ID=opstop
VITE_APPWRITE_STORAGE_BUCKET_ID=uploads
```

## 🔄 Migração Restante

### Páginas que precisam ser atualizadas:

1. **Settings.jsx** - Atualizar para usar `useAppwriteAuth`
2. **Messages.jsx** - Atualizar para usar `useAppwriteAuth` e criar serviço Appwrite
3. **Moderation.jsx** - Atualizar para usar `useAppwriteAuth` e criar serviço Appwrite
4. **Admin.jsx** - Atualizar para usar `useAppwriteAuth` e criar serviço Appwrite
5. **Profile.jsx** - Atualizar para usar `useAppwriteAuth` e criar serviço Appwrite
6. **ConfirmPassword.jsx** - Atualizar para usar Appwrite password reset
7. **ConfirmEmail.jsx** - Atualizar para usar Appwrite email verification
8. **ResetPassword.jsx** - Atualizar para usar Appwrite password reset

### Componentes que precisam ser atualizados:

1. **UserProfile.jsx** - Atualizar para usar `useAppwriteAuth`

### Serviços que precisam ser criados:

1. **appwriteMessages.js** - Mensagens
2. **appwriteModeration.js** - Moderação
3. **appwriteAdmin.js** - Admin
4. **appwriteUser.js** - Perfil de utilizador

### Componentes Feed que precisam ser atualizados:

1. **Feed.jsx** - Usar `appwritePosts.js` em vez de `posts.js`
2. **PostCard.jsx** - Usar `appwriteReactions.js` em vez de `reactions.js`
3. **CommentSection.jsx** - Usar `appwriteComments.js` em vez de `comments.js`
4. **CreatePostModal.jsx** - Usar `appwritePosts.js`
5. **EditPostModal.jsx** - Usar `appwritePosts.js`
6. **EditCommentModal.jsx** - Usar `appwriteComments.js`

## 🔧 Como usar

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
  
  // Register
  const handleRegister = async () => {
    const result = await register(email, password, username, name);
    if (result.success) {
      // Registration successful
    }
  };
  
  // Google OAuth
  const handleGoogleLogin = async () => {
    await loginWithGoogle(); // Redirects to Google
  };
}
```

### Posts

```javascript
import { getPosts, createPost, updatePost, deletePost } from '@/services/appwritePosts';

// Get posts
const { posts, total } = await getPosts({
  category: 'all',
  districts: ['Lisboa'],
  limit: 20,
  offset: 0,
  sortBy: 'recent'
});

// Create post
const result = await createPost({
  title: 'Título',
  description: 'Descrição',
  category: 'traffic',
  district: 'Lisboa',
  latitude: 38.7223,
  longitude: -9.1393,
  address: 'Lisboa, Portugal'
}, [file1, file2]);

// Update post
const result = await updatePost(postId, {
  title: 'Novo título',
  description: 'Nova descrição'
}, [newFile]);

// Delete post
const result = await deletePost(postId);
```

### Comentários

```javascript
import { getComments, createComment, updateComment, deleteComment } from '@/services/appwriteComments';

// Get comments
const { comments } = await getComments(postId);

// Create comment
const result = await createComment(postId, 'Conteúdo do comentário', null, file);

// Update comment
const result = await updateComment(commentId, 'Novo conteúdo', newFile);

// Delete comment
const result = await deleteComment(commentId);
```

### Reações

```javascript
import { getReactions, toggleReaction } from '@/services/appwriteReactions';

// Get reactions
const reactions = await getReactions('post', [postId1, postId2]);

// Toggle reaction
const result = await toggleReaction('post', postId, 'like');
```

## ⚠️ Notas Importantes

1. **Sessões**: O Appwrite gerencia sessões automaticamente. Não é necessário guardar tokens manualmente.

2. **IDs**: Todos os IDs são strings no Appwrite (não números).

3. **URLs de Ficheiros**: Use `getFileUrl(fileId)` para obter URLs de ficheiros do Appwrite Storage.

4. **Permissões**: As permissões são configuradas no Appwrite Console. Certifica-te de que:
   - Collections têm permissões corretas
   - Storage bucket tem permissões corretas
   - OAuth providers estão configurados

5. **OAuth Callback**: O callback URL deve ser `https://seu-dominio.com/auth/callback` no Appwrite Console.

## 🚀 Próximos Passos

1. Criar bucket "uploads" no Appwrite Storage
2. Configurar OAuth providers (Google) no Appwrite Console
3. Atualizar todas as páginas e componentes restantes
4. Testar todas as funcionalidades
5. Atualizar variáveis de ambiente para produção
