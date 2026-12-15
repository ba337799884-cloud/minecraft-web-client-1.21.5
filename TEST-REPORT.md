# Verification report

Date: 2026-12-15

## Fixes and checks

- Configured the browser client default proxy as :8080 so browser connections route through the self-hosted WebSocket-to-TCP proxy.
- Added a promoted Paper 1.21.5 server entry using the internal Docker hostname minecraft:25565.
- Kept the Paper server private on the Docker network and enabled Java online authentication and the player whitelist.
- Waited for Paper health before starting the browser client.
- Added a smoke test that validates Compose, builds the web client, starts both services, and waits for health checks.
- Added GitHub Actions static validation and Codespaces startup guidance.

## Passed in this environment

- JSON parsing for config.json.
- PyYAML parsing of docker-compose.yml.
- Static project validation.
- Shell syntax check for scripts/smoke-test.sh.
- Confirmed the pinned upstream client commit exists and its README documents 1.21.5 support.
- Verified upstream Docker server settings for Paper, version pinning, whitelist, and Java 21.

## Not tested in this environment

- Docker is not installed here, so the images were not built and containers were not started.
- No real two-player browser session was performed.
- Smoothness depends on server hardware, each player's browser/GPU, network latency, and player count.

Do not describe this deployment as fully runtime-tested until the Docker smoke test and a two-player join test both pass.
