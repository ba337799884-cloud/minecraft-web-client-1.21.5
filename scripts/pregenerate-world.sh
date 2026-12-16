#!/usr/bin/env sh
# Safely pre-generate a small circle of terrain around spawn.
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
cd "$ROOT_DIR"

radius="${1:-256}"
case "$radius" in
  ''|*[!0-9]*)
    echo "ERROR: Radius must be a whole number from 128 to 512 blocks."
    exit 1
    ;;
esac

if [ "$radius" -lt 128 ] || [ "$radius" -gt 512 ]; then
  echo "ERROR: Choose a radius from 128 to 512 blocks."
  exit 1
fi

echo "This will pre-generate a circle around the world spawn."
echo "Do this while nobody is playing; terrain generation can temporarily use CPU and disk."
echo "Selected radius: $radius blocks."
echo

docker compose exec -T minecraft rcon-cli "chunky world world"
docker compose exec -T minecraft rcon-cli "chunky shape circle"
docker compose exec -T minecraft rcon-cli "chunky spawn"
docker compose exec -T minecraft rcon-cli "chunky radius $radius"
docker compose exec -T minecraft rcon-cli "chunky start"

echo
echo "Started. Check progress with:"
echo '  docker compose exec -T minecraft rcon-cli "chunky progress"'
echo "Pause if the server feels slow with:"
echo '  docker compose exec -T minecraft rcon-cli "chunky pause"'
