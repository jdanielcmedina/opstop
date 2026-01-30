# Configuração do Google OAuth no Appwrite

## Erro: `invalid_client: Unauthorized`

Este erro indica que a configuração do Google OAuth está incorreta. Siga estes passos:

## 1. Google Cloud Console

### Criar/Verificar OAuth 2.0 Credentials

1. Acede a [Google Cloud Console](https://console.cloud.google.com/)
2. Seleciona o projeto correto (ou cria um novo)
3. Vai a **APIs & Services** > **Credentials**
4. Clica em **Create Credentials** > **OAuth client ID**
5. Se já tens credenciais, verifica-as

### Configurar OAuth Client

1. **Application type**: Web application
2. **Name**: OpStop App (ou o nome que preferires)
3. **Authorized redirect URIs**: Adiciona estas URLs:
   ```
   https://appwrite.wiot.network/v1/account/sessions/oauth2/callback/google/opstop
   ```
   **IMPORTANTE**: Substitui `opstop` pelo teu Project ID do Appwrite se for diferente.

4. Clica em **Create**
5. Copia o **Client ID** e **Client Secret**

## 2. Appwrite Console

### Configurar Google Provider

1. Acede ao [Appwrite Console](https://appwrite.wiot.network)
2. Seleciona o projeto **opstop**
3. Vai a **Auth** > **Providers**
4. Clica em **Google** (ou ativa se não estiver ativo)
5. Preenche:
   - **App ID**: Cola o **Client ID** do Google Cloud Console
   - **App Secret**: Cola o **Client Secret** do Google Cloud Console
6. **Enabled**: Ativa (toggle ON)
7. Clica em **Update**

### Verificar Redirect URLs

No Appwrite, o redirect URL é automaticamente:
```
https://appwrite.wiot.network/v1/account/sessions/oauth2/callback/google/{PROJECT_ID}
```

Certifica-te de que este URL está nas **Authorized redirect URIs** do Google Cloud Console.

## 3. Verificações Finais

### No Google Cloud Console:
- ✅ OAuth 2.0 Client ID está ativo
- ✅ O redirect URI do Appwrite está nas "Authorized redirect URIs"
- ✅ Client ID e Client Secret estão corretos

### No Appwrite Console:
- ✅ Google provider está ativado
- ✅ App ID (Client ID) está correto
- ✅ App Secret (Client Secret) está correto
- ✅ Project ID é `opstop` (ou verifica qual é o teu)

## 4. Testar

1. Vai a Settings > Conta Google
2. Clica em "Associar conta Google"
3. Deves ser redirecionado para o Google
4. Após autorizar, deves voltar para Settings com a conta associada

## Troubleshooting

### Se o erro persistir:

1. **Verifica o Project ID do Appwrite**:
   - Vai a Settings no Appwrite Console
   - Copia o Project ID
   - Certifica-te de que o redirect URI no Google Cloud Console usa este Project ID

2. **Gera novas credenciais**:
   - No Google Cloud Console, cria um novo OAuth 2.0 Client ID
   - Atualiza no Appwrite Console

3. **Verifica se o OAuth consent screen está configurado**:
   - No Google Cloud Console, vai a **APIs & Services** > **OAuth consent screen**
   - Certifica-te de que está configurado (pelo menos em modo de teste)

4. **Verifica os logs do Appwrite**:
   - No Appwrite Console, vai a **Logs**
   - Procura por erros relacionados com OAuth

## 5. Custom Domain (Opcional mas Recomendado)

### Porquê usar Custom Domain?

- ✅ Resolve o aviso do cookie `SameSite=None` sem `secure`
- ✅ Melhora a segurança (cookies seguros)
- ✅ Usa o teu próprio domínio em vez de `appwrite.wiot.network`
- ✅ Melhor para produção

### Como Configurar

1. **No Appwrite Console**:
   - Vai a **Settings** > **Custom Domain**
   - Adiciona o teu domínio (ex: `api.opstop.org`)
   - **IMPORTANTE**: Se o Appwrite mostrar "localhost" como valor, isso está ERRADO
   - Para Appwrite self-hosted, precisas de configurar um proxy reverso

2. **Configurar DNS e Proxy Reverso**:
   
   **Opção A: Proxy Reverso (Recomendado para self-hosted)**
   
   Como o Appwrite está self-hosted em `appwrite.wiot.network`, não podes usar CNAME direto. Precisas de:
   
   a) **Configurar DNS**:
   - Adiciona um registo A apontando `api.opstop.org` para o IP do teu servidor (10.9.0.1)
   - Ou usa CNAME se tiveres um domínio que já aponte para o servidor
   
   b) **Configurar Nginx/Proxy Reverso no servidor**:
   
   **IMPORTANTE**: Se já tens `api.opstop.org` configurado para outra coisa (ex: API PHP), precisas de:
   - Usar um subdomínio diferente (ex: `appwrite.opstop.org`), OU
   - Modificar a configuração existente para fazer proxy para Appwrite
   
   **Opção 1: Criar novo subdomínio `appwrite.opstop.org`** (Recomendado)
   
   1. Cria o ficheiro de configuração:
   ```bash
   sudo nano /etc/nginx/sites-available/appwrite-api.opstop.org
   ```
   
   2. Copia a configuração do ficheiro `scripts/nginx-appwrite-proxy.conf` que criei
   
   3. Ativa a configuração:
   ```bash
   sudo ln -s /etc/nginx/sites-available/appwrite-api.opstop.org /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```
   
   4. Configura SSL (se ainda não tiveres):
   ```bash
   sudo certbot --nginx -d appwrite.opstop.org
   ```
   
   5. No Appwrite Console, usa `appwrite.opstop.org` em vez de `api.opstop.org`
   
   **Opção 2: Modificar `api.opstop.org` existente**
   
   Se quiseres usar `api.opstop.org` para Appwrite, precisas de modificar a configuração Nginx existente para fazer proxy para Appwrite em vez de PHP.
   
   **NOTA**: Isto vai quebrar a API PHP atual se estiveres a usar `api.opstop.org` para isso.
   
   **Opção B: Ignorar Custom Domain (Mais Simples)**
   
   Se não quiseres configurar proxy reverso agora:
   - Continua a usar `appwrite.wiot.network` diretamente
   - O aviso do cookie aparecerá, mas não afeta funcionalidade
   - Podes configurar custom domain mais tarde

3. **Atualizar Redirect URI no Google Cloud Console**:
   - Se usares custom domain, o redirect URI muda para:
   ```
   https://api.opstop.app/v1/account/sessions/oauth2/callback/google/opstop
   ```
   - Adiciona este URI nas "Authorized redirect URIs"

4. **Atualizar Frontend**:
   - Atualiza `VITE_APPWRITE_ENDPOINT` no `.env`:
   ```env
   VITE_APPWRITE_ENDPOINT=https://api.opstop.app/v1
   ```

### Sem Custom Domain (Atual)

Se não configurares custom domain, o redirect URI continua a ser:
```
https://appwrite.wiot.network/v1/account/sessions/oauth2/callback/google/opstop
```

O aviso do cookie aparecerá, mas não afeta a funcionalidade (o Appwrite usa localStorage como fallback).

## Nota Importante

O redirect URI no Google Cloud Console **DEVE** ser exatamente:
- **Com custom domain**: `https://api.opstop.app/v1/account/sessions/oauth2/callback/google/opstop`
- **Sem custom domain**: `https://appwrite.wiot.network/v1/account/sessions/oauth2/callback/google/opstop`

Substitui `opstop` pelo teu Project ID do Appwrite se for diferente.
