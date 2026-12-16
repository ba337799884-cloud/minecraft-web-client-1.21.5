# Verification report

Date: 2026-12-16

## Static checks passed

The latest GitHub Actions run completed successfully.

- JSON configuration parsed successfully.
- Docker Compose configuration passed validation using the example environment.
- Shell syntax checks passed for `scripts/setup.sh` and `scripts/smoke-test.sh`.
- Deployment wiring confirms the browser app connects to the Paper 1.21.5 server on the private Docker network.
- Guided setup tests accepted valid Minecraft usernames, generated the expected whitelist/operator entries, rejected an invalid username, and confirmed private `.env` permissions.
- Chromebook performance profile checks confirmed the 2-chunk render distance, 60 FPS pacing cap, adaptive resolution, automatic smoothness, and reduced-cost renderer settings are configured and enforced.

## Runtime checks still required

- Docker image build and container startup have not been run by GitHub Actions.
- A real Chromebook FPS measurement has not been performed.
- A real two-player browser session using two Java Edition accounts has not been tested here.
- Run `sh scripts/smoke-test.sh` in the Codespace to build the browser client, start the Paper server, and wait for both health checks.
- Then test a browser join with two Java Edition accounts and measure FPS on the Chromebook.

The 60 FPS setting is a cap, not a guarantee. Actual frame rate depends on Chromebook hardware, graphics drivers, browser, resolution, world complexity, and network conditions.

Do not describe the deployment as fully runtime-tested until the Docker smoke test and a two-player join test both pass.
