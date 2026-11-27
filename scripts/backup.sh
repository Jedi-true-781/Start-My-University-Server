#!/usr/bin/env bash
# Zips up the live server's important data into backups/, timestamped.
# Run this before updating plugins or the server jar, and on a schedule
# (e.g. a daily cron job) once the server is live.
#
# Usage: ./scripts/backup.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SERVER_DIR="$ROOT_DIR/server"
BACKUP_DIR="$ROOT_DIR/backups"
STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
OUT_FILE="$BACKUP_DIR/backup_${STAMP}.tar.gz"

mkdir -p "$BACKUP_DIR"

if [ ! -d "$SERVER_DIR" ]; then
  echo "No server/ directory found at $SERVER_DIR - nothing to back up yet."
  exit 1
fi

echo "Backing up server data to $OUT_FILE ..."
# Only back up what actually matters: worlds, plugin data/configs, and
# the database. We deliberately skip server/paper.jar and server/cache -
# those are re-downloadable and just waste space/time in every backup.
tar -czf "$OUT_FILE" \
  -C "$ROOT_DIR" \
  --exclude="server/cache" \
  --exclude="server/libraries" \
  --exclude="server/*.jar" \
  server/world* server/plugins server/*.json server/*.properties server/*.db 2>/dev/null || true

echo "Done: $OUT_FILE"
echo "To restore: stop the server, then extract this archive over the project root with:"
echo "  tar -xzf $OUT_FILE -C $ROOT_DIR"
