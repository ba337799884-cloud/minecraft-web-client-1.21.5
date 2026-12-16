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
setup_script = ROOT / "scripts" / "setup.sh"

assert config.get("defaultProxy") == ":8080"
assert config.get("p2pRelayServer", "").startswith("wss://")
servers = config.get("promoteServers", [])
assert any(
    server.get("ip") == "minecraft:25565" and server.get("version") == "1.21.5"
    for server in servers
)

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
assert "sh scripts/setup.sh" in readme and "sh scripts/smoke-test.sh" in readme
assert setup_script.is_file()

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
    # Keep the temporary directory alive for the caller through a path attribute.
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

print("PASS: deployment wiring is consistent; setup accepts valid names, rejects invalid names, and creates a private .env.")
