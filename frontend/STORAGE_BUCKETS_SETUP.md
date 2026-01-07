# Configuração dos Storage Buckets no Appwrite

Para melhor organização e controle de permissões, o OpStop usa 3 buckets separados:

## 1. Bucket: `avatars`
**ID**: `avatars`  
**Uso**: Fotos de perfil dos utilizadores

**Permissões**:
- **Create**: `users` (usuários autenticados podem fazer upload)
- **Read**: `any` (público pode ver avatares)
- **Update**: `users` (usuários podem atualizar seus próprios avatares)
- **Delete**: `users` (usuários podem deletar seus próprios avatares)

**Configurações**:
- Tamanho máximo: 2MB
- Tipos permitidos: image/jpeg, image/png, image/webp

## 2. Bucket: `posts`
**ID**: `posts`  
**Uso**: Imagens e vídeos de posts e comentários

**Permissões**:
- **Create**: `users` (usuários autenticados podem fazer upload)
- **Read**: `any` (público pode ver mídia de posts)
- **Update**: `users` (usuários podem atualizar suas próprias mídias)
- **Delete**: `users` (usuários podem deletar suas próprias mídias)

**Configurações**:
- Tamanho máximo: 10MB
- Tipos permitidos: image/*, video/*

## 3. Bucket: `ads`
**ID**: `ads`  
**Uso**: Imagens de anúncios

**Permissões**:
- **Create**: `users` (usuários autenticados podem fazer upload)
- **Read**: `any` (público pode ver anúncios aprovados)
- **Update**: `users` (anunciantes podem atualizar seus anúncios)
- **Delete**: `users` (anunciantes podem deletar seus anúncios)

**Configurações**:
- Tamanho máximo: 2MB
- Tipos permitidos: image/jpeg, image/png, image/webp

## Como Criar os Buckets

1. Acesse o console do Appwrite
2. Vá em **Storage**
3. Crie cada bucket com os IDs acima
4. Configure as permissões conforme especificado
5. Configure os limites de tamanho e tipos de arquivo

## Variáveis de Ambiente (Opcional)

Se quiser usar IDs diferentes, adicione ao `.env`:

```env
VITE_APPWRITE_STORAGE_AVATARS=avatars
VITE_APPWRITE_STORAGE_POSTS=posts
VITE_APPWRITE_STORAGE_ADS=ads
```

Por padrão, o código usa os IDs acima.

