# Supabase Self-Hosted Setup

Instalação de 3 instâncias do Supabase self-hosted na VPS com portas altas para evitar conflitos.

## Instâncias Configuradas

### estousemluz
- **Kong HTTP**: `18000`
- **Kong HTTPS**: `18443`
- **Studio**: `13000`
- **PostgreSQL**: `15433`
- **GoTrue**: `19999`
- **Realtime**: `14000`
- **Storage**: `15000`
- **Functions**: `19000`

### opstop
- **Kong HTTP**: `28000`
- **Kong HTTPS**: `28443`
- **Studio**: `23000`
- **PostgreSQL**: `25433`
- **GoTrue**: `29999`
- **Realtime**: `24000`
- **Storage**: `25000`
- **Functions**: `29000`

### menurb
- **Kong HTTP**: `38000`
- **Kong HTTPS**: `38443`
- **Studio**: `33000`
- **PostgreSQL**: `35433`
- **GoTrue**: `39999`
- **Realtime**: `34000`
- **Storage**: `35000`
- **Functions**: `39000`

## Localização

Todas as instâncias estão em `/opt/supabase/`:
- `/opt/supabase/estousemluz/`
- `/opt/supabase/opstop/`
- `/opt/supabase/menurb/`

## Gestão das Instâncias

### Iniciar todas as instâncias
```bash
/opt/supabase/supabase-manage.sh start all
```

### Iniciar uma instância específica
```bash
/opt/supabase/supabase-manage.sh start estousemluz
/opt/supabase/supabase-manage.sh start opstop
/opt/supabase/supabase-manage.sh start menurb
```

### Parar todas as instâncias
```bash
/opt/supabase/supabase-manage.sh stop all
```

### Parar uma instância específica
```bash
/opt/supabase/supabase-manage.sh stop estousemluz
```

### Ver status
```bash
/opt/supabase/supabase-manage.sh status all
```

### Ver logs
```bash
/opt/supabase/supabase-manage.sh logs estousemluz
```

## Acesso

### Studio (Interface Web)
- **estousemluz**: http://10.9.0.1:13000
- **opstop**: http://10.9.0.1:23000
- **menurb**: http://10.9.0.1:33000

### API Gateway (Kong)
- **estousemluz**: http://10.9.0.1:18000
- **opstop**: http://10.9.0.1:28000
- **menurb**: http://10.9.0.1:38000

## Primeira Configuração

Após iniciar cada instância pela primeira vez:

1. Acede ao Studio (ex: http://10.9.0.1:13000)
2. Configura o projeto
3. Obtém as chaves API do projeto
4. Atualiza o `.env` se necessário

## Notas

- Cada instância tem a sua própria base de dados PostgreSQL
- Cada instância tem volumes Docker separados
- As portas foram escolhidas para evitar conflitos com outros serviços
- Todas as instâncias usam redes Docker separadas
