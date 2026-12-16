# Minecraft Web Client 1.21.5

A self-hosted browser Minecraft client with a persistent Paper 1.21.5 survival server. The browser client is built from the pinned [zardoy Minecraft Web Client](https://github.com/zardoy/minecraft-web-client) revision in the Dockerfile.

## Chromebook performance profile

The bundled client starts with a low-load profile intended to improve frame pacing on Chromebooks and other lower-powered devices:

- 2-chunk render distance.
- 60 FPS frame pacing cap, rather than an unlimited loop that can compete with chunk loading.
- Adaptive resolution and automatic smoothness.
- Low-energy chunk meshing, with the WASM mesher retained.
- Sun shadows, clouds, waving grass, expensive lighting work, and extra visual effects disabled.
- Entities remain enabled so players, mobs, and other moving game objects still render.

The 60 FPS setting is a cap, not a promise that every Chromebook will reach 60 FPS. Actual performance depends on the Chromebook model, GPU, CPU, memory, browser, screen resolution, world, and network. Some devices may run below 60 FPS. The performance settings are locked in the bundled configuration so the profile is applied consistently.

## Home screen and character chooser

The home screen uses the Minecraft panorama and title logo, with **Singleplayer**, **Multiplayer**, and **Private Survival** buttons. The lower row contains Language, Options, Quit Game, and the character icon. The layout is sized to keep the logo, all three main buttons, and the lower row from overlapping on common desktop and Chromebook screen sizes.

The classic menu panorama is kept clear of decorative squid models, which previously appeared as dark floating shapes in the sky. This affects only the title-screen background; squid and other entities in the actual game world are unchanged.

Click the character icon in the bottom-right corner to open the compact character chooser. It includes:

- A smaller 3D preview for **Steve** and **Alex**, with their Classic and Slim arm models.
- A PNG upload option for your own skin (64×64 or 64×32 pixels; larger 2× sizes are accepted).
- A saved local selection that remains in this browser.
- A close button, outside-click closing, and Escape-key closing. Press **Done** to save your choice and close the chooser.

When you press **Done**, the browser saves your selection and applies it to your actual local in-game player model and first-person hand when the world finishes loading. Steve, Alex, and your uploaded PNG can therefore appear while you play in this browser.

This is a client-side appearance override: other players do not receive it from the server. To make friends see your custom skin too, apply it to the Java Edition account you sign into: open the official Minecraft Launcher, choose **Minecraft: Java Edition**, open **Skins**, then select Steve, Alex, or **New Skin** to upload your PNG. See the [official Minecraft skin guide](https://www.minecraft.net/en-us/article/what-is-minecraft-skin).

The multiplayer screen also has a **Username** field. It is prefilled with a generated name such as `Player1234`; you can edit the choice for offline-mode servers. This project's private Paper server keeps Microsoft authentication enabled, so it uses each player's authenticated Java Edition account name instead. This protects the whitelist and operator identity.

## Faster world exploration

The Paper server automatically downloads the Chunky plugin. Chunky can pre-generate a small area around the world spawn so the server has terrain ready before players explore it. This can reduce pauses caused by generating brand-new chunks during travel.

Pre-generation is manual on purpose: generating chunks uses CPU, memory, and disk, so doing it while people are playing can cause temporary lag. Start with the safe 256-block radius:

```sh
sh scripts/pregenerate-world.sh
```

Run this from the Codespaces terminal after both containers are running, preferably when nobody is online. The script prepares a circle around spawn and limits the allowed radius to 128–512 blocks. It does not delete or reset your world.

To check progress or control the task:

```sh
docker compose exec -T minecraft rcon-cli "chunky progress"
docker compose exec -T minecraft rcon-cli "chunky pause"
docker compose exec -T minecraft rcon-cli "chunky continue"
```

Use `chunky pause` if the server starts feeling slow. Once an area is generated, exploring inside that area should require less new chunk generation. New terrain outside the pre-generated area will still need to generate normally.

## Start in GitHub Codespaces (Chromebook-friendly)

1. Open this repository: [minecraft-web-client-1.21.5](https://github.com/ba337799884-cloud/minecraft-web-client-1.21.5).
2. Choose **Code → Codespaces → Create codespace on main**.
3. In the Codespaces terminal, run:

   ```sh
   git pull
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

GitHub Actions checks the JSON configuration, Compose file, shell scripts, and deployment wiring. The configuration validator checks the Chromebook performance settings and that the pre-generation helper is present and bounded.

A successful static check does not prove that Docker can build on every host or that a specific Chromebook will maintain 60 FPS. Run `sh scripts/smoke-test.sh` in the Codespace to build the browser client and start the Paper server. Actual FPS must be measured in-game on the Chromebook.

The 60 FPS setting is a cap, not a guarantee. Actual frame rate depends on Chromebook hardware, graphics drivers, browser, resolution, world complexity, and network conditions.
