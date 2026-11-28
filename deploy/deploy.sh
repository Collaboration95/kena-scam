#!/usr/bin/env bash
# Redeploy to the Lightsail box (instance kena-scam): pulls main, rebuilds the container.
set -euo pipefail
HOST=${HOST:-ubuntu@52.74.230.253}
ssh "$HOST" 'cd ~/kena-scam && git pull --ff-only && docker compose up -d --build'
