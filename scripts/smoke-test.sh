#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."

command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker is required."; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "ERROR: Docker Compose v2 is required."; exit 1; }
[ -f .env ] || { echo "ERROR: .env is missing. Copy .env.example to .env and set Java usernames first."; exit 1; }

if grep -Eq '^MC_WHITELIST=.*(YourJavaName|FriendJavaName)' .env; then
  echo "ERROR: Replace the example names in MC_WHITELIST with real Java Edition profile names."
  exit 1
fi

whitelist="$(sed -n 's/^MC_WHITELIST=//p' .env | head -n 1 | tr -d ' "\r')"
[ -n "$whitelist" ] || { echo "ERROR: MC_WHITELIST is empty."; exit 1; }

echo "[1/5] Validating Compose configuration..."
docker compose config -q
echo "[2/5] Building the browser client..."
docker compose build web
echo "[3/5] Starting the browser client and Paper 1.21.5 server..."
docker compose up -d
echo "[4/5] Waiting for both containers to become healthy..."

tries=0
while [ "$tries" -lt 90 ]; do
  web_status="$(docker inspect --format='{{.State.Health.Status}}' minecraft-web-client 2>/dev/null || true)"
  mc_status="$(docker inspect --format='{{.State.Health.Status}}' minecraft-paper-1.21.5 2>/dev/null || true)"
  if [ "$web_status" = "healthy" ] && [ "$mc_status" = "healthy" ]; then
    echo "[5/5] PASS: web client and Paper server are healthy."
    docker compose ps
    docker compose logs --tail=30 minecraft
    exit 0
  fi
  tries=$((tries + 1))
  sleep 5
done

echo "ERROR: One or both containers did not become healthy."
docker compose ps
docker compose logs --tail=120 web minecraft
exit 1
