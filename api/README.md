# OpStop PHP API

API REST leve em PHP para o OpStop.

## Estrutura

```
opstop.org/
├── api/                    # API PHP (prefixo /api)
│   ├── index.php          # Router principal
│   ├── routes/            # Ficheiros de rotas separados
│   │   ├── auth.php       # Autenticação (register, login, Google OAuth)
│   │   ├── posts.php      # Posts (CRUD + uploads)
│   │   ├── comments.php   # Comentários (CRUD + uploads)
│   │   ├── reactions.php  # Reações (likes/dislikes)
│   │   └── users.php      # Perfis de utilizador + upload avatar
│   ├── src/
│   │   └── config.php     # Configuração (DB, JWT, helpers, uploads)
│   ├── vendor/            # Dependências Composer
│   ├── composer.json
│   ├── .env               # Variáveis de ambiente (criar na VPS)
│   └── .htaccess          # Rewrite rules
├── media/                  # Ficheiros multimédia
│   ├── posts/             # Imagens/vídeos de posts
│   ├── avatars/           # Avatares de utilizadores
│   ├── ads/               # Imagens de publicidade
│   └── comments/          # Imagens/vídeos de comentários
└── [frontend files]       # Frontend React (dist/)
```

## Instalação na VPS

1. **Criar ficheiro .env:**
```bash
cd /home/opstop/htdocs/opstop.org/api
cp .env.example .env
nano .env
```

2. **Configurar .env:**
```env
DB_HOST=localhost
DB_NAME=opstop
DB_USER=opstop
DB_PASSWORD=sua_password
DB_PORT=3306

JWT_SECRET=gerar_um_secret_aleatorio_aqui
JWT_EXPIRATION=86400

GOOGLE_CLIENT_ID=seu_google_client_id
GOOGLE_CLIENT_SECRET=seu_google_client_secret

FRONTEND_URL=https://opstop.org
BACKEND_URL=https://opstop.org
API_PREFIX=/api
MEDIA_BASE_URL=/media

MAX_UPLOAD_SIZE=52428800
```

3. **Instalar dependências:**
```bash
cd /home/opstop/htdocs/opstop.org/api
composer install --no-dev --optimize-autoloader
```

4. **Definir permissões:**
```bash
chown -R opstop:opstop /home/opstop/htdocs/opstop.org/api
chown -R opstop:opstop /home/opstop/htdocs/opstop.org/media
chmod -R 755 /home/opstop/htdocs/opstop.org/media
```

## Rotas

### Auth (`/api/auth/*`)
- `POST /api/auth/register` - Registar utilizador
- `POST /api/auth/login` - Login
- `GET /api/auth/google` - Obter URL de autorização Google
- `GET /api/auth/google/callback` - Callback Google OAuth
- `POST /api/auth/google/link` - Associar conta Google (requer auth)

### Posts (`/api/posts/*`)
- `GET /api/posts` - Listar posts (query: category, districts, userId, limit, offset)
- `GET /api/posts/:id` - Obter post específico
- `POST /api/posts` - Criar post (requer auth, suporta upload de múltiplos ficheiros)
- `PUT /api/posts/:id` - Atualizar post (requer auth)
- `DELETE /api/posts/:id` - Eliminar post (requer auth)

### Comments (`/api/comments/*`)
- `GET /api/comments?postId=xxx` - Listar comentários de um post
- `POST /api/comments` - Criar comentário (requer auth, suporta upload de múltiplos ficheiros)
- `PUT /api/comments/:id` - Atualizar comentário (requer auth)
- `DELETE /api/comments/:id` - Eliminar comentário (requer auth)

### Reactions (`/api/reactions`)
- `POST /api/reactions` - Adicionar/remover/alterar reação (requer auth)

### Users (`/api/users/*`)
- `GET /api/users/:id` - Obter perfil de utilizador
- `PUT /api/users/profile` - Atualizar perfil (requer auth, suporta upload de avatar)

## Uploads

### Posts e Comentários
- Suporta múltiplos ficheiros (imagens e vídeos)
- Nome do ficheiro: `MD5_hash_timestamp.ext` (máx 36 caracteres)
- Guardados em: `media/posts/` ou `media/comments/`
- Tipos permitidos: JPEG, PNG, GIF, WebP, MP4, WebM, QuickTime

### Avatares
- Um único ficheiro por upload
- Guardado em: `media/avatars/`
- Tipos permitidos: JPEG, PNG, GIF, WebP

### Exemplo de upload (POST /api/posts):
```javascript
const formData = new FormData();
formData.append('title', 'Título');
formData.append('description', 'Descrição');
formData.append('category', 'stop');
formData.append('district', 'Porto');
files.forEach(file => {
    formData.append('images[]', file);
});

fetch('/api/posts', {
    method: 'POST',
    headers: {
        'Authorization': 'Bearer ' + token
    },
    body: formData
});
```

## Autenticação

Enviar token JWT no header:
```
Authorization: Bearer <token>
```

## Deploy

Usar o script de deploy:
```bash
./scripts/deploy-php-api.sh
```

Ou manualmente via rsync:
```bash
rsync -avz --exclude='vendor' --exclude='.env' \
    opstopPHP/opstop.org/api/ \
    root@10.9.0.1:/home/opstop/htdocs/opstop.org/api/
```

## Notas

- Todas as configurações secretas estão em `src/config.php`
- Rotas separadas em ficheiros individuais
- Sistema de uploads com nomes únicos (hash+timestamp)
- Suporte a múltiplos ficheiros por post/comentário
- Validação de tipos MIME
- Limite de tamanho configurável (padrão: 50MB)
