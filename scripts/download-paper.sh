#!/usr/bin/env bash
# Downloads the latest Paper server jar for a given Minecraft version into
# server/paper.jar, using PaperMC's own "Fill" download API.
#
# IMPORTANT HONESTY NOTE: this script was written in a sandboxed
# environment that could not reach papermc.io, so the exact API response
# shape below (field names like "downloads") is best-effort from public
# documentation/search results, NOT something that was actually run and
# verified here. If it fails, don't panic - the fallback instructions
# below (and in SETUP_GUIDE.md) tell you how to do it by hand in under a
# minute from https://papermc.io/downloads/paper.
#
# Usage:
#   ./scripts/download-paper.sh [minecraft-version]
#   ./scripts/download-paper.sh 26.3

set -euo pipefail

MC_VERSION="${1:-26.3}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$SCRIPT_DIR/../server"
OUT_FILE="$SERVER_DIR/paper.jar"

if ! command -v jq >/dev/null 2>&1; then
  echo "This script needs 'jq' to parse the API response."
  echo "Install it first, e.g.:"
  echo "  Ubuntu/Debian: sudo apt-get install -y jq"
  echo "  macOS (Homebrew): brew install jq"
  echo "Or just download manually - see the FALLBACK section below."
  exit 1
fi

echo "Looking up the latest Paper build for Minecraft $MC_VERSION..."
BUILDS_JSON="$(curl -fsSL "https://fill.papermc.io/v3/projects/paper/versions/${MC_VERSION}/builds")"

# Take the last (newest) build in the list and find a download entry that
# looks like the server jar (the "application"/"server" artifact, not a
# javadoc/sources jar).
DOWNLOAD_URL="$(echo "$BUILDS_JSON" | jq -r '
  [.[]][-1] as $build |
  $build.downloads
  | to_entries
  | map(select(.key | test("server|application"; "i")))
  | if length > 0 then .[0].value.url else (.[0].value.url // "") end
')"

if [ -z "$DOWNLOAD_URL" ] || [ "$DOWNLOAD_URL" = "null" ]; then
  echo "Could not automatically find a download URL in the API response."
  echo "FALLBACK (always works):"
  echo "  1. Open https://papermc.io/downloads/paper in your browser."
  echo "  2. Select Minecraft version $MC_VERSION."
  echo "  3. Click Download, save the file as: $OUT_FILE"
  exit 1
fi

echo "Downloading: $DOWNLOAD_URL"
mkdir -p "$SERVER_DIR"
curl -fSL "$DOWNLOAD_URL" -o "$OUT_FILE"
echo "Saved to $OUT_FILE"
echo "Next: cd server && java -jar paper.jar --nogui   (or run ./start.sh from the project root)"
