#!/bin/bash
set -e

DEPLOY_BRANCH="${DEPLOY_BRANCH:-main}"
APP_PORT="${APP_PORT:-8090}"

echo "=========================================================="
echo "  Deploying Northline Software on Port ${APP_PORT} via Docker"
echo "=========================================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# 1. Ensure .env exists
if [ ! -f .env ]; then
    echo "Error: .env file not found. Copy .env.example to .env and configure strong secrets."
    exit 1
fi

# 2. Pull latest git changes unless skipped for local deploys
if [ "${SKIP_GIT_PULL:-0}" != "1" ]; then
    echo "Pulling latest changes from ${DEPLOY_BRANCH}..."
    git pull origin "${DEPLOY_BRANCH}"
fi

# 3. Stop any existing northline containers
echo "Stopping existing containers..."
docker compose down || true

# 4. Build and start all containers
echo "Building and starting containers (db, backend, frontend, nginx on port ${APP_PORT})..."
docker compose up -d --build

# 5. Wait for readiness
echo "Waiting for /health/ready..."
for i in $(seq 1 30); do
    if curl -fsS "http://127.0.0.1:${APP_PORT}/health/ready" >/dev/null 2>&1; then
        echo "Backend readiness check passed."
        break
    fi
    sleep 2
done

# 6. Check status
echo "Container status:"
docker compose ps

echo ""
echo "Testing port ${APP_PORT} response:"
curl -I -s "http://127.0.0.1:${APP_PORT}/" | head -n 10 || echo "Container is still starting..."

echo "=========================================================="
echo "  Deployment Complete!"
echo "  Open in browser: http://localhost:${APP_PORT}"
echo "=========================================================="
