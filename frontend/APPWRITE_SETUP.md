# Setup do Appwrite para OpStop

Este guia explica como configurar o Appwrite para substituir o backend Express + MongoDB.

## 1. Criar Conta e Projeto no Appwrite

1. Acesse [Appwrite Cloud](https://cloud.appwrite.io) ou instale o Appwrite localmente
2. Crie uma conta (se necessário)
3. Crie um novo projeto chamado "OpStop"
4. Anote o **Project ID** e **API Endpoint**

## 2. Configurar Variáveis de Ambiente

Crie um arquivo `.env` na pasta `frontend/` com as seguintes variáveis:

```env
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=seu-project-id-aqui
VITE_APPWRITE_DATABASE_ID=opstop
VITE_APPWRITE_STORAGE_ID=media
```

## 3. Criar Database

1. No console do Appwrite, vá em **Databases**
2. Crie um novo database com ID: `opstop`
3. Anote o Database ID (será `opstop`)

## 4. Criar Storage Bucket

1. No console do Appwrite, vá em **Storage**
2. Crie um novo bucket com ID: `media`
3. Configure as permissões:
   - **Create**: `users` (qualquer usuário autenticado)
   - **Read**: `any` (público)
   - **Update**: `users` (qualquer usuário autenticado)
   - **Delete**: `users` (qualquer usuário autenticado)

## 5. Criar Collections (Tabelas)

Execute os seguintes passos para cada collection:

### Collection: `users`

**ID da Collection**: `users`

**Permissões**:
- **Create**: `users` (qualquer usuário autenticado)
- **Read**: `any` (público)
- **Update**: `users` (usuários podem atualizar seus próprios documentos)
- **Delete**: `users` (usuários podem deletar seus próprios documentos)

**Atributos (Columns)**:

1. `username` - String (255 chars, required, unique)
2. `email` - String (255 chars, required, unique)
3. `avatarUrl` - String (500 chars, optional)
4. `role` - Enum: `user`, `moderator`, `admin`, `advertiser` (default: `user`)
5. `districtModerator` - String (100 chars, optional)
6. `vehicleType` - String (50 chars, optional)
7. `isAuthorityAgent` - Boolean (default: false)
8. `authorityType` - Enum: `PSP`, `GNR`, `Outro` (optional)
9. `subscriptionPlan` - Enum: `free`, `premium` (default: `free`)
10. `subscriptionExpiresAt` - DateTime (optional)
11. `preferredDistricts` - String[] (array, max 3 items, optional)
12. `points` - Integer (default: 0)
13. `level` - String (50 chars, default: "Novato")
14. `notifications` - String[] (array, optional)
15. `lastLogin` - DateTime (optional)

**Índices**:
- `email` (unique)
- `username` (unique)
- `role`
- `points`

### Collection: `posts`

**ID da Collection**: `posts`

**Permissões**:
- **Create**: `users`
- **Read**: `any`
- **Update**: `users` (usuários podem atualizar seus próprios posts)
- **Delete**: `users` (usuários podem deletar seus próprios posts)

**Atributos**:

1. `userId` - String (36 chars, required) - ID do usuário
2. `category` - Enum: `stop`, `accident`, `roubados`, `condicionamentos`, `other` (required)
3. `description` - String (2000 chars, required)
4. `latitude` - Double (required)
5. `longitude` - Double (required)
6. `address` - String (500 chars, optional)
7. `district` - String (100 chars, optional)
8. `mediaUrls` - String[] (array, optional)
9. `isActive` - Boolean (default: true)
10. `isEdited` - Boolean (default: false)
11. `editedBy` - String (36 chars, optional) - ID do usuário que editou
12. `editedAt` - DateTime (optional)
13. `removedBy` - String (36 chars, optional) - ID do moderador/admin
14. `removalReason` - String (500 chars, optional)
15. `removedAt` - DateTime (optional)
16. `viewCount` - Integer (default: 0)

**Índices**:
- `userId`
- `category`
- `isActive`
- `district`
- `createdAt` (descending)
- Composto: `category` + `isActive` + `createdAt`

### Collection: `comments`

**ID da Collection**: `comments`

**Permissões**:
- **Create**: `users`
- **Read**: `any`
- **Update**: `users`
- **Delete**: `users`

**Atributos**:

1. `postId` - String (36 chars, required)
2. `userId` - String (36 chars, required)
3. `parentCommentId` - String (36 chars, optional) - Para comentários aninhados
4. `content` - String (1000 chars, required)
5. `mediaUrls` - String[] (array, optional)
6. `isActive` - Boolean (default: true)
7. `isEdited` - Boolean (default: false)
8. `editedBy` - String (36 chars, optional)
9. `editedAt` - DateTime (optional)
10. `removedBy` - String (36 chars, optional)
11. `removalReason` - String (500 chars, optional)
12. `removedAt` - DateTime (optional)

**Índices**:
- `postId`
- `userId`
- `parentCommentId`
- `isActive`
- Composto: `postId` + `createdAt`

### Collection: `ads`

**ID da Collection**: `ads`

**Permissões**:
- **Create**: `users`
- **Read**: `any`
- **Update**: `users` (criador) + `role:admin` (admins)
- **Delete**: `users` (criador) + `role:admin`

**Atributos**:

1. `userId` - String (36 chars, required) - ID do anunciante
2. `title` - String (200 chars, required)
3. `description` - String (1000 chars, optional)
4. `imageUrl` - String (500 chars, optional)
5. `linkUrl` - String (500 chars, required)
6. `advertiserName` - String (200 chars, required)
7. `advertiserEmail` - String (255 chars, required)
8. `targetType` - Enum: `national`, `district` (default: `national`)
9. `targetDistrict` - String (100 chars, optional)
10. `status` - Enum: `pending`, `approved`, `rejected` (default: `pending`)
11. `approvedBy` - String (36 chars, optional)
12. `approvedAt` - DateTime (optional)
13. `rejectionReason` - String (500 chars, optional)
14. `isActive` - Boolean (default: false)
15. `isPaid` - Boolean (default: false)
16. `monthlyPrice` - Double (optional)
17. `duration` - Integer (optional) - Duração em meses
18. `totalImpressions` - Integer (default: 0)
19. `totalClicks` - Integer (default: 0)
20. `spentBudget` - Double (default: 0)
21. `startDate` - DateTime (optional)
22. `endDate` - DateTime (optional)

**Índices**:
- `userId`
- `status`
- `isActive`
- `targetType`
- `targetDistrict`
- Composto: `status` + `createdAt`

### Collection: `reactions`

**ID da Collection**: `reactions`

**Permissões**:
- **Create**: `users`
- **Read**: `any`
- **Update**: `users`
- **Delete**: `users`

**Atributos**:

1. `userId` - String (36 chars, required)
2. `targetType` - Enum: `post`, `comment` (required)
3. `targetId` - String (36 chars, required) - ID do post ou comentário
4. `reactionType` - Enum: `like`, `love`, `haha`, `wow`, `sad`, `angry` (required)

**Índices**:
- `userId`
- `targetType`
- `targetId`
- `reactionType`
- Composto: `targetType` + `targetId`
- Composto único: `userId` + `targetType` + `targetId` (para garantir uma reação por usuário)

### Collection: `reports`

**ID da Collection**: `reports`

**Permissões**:
- **Create**: `users`
- **Read**: `role:admin`, `role:moderator`
- **Update**: `role:admin`, `role:moderator`
- **Delete**: `role:admin`

**Atributos**:

1. `reportedBy` - String (36 chars, required) - ID do usuário que reportou
2. `reportType` - Enum: `post`, `comment`, `user` (required)
3. `reportedItemId` - String (36 chars, required) - ID do item reportado
4. `reason` - Enum: `spam`, `offensive`, `inappropriate`, `fake`, `other` (required)
5. `description` - String (1000 chars, optional)
6. `status` - Enum: `pending`, `reviewed`, `resolved`, `dismissed` (default: `pending`)
7. `reviewedBy` - String (36 chars, optional)
8. `reviewedAt` - DateTime (optional)

**Índices**:
- `reportedBy`
- `reportType`
- `reportedItemId`
- `status`
- Composto: `status` + `createdAt`

### Collection: `subscriptions`

**ID da Collection**: `subscriptions`

**Permissões**:
- **Create**: `users`
- **Read**: `users` (própria subscription) + `role:admin`
- **Update**: `users` (própria subscription) + `role:admin`
- **Delete**: `role:admin`

**Atributos**:

1. `userId` - String (36 chars, required, unique)
2. `planType` - Enum: `free`, `premium` (default: `free`)
3. `status` - Enum: `active`, `cancelled`, `expired`, `pending` (default: `pending`)
4. `paymentMethod` - String (50 chars, optional)
5. `paymentId` - String (100 chars, optional)
6. `amountPaid` - Double (optional)
7. `currency` - String (10 chars, default: "EUR")
8. `startedAt` - DateTime (optional)
9. `expiresAt` - DateTime (optional)
10. `cancelledAt` - DateTime (optional)
11. `autoRenew` - Boolean (default: false)

**Índices**:
- `userId` (unique)
- `status`
- `expiresAt`
- Composto: `userId` + `status`

### Collection: `moderatorApplications`

**ID da Collection**: `moderatorApplications`

**Permissões**:
- **Create**: `users`
- **Read**: `users` (própria aplicação) + `role:admin`
- **Update**: `role:admin`
- **Delete**: `role:admin`

**Atributos**:

1. `userId` - String (36 chars, required)
2. `motivation` - String (1000 chars, required)
3. `experience` - String (1000 chars, optional)
4. `status` - Enum: `pending`, `approved`, `rejected` (default: `pending`)
5. `rejectionReason` - String (500 chars, optional)
6. `reviewedBy` - String (36 chars, optional)
7. `reviewedAt` - DateTime (optional)

**Índices**:
- `userId`
- `status`
- Composto: `status` + `createdAt`

### Collection: `adImpressions`

**ID da Collection**: `adImpressions`

**Permissões**:
- **Create**: `users`
- **Read**: `role:admin`, `users` (próprios anúncios)
- **Update**: `role:admin`
- **Delete**: `role:admin`

**Atributos**:

1. `adId` - String (36 chars, required)
2. `userId` - String (36 chars, optional) - Usuário que viu o anúncio
3. `ipAddress` - String (50 chars, optional)
4. `userAgent` - String (500 chars, optional)
5. `timestamp` - DateTime (optional)

**Índices**:
- `adId`
- `timestamp`

### Collection: `postViews`

**ID da Collection**: `postViews`

**Permissões**:
- **Create**: `users`
- **Read**: `role:admin`
- **Update**: `role:admin`
- **Delete**: `role:admin`

**Atributos**:

1. `postId` - String (36 chars, required)
2. `userId` - String (36 chars, optional)
3. `ipAddress` - String (50 chars, optional)
4. `timestamp` - DateTime (optional)

**Índices**:
- `postId`
- `timestamp`

### Collection: `siteAnalytics`

**ID da Collection**: `siteAnalytics`

**Permissões**:
- **Create**: `users`
- **Read**: `role:admin`
- **Update**: `role:admin`
- **Delete**: `role:admin`

**Atributos**:

1. `eventType` - String (50 chars, required) - Tipo de evento
2. `userId` - String (36 chars, optional)
3. `ipAddress` - String (50 chars, optional)
4. `userAgent` - String (500 chars, optional)
5. `page` - String (200 chars, optional)
6. `data` - String (1000 chars, optional) - JSON string com dados adicionais
7. `timestamp` - DateTime (optional)

**Índices**:
- `eventType`
- `timestamp`

## 6. Configurar Autenticação

1. No console do Appwrite, vá em **Auth**
2. Ative **Email/Password** authentication
3. Configure as URLs de redirecionamento se necessário

## 7. Configurar Permissões Avançadas

Para algumas collections, você precisará configurar permissões mais específicas usando o Appwrite SDK ou console. Por exemplo:

- Usuários só podem atualizar seus próprios documentos
- Admins podem atualizar qualquer documento
- Posts e comentários podem ser editados apenas pelo criador

Isso pode ser feito através de **Rules** no Appwrite ou através de validação no código.

## 8. Testar a Configuração

1. Instale as dependências: `npm install`
2. Configure o arquivo `.env`
3. Inicie o servidor de desenvolvimento: `npm run dev`
4. Teste o registro e login de usuários

## Notas Importantes

- O Appwrite usa IDs únicos (UUIDs) ao invés de ObjectIds do MongoDB
- As datas devem ser armazenadas como strings ISO 8601 ou DateTime
- Arrays são suportados nativamente no Appwrite
- Algumas queries complexas podem precisar ser ajustadas para usar os recursos do Appwrite Query

## Migração de Dados

Se você tem dados existentes no MongoDB, será necessário criar um script de migração para converter os dados para o formato do Appwrite. Isso está fora do escopo deste guia, mas pode ser feito usando o Appwrite SDK.

