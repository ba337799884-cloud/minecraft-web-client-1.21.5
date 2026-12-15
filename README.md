# Minecraft Web Client 1.21.5

This repository contains a Docker deployment bundle for a browser-based Minecraft 1.21.5 client and a persistent Paper survival server.

## Start in GitHub Codespaces (Chromebook-friendly)

1. Click **Code → Codespaces → Create codespace on main**.
2. In the Codespaces terminal, run:
   ```sh
   unzip -q minecraft-web-client-1.21.5.zip
   cd minecraft-web-client-1.21.5
   cp .env.example .env
   nano .env
   ```
3. In `.env`, replace the example names in `MC_WHITELIST` with your and your friends' exact Minecraft Java Edition profile names. Put your own name in `MC_OPS`. Each player needs their own Java Edition account.
4. Save in nano with **Ctrl+O**, Enter, then exit with **Ctrl+X**.
5. Start the services:
   ```sh
   docker compose config -q
   docker compose build
   docker compose up -d
   docker compose ps
   ```
6. Wait until both containers show **healthy**. In the **Ports** tab, open port **8080** in your browser. Keep the forwarded port **Private**; this app includes a TCP proxy and should not be exposed publicly without a properly authenticated access layer.

## Start on your own computer

Install Docker Desktop (Windows/macOS) or Docker Engine + Compose v2 (Linux), extract the ZIP, edit `.env` as above, and run the same Docker Compose commands. Open `http://localhost:8080`.

## Friends and safety

The Paper world is persistent and uses a whitelist with Java online authentication. Friends on the same home network can open `http://HOST-LAN-IP:8080`. For friends on other networks, use a private authenticated network connection. Do not port-forward port 8080 or publish the client proxy directly to the internet. Everyone must be listed in `MC_WHITELIST`.

## Verification note

Static checks are included in `minecraft-web-client-1.21.5/TEST-REPORT.md`. The bundle has not been Docker-built or tested with two real player accounts in this environment; run `scripts/smoke-test.sh` from the extracted folder to perform the Docker startup checks.
