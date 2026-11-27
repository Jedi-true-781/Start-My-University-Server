#!/usr/bin/env bash
# Starts the Paper server. Run from the project root: ./start.sh
#
# Before this works you need server/paper.jar - see SETUP_GUIDE.md
# Phase 1, or run scripts/download-paper.sh.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$SCRIPT_DIR/server"
JAR_FILE="$SERVER_DIR/paper.jar"

if [ ! -f "$JAR_FILE" ]; then
  echo "server/paper.jar not found."
  echo "Run: scripts/download-paper.sh   (or download it by hand - see SETUP_GUIDE.md Phase 1)"
  exit 1
fi

if [ ! -f "$SERVER_DIR/eula.txt" ]; then
  echo "server/eula.txt not found."
  echo "Copy server/eula.txt.template to server/eula.txt, read the EULA link inside it,"
  echo "and change eula=false to eula=true yourself if you agree. The server will not"
  echo "start without this - that's Mojang's rule, not this script's."
  exit 1
fi

cd "$SERVER_DIR"

# -Xms/-Xmx: starting memory / max memory. 2G is a reasonable default for
# a small server; raise -Xmx if you have more RAM and more players.
# Remove --nogui if you want the server's graphical console window.
exec java -Xms1G -Xmx2G -jar paper.jar --nogui
