#!/usr/bin/env bash
set -euo pipefail

echo "[chess-arena] Deploying Prisma database migrations..."
pnpm db:deploy
echo "[chess-arena] Migrations applied successfully."
