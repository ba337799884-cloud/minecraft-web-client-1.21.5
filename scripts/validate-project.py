#!/usr/bin/env python3
"""Static checks and safe setup-script tests for the browser + Paper deployment."""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
config = json.loads((ROOT / "config.json").read_text())
compose = yaml.safe_load((ROOT / "docker-compose.yml").read_text())
dockerfile = (ROOT / "Dockerfile").read_text()
env_example = (ROOT / ".env.example").read_text()
readme = (ROOT / "README.md").read_text()

assert config.get("defaultProxy") == ":8080"
assert config.get("p2pRelayServer", "").startswith("wss://")
assert config.get("defaultUsername") == "Player{0-9999}"
ui_dir = ROOT / "ui-overrides"
assert (ui_dir / "apply.mjs").is_file()
assert (ui_dir / "CharacterPicker.tsx").is_file()
assert (ui_dir / "characterPicker.module.css").is_file()
assert (ui_dir / "mainMenu.module.css").is_file()
assert (ui_dir / "patch-renderer.mjs").is_file()
assert (ui_dir / "livePlayerSkin.ts").is_file()
ui_patch = (ui_dir / "apply.mjs").read_text()
renderer_patch = (ui_dir / "patch-renderer.mjs").read_text()
live_skin = (ui_dir / "livePlayerSkin.ts").read_text()
menu_css = (ui_dir / "mainMenu.module.css").read_text()
character_picker = (ui_dir / "CharacterPicker.tsx").read_text()
assert "COPY ui-overrides /tmp/ui-overrides" in (ROOT / "Dockerfile").read_text()
assert "node /tmp/ui-overrides/apply.mjs /app /tmp/ui-overrides" in (ROOT / "Dockerfile").read_text()
assert "node /tmp/ui-overrides/patch-renderer.mjs /app" in (ROOT / "Dockerfile").read_text()
assert "new EntityMesh('1.16.4', 'squid')" in renderer_patch
assert "scale(1)" in menu_css and "width: min(220px, 82vw)" in menu_css
assert "bottom: 15px" in menu_css and "font-size: 6px" in menu_css
assert "fontSize: 6," in ui_patch
assert "Private Survival" in ui_patch and "character-screen-button" in ui_patch
assert "livePlayerSkin.ts" in ui_patch and "import './livePlayerSkin'" in ui_patch
assert "applyTemporaryPlayerSkinOverride" in live_skin
assert "mwc-selected-character-v1" in live_skin and "gameLoaded" in live_skin
assert "applySavedCharacterSkin" in character_picker
assert "PlayerModelCanvas" in character_picker and "Done" in character_picker
assert "width={150}" in character_picker and "height={180}" in character_picker
assert "onClose()" in character_picker and "closeOnEscape" in character_picker
assert "isLikelySkinImageSize" in character_picker and "alexPngUrl" in character_picker
picker_css = (ui_dir / "characterPicker.module.css").read_text()
assert "width: min(520px, calc(100vw - 24px))" in picker_css
assert "max-height: min(600px, 86vh)" in picker_css
assert ".closeButton" in picker_css and "position: fixed" in picker_css
servers = config.get("promoteServers", [])
assert any(
    server.get("ip") == "minecraft:25565" and server.get("version") == "1.21.5"
    for server in servers
)

# Validate the locked Chromebook performance preset against the upstream client's supported options.
performance = config.get("defaultSettings", {})
forced = config.get("forceSettings", {})
expected_performance = {
    "renderDistance": 2,
    "frameLimit": 60,
    "autoSmoothness": True,
    "renderResolution": "auto",
    "rendererWorldPerformance": "low-energy",
    "sunShadows": "off",
    "colorGrading": "off",
    "cloudsRendering": False,
    "wavingGrass": False,
    "animatedTextures": "basic",
    "preserveDrawingBuffer": False,
    "gpuPreference": "high-performance",
    "clientLighting": False,
    "entityLighting": False,
    "starfieldRendering": False,
    "antialiasing": "off",
    "bloom": False,
    "godRays": False,
    "vignette": False,
    "motionBlur": False,
    "renderDebug": "none",
}
for key, value in expected_performance.items():
    assert performance.get(key) == value, f"Wrong performance setting: {key}"
    assert forced.get(key) is True, f"Performance setting is not enforced: {key}"

services = compose["services"]
assert {"web", "minecraft"}.issubset(services)
assert (
    services["web"].get("depends_on", {}).get("minecraft", {}).get("condition")
    == "service_healthy"
)
assert services["minecraft"].get("image") == "itzg/minecraft-server:java21"
mc_env = services["minecraft"].get("environment", {})
assert str(mc_env.get("VERSION")) == "1.21.5"
assert str(mc_env.get("TYPE")).upper() == "PAPER"
assert str(mc_env.get("ONLINE_MODE")).upper() == "TRUE"
assert str(mc_env.get("ENABLE_WHITELIST")).lower() == "true"
assert str(mc_env.get("MODRINTH_PROJECTS", "")).strip() == "chunky"
assert any(
    "data/minecraft-1.21.5:/data" in str(volume)
    for volume in services["minecraft"].get("volumes", [])
)

commit = re.search(r"ARG CLIENT_REF=([0-9a-f]{40})", dockerfile)
assert commit
compose_text = (ROOT / "docker-compose.yml").read_text()
assert f"CLIENT_REF: ${{CLIENT_REF:-{commit.group(1)}}}" in compose_text
assert "CLIENT_REF=" + commit.group(1) in env_example
assert "sh scripts/setup.sh" in readme
assert "sh scripts/smoke-test.sh" in readme
assert "60 FPS" in readme and "not a promise" in readme
assert "Chromebook performance profile" in readme
assert "sh scripts/pregenerate-world.sh" in readme
assert "chunky pause" in readme

setup_script = ROOT / "scripts" / "setup.sh"
pregen_script = ROOT / "scripts" / "pregenerate-world.sh"
assert setup_script.is_file()
assert pregen_script.is_file()
pregen_text = pregen_script.read_text()
assert 'radius="${1:-256}"' in pregen_text
assert "chunky start" in pregen_text
assert "512" in pregen_text

# Exercise setup in isolated temporary folders; never touch a developer's .env.
def run_setup(input_text: str) -> tuple[subprocess.CompletedProcess[str], Path]:
    temp = tempfile.TemporaryDirectory()
    folder = Path(temp.name)
    (folder / "scripts").mkdir()
    shutil.copy2(setup_script, folder / "scripts" / "setup.sh")
    shutil.copy2(ROOT / ".env.example", folder / ".env.example")
    result = subprocess.run(
        ["sh", str(folder / "scripts" / "setup.sh")],
        input=input_text,
        text=True,
        capture_output=True,
        check=False,
    )
    setattr(result, "_test_tempdir", temp)
    return result, folder

valid, valid_folder = run_setup("PlayerOne\nFriendOne,FriendTwo\n")
assert valid.returncode == 0, valid.stdout + valid.stderr
generated_env = (valid_folder / ".env").read_text()
assert "MC_WHITELIST=PlayerOne,FriendOne,FriendTwo" in generated_env
assert "MC_OPS=PlayerOne" in generated_env
assert (valid_folder / ".env").stat().st_mode & 0o077 == 0
valid._test_tempdir.cleanup()

invalid, invalid_folder = run_setup("Bad Name\n")
assert invalid.returncode != 0
assert not (invalid_folder / ".env").exists()
invalid._test_tempdir.cleanup()

# Verify that invalid pre-generation radii are rejected before Docker is invoked.
invalid_radius = subprocess.run(
    ["sh", str(pregen_script), "9999"],
    text=True,
    capture_output=True,
    check=False,
)
assert invalid_radius.returncode != 0
assert "128 to 512" in invalid_radius.stdout + invalid_radius.stderr

print("PASS: deployment wiring, Chromebook profile, Chunky configuration, and setup tests are consistent.")
