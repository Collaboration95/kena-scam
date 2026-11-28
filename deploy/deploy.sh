#!/usr/bin/env bash
# Redeploy to the Lightsail box (shared with Sollu): pulls main, rebuilds the container.
set -euo pipefail
HOST=${HOST:-ubuntu@18.138.63.240}
ssh "$HOST" 'cd ~/kena-scam && git pull --ff-only && docker compose up -d --build'
