# Minecraft Web Client 1.21.5

A self-hosted browser Minecraft client with a persistent Paper 1.21.5 survival server. The browser client is built from the pinned [zardoy Minecraft Web Client](https://github.com/zardoy/minecraft-web-client) revision in the Dockerfile.

## Start in GitHub Codespaces (Chromebook-friendly)

1. Open this repository: [minecraft-web-client-1.21.5](https://github.com/ba337799884-cloud/minecraft-web-client-1.21.5).
2. Choose **Code → Codespaces → Create codespace on main**.
3. In the Codespaces terminal, run:

   ```sh
   sh scripts/setup.sh
   ```

4. Enter your exact Minecraft **Java Edition profile name** when asked. Enter your friends' Java usernames separated by commas, or press Enter to skip. The script creates a private `.env` file and validates the usernames. You do not need to open nano.
5. Build the browser client, start the Paper server, and wait for both health checks:

   ```sh
   sh scripts/smoke-test.sh
   ```

6. When the script reports that both services are healthy, open the Codespaces **Ports** tab and open port **8080** in your browser.

Keep the forwarded port **Private**. This app includes a TCP network proxy; do not expose it publicly or port-forward it to the internet. For friends outside your home network, use a private, authenticated network connection.

### Important account requirement

Every player must own Minecraft Java Edition and sign in with their own account in the browser client. This is not an Eaglercraft/offline account system. Only usernames in `MC_WHITELIST` can join. Never enter a password, email address, or Microsoft access token in `.env`.

## Start on your own computer

Install Docker Desktop (Windows/macOS) or Docker Engine with Docker Compose v2 (Linux), clone this repository, run `sh scripts/setup.sh`, then run `sh scripts/smoke-test.sh`. Open `http://localhost:8080` after both containers become healthy.

## Play with friends

The Paper server keeps one shared, persistent survival world. Friends on the same home network can open `http://HOST-LAN-IP:8080` and join **Private Survival - Minecraft 1.21.5** from Multiplayer. All players must be listed in `MC_WHITELIST` and sign in with their own Java Edition account.

The old Eaglercraft world folder is not deleted or modified. This project stores its separate world under `data/minecraft-1.21.5/`.

## Useful commands

```sh
# Check containers and health
docker compose ps

# Follow browser-client logs
docker compose logs -f web

# Follow Minecraft server logs
docker compose logs -f minecraft

# List online players (from the server container)
docker compose exec minecraft rcon-cli list

# Stop the services (world data is kept)
docker compose down
```

To change the allowed players later, edit the `MC_WHITELIST` line in your local `.env` file and restart the Minecraft service with `docker compose up -d`. Put your own Java username in `MC_OPS` to make yourself a server operator.

## Checks and verification

GitHub Actions checks the JSON configuration, Compose file, setup script, smoke-test script, and deployment wiring. The setup script is also tested with valid and invalid sample usernames.

A successful static check does not prove that Docker can build on every host or that two real accounts can join. The Codespaces smoke test builds the browser client, starts both containers, and waits for their health checks. Then test a browser join with two Java Edition accounts. Smoothness depends on the server host, each player's browser/GPU, network latency, and player count.
