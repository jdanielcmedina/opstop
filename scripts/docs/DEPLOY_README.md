# 🚀 Guia de Deploy - OpStop

## Estrutura na VPS

Após o deploy, a estrutura será:

```
/home/opstop/htdocs/opstop.org/
├── index.html              # Frontend React
├── assets/                 # Assets do frontend
├── api/                    # Backend PHP
│   ├── public/
│   │   └── index.php      # Entry point
│   ├── src/
│   ├── routes/
│   ├── storage/
│   └── vendor/
└── .htaccess              # Rewrite rules (criar)
```

## Pré-requisitos

1. **SSH configurado** no VPS:
   ```bash
   # Opção 1: Chave SSH
   ssh-copy-id root@10.9.0.1
   
   # Opção 2: Usar sshpass (senha)
   # Instalar: brew install hudochenkov/sshpass/sshpass (macOS)
   # ou: apt-get install sshpass (Linux)
   ```

2. **Composer instalado** no VPS:
   ```bash
   ssh root@10.9.0.1
   curl -sS https://getcomposer.org/installer | php
   mv composer.phar /usr/local/bin/composer
   ```

## Deploy Automático

### Deploy Completo (Frontend + Backend)

```bash
cd /Users/jdanielcmedina/Desktop/opstop.app
./deploy.sh
```

### Deploy apenas Frontend

```bash
cd radixFrontend
./deploy.sh
```

### Deploy apenas Backend PHP

```bash
cd backendPHP
./deploy.sh
```

## Configuração Manual no VPS

### 1. Criar .htaccess na raiz

```bash
ssh root@10.9.0.1
cat > /home/opstop/htdocs/opstop.org/.htaccess << 'EOF'
RewriteEngine On

# Route /api/* requests to backend PHP
RewriteCond %{REQUEST_URI} ^/api/(.*)$
RewriteRule ^api/(.*)$ /api/public/index.php [L,QSA]

# Frontend routes (React Router)
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteCond %{REQUEST_URI} !^/api
RewriteRule ^(.*)$ /index.html [L]
EOF
```

### 2. Criar .env do Backend

```bash
ssh root@10.9.0.1
cd /home/opstop/htdocs/opstop.org/api
cp .env.example .env
nano .env
```

Configurar:

```env
APP_DEBUG=false
APP_ENV=production

DB_HOST=localhost
DB_NAME=opstop
DB_USER=opstop
DB_PASSWORD=sua_password_aqui
DB_PORT=3306

JWT_SECRET=gerar_um_secret_seguro_aqui
JWT_EXPIRATION=86400

EMAIL_HOST=smtp.exemplo.com
EMAIL_PORT=587
EMAIL_USER=email@exemplo.com
EMAIL_PASSWORD=senha_email
EMAIL_FROM=noreply@opstop.org
EMAIL_FROM_NAME=OpStop

CORS_ORIGINS=https://opstop.org

UPLOAD_MAX_SIZE=5242880
UPLOAD_DIR=storage/uploads/
```

### 3. Definir Permissões

```bash
ssh root@10.9.0.1
chmod -R 755 /home/opstop/htdocs/opstop.org
chmod -R 777 /home/opstop/htdocs/opstop.org/api/storage
```

### 4. Atualizar Frontend - API URL

No `.env` do frontend ou configurar no build:

```bash
cd radixFrontend
echo "VITE_API_URL=https://opstop.org/api/public" > .env.production
npm run build
```

Ou editar `vite.config.js` para usar variável de ambiente.

## URLs Finais

- **Frontend**: https://opstop.org
- **API**: https://opstop.org/api/public/ (ou configurar rewrite para `/api`)

## Troubleshooting

### Erro de Permissão SSH

```bash
# Testar conexão SSH
ssh root@10.9.0.1

# Se pedir senha, usar sshpass:
sshpass -p 'sua_senha' ssh root@10.9.0.1
```

### Erro de Build

```bash
cd radixFrontend
rm -rf node_modules dist
npm install
npm run build
```

### API não responde

1. Verificar se `.env` existe em `/home/opstop/htdocs/opstop.org/api/.env`
2. Verificar permissões: `chmod -R 755 /home/opstop/htdocs/opstop.org/api`
3. Verificar logs do Apache/Nginx
4. Testar: `curl https://opstop.org/api/public/health`

### Frontend não carrega

1. Verificar se `index.html` existe em `/home/opstop/htdocs/opstop.org/`
2. Verificar `.htaccess` na raiz
3. Verificar permissões: `chmod 644 /home/opstop/htdocs/opstop.org/index.html`
