# OpStop API - Express.js

API backend para OpStop construída com Express.js

## Instalação

```bash
npm install
```

## Configuração

1. Copia o ficheiro `.env.example` para `.env`:
```bash
cp .env.example .env
```

2. Edita o `.env` com as tuas configurações:
- Base de dados MySQL
- JWT Secret
- Porta do servidor
- CORS origin

## Executar

### Desenvolvimento
```bash
npm run dev
```

### Produção
```bash
npm start
```

## Estrutura

```
backendExpress/
├── src/
│   ├── config/
│   │   └── database.js       # Configuração MySQL
│   ├── controllers/
│   │   └── PostsController.js # Controllers
│   ├── middleware/
│   │   └── auth.js           # Middleware de autenticação
│   ├── routes/
│   │   └── posts.js          # Rotas
│   ├── services/
│   │   └── StorageService.js # Serviço de upload
│   ├── utils/
│   │   └── jwt.js            # Utilitários JWT
│   └── server.js             # Entry point
├── storage/
│   └── uploads/              # Ficheiros uploadados
└── package.json
```

## Rotas

- `GET /health` - Health check
- `GET /posts` - Listar posts (opcional auth)
- `POST /posts` - Criar post (requer auth)

## Notas

- Base de dados: MySQL
- Autenticação: JWT Bearer Token
- Uploads: Multer (memory storage)