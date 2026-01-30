# OpStop PHP API

API REST leve em PHP para o OpStop.

## Instalação

```bash
composer install
cp .env.example .env
# Editar .env com as configurações da base de dados
```

## Estrutura

```
backend/
├── public/
│   ├── index.php          # Entry point - todas as rotas aqui
│   └── .htaccess         # Rewrite rules
├── src/
│   └── config.php        # Configuração (DB, JWT, helpers)
├── storage/
│   └── uploads/          # Ficheiros uploadados
├── composer.json
├── .env.example
└── README.md
```

## Rotas

### Auth
- `POST /api/auth/register` - Registar utilizador
- `POST /api/auth/login` - Login

### Posts
- `GET /api/posts` - Listar posts (query: category, districts, userId, limit, offset)
- `GET /api/posts/:id` - Obter post específico
- `POST /api/posts` - Criar post (requer auth)
- `PUT /api/posts/:id` - Atualizar post (requer auth)
- `DELETE /api/posts/:id` - Eliminar post (requer auth)

### Comments
- `GET /api/comments?postId=xxx` - Listar comentários de um post
- `POST /api/comments` - Criar comentário (requer auth)

### Reactions
- `POST /api/reactions` - Adicionar/remover reação (requer auth)

### Users
- `GET /api/users/:id` - Obter perfil de utilizador

## Autenticação

Enviar token JWT no header:
```
Authorization: Bearer <token>
```

## Base de Dados

Usa Medoo para queries. Todas as queries estão inline nas rotas.

## Notas

- Tudo está dentro de `public/index.php` - sem controllers separados
- Configuração em `src/config.php`
- Usa camelCase para campos da base de dados
- JSON responses com UTF-8
