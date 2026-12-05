# OPSTOP — workspace atual (frontend + PHP)

Criado em 2026-12-05 (Europe/Lisbon) a partir do que está em produção / no GitHub.

## O que usar

| Peça | Caminho local | Origem |
| --- | --- | --- |
| **Frontend (source para melhorar)** | `frontend/` | GitHub branch `cursor/fix-production-mobile-3651` (commit 2026-12-04 — inclui `/map`, PWA, etc.) |
| **PHP API atual** | `api/` | VPS live: `/home/opstop/htdocs/opstop.org/api` (sem `.env`, sem `vendor/`) |
| Referência do HTML/CSS em prod | `prod-snapshot/` | `index.html` + `mobile-fix.css` do webroot live |

**Não uses** para o site atual:

- Synology `/prog/OPSTOP/*` (exceto histórico)
- Desktop `opstop.org/` antigo (gera `index-BaGzeQs-.js` = legacy `/var/www/opstop`)
- `backend/` Express e `opstopPHP/` deste repo (legado / incompleto no git)

Produção real: VPS `/home/opstop/htdocs/opstop.org` (build estático + `api/` PHP).

## Auth (produção)

- Login **só magic link** (zero password). Password login/register devolve `410 PASSWORD_AUTH_DISABLED`.
- Emails transacionais via Cloudflare Worker `menurb-email` (`CF_EMAIL_WORKER_URL` + `CF_EMAIL_WORKER_SECRET`), from `noreply@opstop.org`.
- Há também um Worker dedicado em `workers/opstop-email/` (mesmo padrão) se quiseres separar do MENURB.

## Arranque rápido (frontend)

```bash
cd frontend
npm install
# Apontar à API de produção (só leitura/dev; cuidado com writes)
echo 'VITE_API_URL=https://opstop.org/api' > .env.local
npm run dev
```

Por defeito o código usa `http://localhost:3001/api` em dev. Com `.env.local` acima falas com o PHP live.

## PHP local (opcional)

```bash
cd api
composer install
cp .env.example .env   # preencher — NÃO copiar secrets de produção para o chat
# servir atrás de PHP built-in / Caddy com prefixo /api
```

`api/.env.example` tem só nomes de variáveis (valores `CHANGE_ME`).

## Notas

1. O bundle live (`assets/index-8Uxr2mV_.js`) é de **2026-12-04 ~00:33 UTC**. O branch do GitHub é **mais recente** (~20:23 UTC) — há fixes de mapa que podem ainda não estar no dist público.
2. `prod-snapshot/mobile-fix.css` e patches no `index.html` de prod podem não estar todos no source Git — compara antes de rebuild/deploy.
3. Este clone está em `/Users/jdanielcmedina/Desktop/Projetos/OPSTOP/opstop-current`. A pasta `api/` e `prod-snapshot/` são overlay local (não vinham no branch).
