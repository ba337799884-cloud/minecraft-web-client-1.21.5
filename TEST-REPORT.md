# Verification report

Date: 2026-12-16

## CI checks passed

The latest GitHub Actions run completed successfully.

- JSON configuration parsed successfully.
- Docker Compose configuration passed validation using the example environment.
- Shell syntax checks passed for the setup, smoke-test, and world-pre-generation scripts.
- The home-screen patch applied successfully to the pinned upstream Minecraft Web Client revision.
- The renderer build patch removed the classic menu's decorative squid models; the live game renderer is not changed.
- The home-screen CSS and footer were adjusted to prevent the logo, three main buttons, bottom actions, and build text from overlapping or clipping.
- The browser-client Docker image built successfully with the custom home menu and character chooser included.
- Project validation passed for deployment wiring, the Chromebook performance profile, Chunky configuration, setup wizard, and private .env file permissions.
- The home screen keeps the client's live Minecraft panorama and title logo, and includes Singleplayer, Multiplayer, Private Survival, Options, Quit Game, and a bottom-right character button.
- The character chooser build includes a 3D Steve/Alex preview and a PNG skin upload control with file type and dimension checks.
- Saved character selections are connected to the renderer's `applyTemporaryPlayerSkinOverride` method; the runtime applies the selected skin to the local player body and first-person hand after `gameLoaded`.
- The character chooser is compact (520px maximum width) with a 150×180 preview; Done saves and closes it, and Escape/outside-click also close it.

## Live play checks still required

- The updated Docker image has built in CI with the renderer and layout fixes, but the full Codespaces deployment smoke test has not yet been rerun with this latest image.
- The in-game skin override is local to this browser client; the server and other players still use the authenticated Java Edition account skin. A live browser play test is still required to confirm the selected skin displays in-world.
- A real Chromebook FPS measurement has not been performed.
- A real two-player browser session using two Java Edition accounts has not been tested here.
- Run `git pull` and then `sh scripts/smoke-test.sh` in the Codespace to rebuild and start both services.
- Open port 8080 and verify the main menu, click the bottom-right character icon, select Steve or Alex, and upload a valid PNG skin to test the preview.
- Then test joining the Paper server with the owner and a friend using their own Java Edition accounts.

The 60 FPS setting is a cap, not a guarantee. Actual frame rate depends on Chromebook hardware, graphics drivers, browser, resolution, world complexity, and network conditions.

Do not describe the Codespaces deployment or multiplayer session as fully runtime-tested until those live checks pass.
