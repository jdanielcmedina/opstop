# Configuração do Servidor VPS

## Estrutura de Pastas na VPS

```
/home/opstop/htdocs/opstop.org/
├── index.html              # Frontend (React build)
├── assets/                 # Frontend assets (JS, CSS, etc.)
├── api/                    # Backend PHP
│   ├── public/
│   │   ├── index.php      # Entry point da API
│   │   └── .htaccess      # Rewrite rules
│   ├── src/
│   ├── routes/
│   ├── storage/
│   ├── vendor/            # Composer dependencies
│   ├── .env               # Configuração (criar no VPS)
│   └── composer.json
└── ...
```

## Configuração do Apache/Nginx

### Opção 1: Apache com .htaccess (Recomendado)

Criar ficheiro `/home/opstop/htdocs/opstop.org/.htaccess` na raiz:

```apache
# Rewrite API requests to backend
RewriteEngine On

# Route /api/* to backend PHP
RewriteCond %{REQUEST_URI} ^/api/(.*)$
RewriteRule ^api/(.*)$ /api/public/index.php [L,QSA]

# Frontend routes (React Router)
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteCond %{REQUEST_URI} !^/api
RewriteRule ^(.*)$ /index.html [L]
```

### Opção 2: Apache Virtual Host

No virtual host do Apache:

```apache
<VirtualHost *:443>
    ServerName opstop.org
    DocumentRoot /home/opstop/htdocs/opstop.org
    
    # API routes
    Alias /api /home/opstop/htdocs/opstop.org/api/public
    
    <Directory /home/opstop/htdocs/opstop.org/api/public>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>
    
    # Frontend
    <Directory /home/opstop/htdocs/opstop.org>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>
```

### Opção 3: Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name opstop.org;
    root /home/opstop/htdocs/opstop.org;
    index index.html;

    # API routes
    location /api/ {
        try_files $uri $uri/ /api/public/index.php?$query_string;
        root /home/opstop/htdocs/opstop.org;
    }

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.1-fpm.sock;
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
    }

    # Frontend routes
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## Criar .env no VPS

```bash
ssh root@10.9.0.1
cd /home/opstop/htdocs/opstop.org/api
cp .env.example .env
nano .env
```

Configurar com:

```env
APP_DEBUG=false
APP_ENV=production

DB_HOST=localhost
DB_NAME=opstop
DB_USER=opstop
DB_PASSWORD=sua_password
DB_PORT=3306

JWT_SECRET=seu_jwt_secret_muito_seguro
JWT_EXPIRATION=86400

EMAIL_HOST=smtp.exemplo.com
EMAIL_PORT=587
EMAIL_USER=email@exemplo.com
EMAIL_PASSWORD=sua_password_email
EMAIL_FROM=noreply@opstop.org
EMAIL_FROM_NAME=OpStop

CORS_ORIGINS=https://opstop.org

UPLOAD_MAX_SIZE=5242880
UPLOAD_DIR=storage/uploads/
```

## Permissões

```bash
chmod -R 755 /home/opstop/htdocs/opstop.org
chmod -R 777 /home/opstop/htdocs/opstop.org/api/storage
```

## URLs

- **Frontend**: https://opstop.org
- **API**: https://opstop.org/api/public/ (ou configurar rewrite para /api/)

## Atualizar Frontend para usar API

No frontend, configurar `VITE_API_URL`:

```env
VITE_API_URL=https://opstop.org/api/public
```

Ou usar caminho relativo (se rewrite estiver configurado):

```env
VITE_API_URL=/api
```
