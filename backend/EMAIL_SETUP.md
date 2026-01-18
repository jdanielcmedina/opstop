# Configuração de Email

O sistema de email está implementado usando `nodemailer`. Para ativar o envio de emails, configura as seguintes variáveis de ambiente no ficheiro `.env`:

## Variáveis de Ambiente

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

## Configuração para Gmail

1. Ativa a verificação em 2 passos na tua conta Google
2. Gera uma "App Password":
   - Vai a https://myaccount.google.com/apppasswords
   - Seleciona "Mail" e "Other (Custom name)"
   - Introduz "OpStop" como nome
   - Copia a password gerada
3. Usa essa password no `SMTP_PASSWORD` (não a tua password normal)

## Outros Provedores SMTP

### SendGrid
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASSWORD=your_sendgrid_api_key
```

### Mailgun
```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_mailgun_username
SMTP_PASSWORD=your_mailgun_password
```

### Outlook/Office365
```env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@outlook.com
SMTP_PASSWORD=your-password
```

## Funcionalidades Implementadas

- ✅ Envio de email de recuperação de password
- ✅ Envio de email de boas-vindas (após registo)
- ✅ Tokens de reset com expiração de 1 hora
- ✅ Templates HTML responsivos

## Testar Configuração

Para testar se a configuração está correta, podes adicionar um endpoint de teste ou verificar os logs quando tentares recuperar uma password.

## Nota

Se as variáveis SMTP não estiverem configuradas, o sistema continuará a funcionar mas não enviará emails. Os logs mostrarão avisos mas não falharão as operações.
