# OpStop production deploy

Stack today: React/Vite frontend + Express API + Postgres, served behind Cloudflare Tunnel (`opstop.org` → origin `localhost:4000` on the VPS). DNS is proxied through Cloudflare.

## What this PR fixes before deploy

- `/map` route restored in source (was live in production but missing from git), with guest-safe event loading (no infinite spinner)
- Catch-all SPA route, PWA/favicon assets, Dialog a11y description, InstallBanner placement
- Nginx example updated so `sw.js` / manifests / favicon are not served as HTML

## Deploy (VPS)

Requires VPN/SSH to the host that terminates the Cloudflare Tunnel (private network; not reachable from this Cloud Agent).

```bash
# From repo root, with SSH access to the VPS
./scripts/deploy.sh
# or, code-only refresh:
./scripts/deploy-quick.sh
```

Manual equivalent:

1. Build + restart containers on the VPS (`docker compose` in `/opt/opstop`).
2. Ensure the process behind tunnel hostname `opstop.org` (port **4000**) serves the Express app that also hosts `backend/public` (built frontend), **or** update the tunnel ingress to the Express port (`30001` in `docker-compose.yml`).
3. Apply `scripts/nginx-opstop.conf` if nginx still fronts static assets / `/api`.
4. Hard-refresh / purge Cloudflare cache for `/`, `/map`, `/sw.js`, `/manifest.webmanifest`.

## Cloudflare notes

- Zone `opstop.org` has **Bot Fight Mode** enabled. Headless crawlers and some monitors get JS challenges; real mobile browsers are fine.
- To reduce challenge noise for uptime checks, allowlist monitoring IPs or temporarily lower bot fight — do this in the Cloudflare dashboard, not from the app.

## Smoke checklist (mobile)

1. Open `https://opstop.org/` → landing loads, no blank screen.
2. Tap **Ver mapa** → `/map` loads tiles; **Eventos Próximos** leaves the spinner (empty state or list).
3. Open login modal → no Radix `DialogDescription` console warning.
4. Dismiss install + cookie banners → map controls usable.
5. `GET /api/health` and `GET /api/posts` return JSON (after browser passes CF).
