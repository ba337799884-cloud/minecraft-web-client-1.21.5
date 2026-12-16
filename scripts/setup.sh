#!/usr/bin/env sh
# Create a private .env file for this Minecraft 1.21.5 browser server.
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
cd "$ROOT_DIR"

if [ ! -f .env.example ]; then
  echo "ERROR: .env.example was not found."
  exit 1
fi

if [ -f .env ]; then
  printf "A .env file already exists. Replace it with fresh settings? [y/N] "
  IFS= read -r answer || answer=""
  case "$answer" in
    y|Y|yes|YES) ;;
    *) echo "Kept your existing .env file. Nothing was changed."; exit 0 ;;
  esac
fi

valid_name() {
  name=$1
  [ -n "$name" ] || return 1
  [ "${#name}" -le 16 ] || return 1
  case "$name" in
    *[!A-Za-z0-9_]* ) return 1 ;;
  esac
  return 0
}

printf "\nMinecraft 1.21.5 server setup\n"
printf "Enter the exact Minecraft Java Edition profile names.\n"
printf "Do not enter your email, password, or Microsoft access code.\n\n"

while :; do
  printf "Your Minecraft Java username: "
  if ! IFS= read -r owner; then
    echo "ERROR: No username was entered."
    exit 1
  fi
  if valid_name "$owner"; then
    break
  fi
  echo "That username is invalid. Use 1-16 letters, numbers, or underscores."
done

printf "Friends' Java usernames, separated by commas (or press Enter to skip): "
IFS= read -r friends || friends=""

players=$owner
if [ -n "$friends" ]; then
  remaining=$friends
  while :; do
    friend=${remaining%%,*}
    if ! valid_name "$friend"; then
      echo "ERROR: '$friend' is invalid. Use comma-separated usernames (1-16 letters, numbers, or underscores), with no spaces."
      exit 1
    fi
    players=$players,$friend
    if [ "$remaining" = "$friend" ]; then
      break
    fi
    remaining=${remaining#*,}
    if [ -z "$remaining" ]; then
      echo "ERROR: Remove the trailing comma from the friends list."
      exit 1
    fi
  done
fi

# The generated file contains server usernames only, not account credentials.
umask 077
tmp_file=".env.tmp.$$"
trap 'rm -f "$tmp_file"' EXIT HUP INT TERM
sed \
  -e "s/^MC_WHITELIST=.*/MC_WHITELIST=$players/" \
  -e "s/^MC_OPS=.*/MC_OPS=$owner/" \
  .env.example > "$tmp_file"
if ! grep -q '^MC_WHITELIST=' "$tmp_file" || ! grep -q '^MC_OPS=' "$tmp_file"; then
  echo "ERROR: .env.example is missing MC_WHITELIST or MC_OPS."
  exit 1
fi
mv "$tmp_file" .env
trap - EXIT HUP INT TERM

echo
echo "Setup complete. Created a private .env file."
echo "Allowed Java players: $players"
echo "Server administrator: $owner"
echo
echo "Next, run:"
echo "  docker compose config -q"
echo "  docker compose build"
echo "  docker compose up -d"
echo "  docker compose ps"
