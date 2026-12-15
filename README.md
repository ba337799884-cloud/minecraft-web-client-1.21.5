# Minecraft Web Client 1.21.5

Self-hosted browser Minecraft using the zardoy Minecraft Web Client and a persistent Paper 1.21.5 server.

## Start in GitHub Codespaces (Chromebook-friendly)

1. Open this repository and choose Code, Codespaces, Create codespace on main.
2. In the terminal, run:
   cp .env.example .env
   nano .env
3. Replace YourJavaName,FriendJavaName in MC_WHITELIST with the exact Minecraft Java Edition profile names of everyone allowed to join. Put your own Java profile name in MC_OPS. Each player needs their own Java Edition account. Never put passwords or access tokens in .env.
4. Save in nano with Ctrl+O, Enter, then exit with Ctrl+X.
5. Build and start:
   docker compose config -q
   docker compose build
   docker compose up -d
   docker compose ps
6. Wait until the web app and Paper health checks show healthy. In the Codespaces Ports tab, open port 8080 in your browser.

Keep the forwarded port Private. This app includes a TCP network proxy; do not expose it publicly without a properly authenticated access layer.

## Start on your own computer

Install Docker Desktop (Windows/macOS) or Docker Engine with Compose v2 (Linux), clone this repository, copy .env.example to .env, edit the Java profile names, then run the Docker Compose commands above. Open http://localhost:8080.

## Play with friends

The Paper server keeps one shared, persistent survival world. Friends on the same home network can open http://HOST-LAN-IP:8080 and join Private Survival - Minecraft 1.21.5 from Multiplayer. For friends on other networks, use a private, authenticated network connection. Do not port-forward port 8080 or publish the bundled proxy directly to the internet.

All players must be listed in MC_WHITELIST and sign in with their own Java Edition account. The old Eaglercraft world folder is not deleted or modified; this setup creates a separate world under data/minecraft-1.21.5/.

## Helpful commands

- docker compose ps
- docker compose logs -f web
- docker compose logs -f minecraft
- docker compose exec minecraft rcon-cli list
- docker compose down

Run the automated Docker startup check with: sh scripts/smoke-test.sh

## Verification limits

Static checks are included in TEST-REPORT.md and a GitHub Actions workflow. This deployment has not been Docker-built or tested with two real browser players in this environment. Run the smoke test on a Docker host, then test a join with two Java Edition accounts before relying on it. Smoothness depends on the server host, each player's browser/GPU, network latency, and player count.
