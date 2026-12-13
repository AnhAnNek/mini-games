# Deployment & Operations Guide — Chess Arena

Apply Prisma migrations before starting the updated application. The Xiangqi migration adds the result code used for a 60-move draw.

## 1. Target Resource Profile

Chess Arena is engineered for small self-hosted servers (VPS, homelab, TrueNAS SCALE / Portainer):
- **CPU**: 2–4 vCPU cores (no GPU required)
- **RAM**: 2–4 GB available memory
- **Default Engine Caps**: `ENGINE_THREADS=1`, `ENGINE_HASH_MB=32`, `ENGINE_MAX_CONCURRENT=1`, `ENGINE_MOVE_TIMEOUT_MS=5000`

## 2. Docker Compose Architecture

Services defined in `docker-compose.yml`:
1. **`mysql` (`mysql:8.4`)**:
   - Persistent named volume `chess_mysql_data`.
   - `mysqladmin ping` health check, automatic restart policy (`unless-stopped`), configurable CPU/RAM limits, isolated on `chess-internal` network.
2. **`app` (Multi-stage Next.js + Custom Socket.IO + Stockfish/Pikafish container)**:
   - Runs as non-root `chessarena` user (`UID 10001`).
   - Waits for `mysql` health check, runs `prisma migrate deploy` via startup entrypoint when enabled, exposes port `3000` internally (or bound to localhost/reverse-proxy network).
   - Liveness probe calling `http://127.0.0.1:3000/api/health`.
3. **Optional Nginx service** (`docker-compose.services.yml`):
   - Reverse proxy configuration in `infrastructure/nginx/chess-arena.conf` terminating TLS / forwarding Cloudflare Tunnel traffic (`chess.antv.info` or custom `APP_DOMAIN`) with WebSocket `Upgrade` / `Connection` headers and static asset caching.
   - Start the main app/MySQL stack first, then run `docker compose -f docker-compose.services.yml up -d` to start the proxy on host port `80` (override with `NGINX_PORT`).

## 3. TrueNAS & Portainer Deployment

1. Copy `docker-compose.yml` and `.env.example` into a Portainer Stack (or TrueNAS Custom App Compose YAML).
2. Configure environment secrets (`MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `SESSION_SECRET`, `CSRF_SECRET`, `APP_ORIGIN=https://chess.antv.info`, `ALLOWED_ORIGINS=https://chess.antv.info`).
3. If using **Cloudflare Tunnel (`cloudflared`)**:
   - Point the Public Hostname (`chess.antv.info`) to `http://app:3000` or to the Nginx host port.
   - Ensure WebSockets remain enabled in Cloudflare Network settings (enabled by default).
   - Set `TRUST_PROXY=true` in `.env` so `X-Forwarded-Proto` and client IPs are respected for secure cookies and rate limiting.

## 4. Database Migrations, Backup & Restore

- **Apply Migrations**: `./scripts/migrate.sh` (`pnpm prisma migrate deploy`)
- **Backup MySQL**: `./scripts/backup-db.sh` (creates a timestamped gzipped `mysqldump` in `./backups/`)
- **Restore MySQL**: `./scripts/restore-db.sh <backup-file.sql.gz>` (requires explicit confirmation before restoring)

## 5. Reproducible Load-Testing Procedure

Use `./scripts/load-test.mjs` against a staging instance to measure:
- SSR & REST throughput (`GET /`, `GET /api/health/ready`)
- Concurrent Socket.IO room sessions & move round-trip latency (p50, p95, p99)
- Container `docker stats` peak RSS memory and CPU utilization while Stockfish/Pikafish queue is saturated (`ENGINE_MAX_CONCURRENT=1`).

## 6. HTTPS on a Windows LAN with WSL

Keep the production Compose app listening on Windows loopback. Add the exact HTTPS LAN origin to `ALLOWED_ORIGINS` in `.env` and recreate the app container. Start the TLS proxy with Windows Node from the repository directory:

```powershell
node scripts/lan-https.mjs 192.168.1.2
```

The proxy listens on that IP on port 443 and forwards to `127.0.0.1:3000` by default. If Docker publishes the app on port `3001`, use `node scripts/lan-https.mjs 192.168.1.2 443 3001` to forward to that port. The proxy accepts LAN clients from the listening address's /24 and forwards WebSocket upgrades. Supply a key at `.lan-tls/server.key` and a server certificate with the LAN IP in its SAN at `.lan-tls/server.crt`. Both files are excluded from Git and the Docker build context.

When using a private CA, install only its public certificate on each client that should trust the site. Start the proxy again after reboot. If another device cannot reach port 443, check the Windows firewall for the LAN subnet.
