#!/usr/bin/env python3
"""Static checks for the browser-client + Paper deployment bundle."""
from __future__ import annotations
import json
import re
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
servers = config.get("promoteServers", [])
assert any(s.get("ip") == "minecraft:25565" and s.get("version") == "1.21.5" for s in servers)

services = compose["services"]
assert {"web", "minecraft"}.issubset(services)
assert services["web"].get("depends_on", {}).get("minecraft", {}).get("condition") == "service_healthy"
assert services["minecraft"].get("image") == "itzg/minecraft-server:java21"
mc_env = services["minecraft"].get("environment", {})
assert str(mc_env.get("VERSION")) == "1.21.5"
assert str(mc_env.get("TYPE")).upper() == "PAPER"
assert str(mc_env.get("ONLINE_MODE")).upper() == "TRUE"
assert str(mc_env.get("ENABLE_WHITELIST")).lower() == "true"
assert any("data/minecraft-1.21.5:/data" in str(v) for v in services["minecraft"].get("volumes", []))

commit = re.search(r"ARG CLIENT_REF=([0-9a-f]{40})", dockerfile)
assert commit
assert "CLIENT_REF: ${CLIENT_REF:-" + commit.group(1) + "}" in (ROOT / "docker-compose.yml").read_text()
assert "CLIENT_REF=" + commit.group(1) in env_example
assert "Paper health checks" in readme
print("PASS: deployment wiring and pinned versions are consistent.")
