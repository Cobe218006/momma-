#!/bin/bash
# Double-click this file on a Mac (Intel or Apple silicon) to make the social videos.
# If macOS blocks it: right-click the file, choose Open, then choose Open again.
#
# It does NOT need Homebrew. It uses the Python 3 already on your Mac and installs two
# small packages (Pillow and a bundled ffmpeg) into a private folder named .venv inside
# this folder. Nothing else on your Mac is changed. Delete .venv to undo everything.
cd "$(dirname "$0")" || exit 1
echo "Momma Mindframe social video maker"
echo

ARCH="$(uname -m)"; OSV="$(sw_vers -productVersion 2>/dev/null || echo unknown)"
echo "Mac type: $ARCH   macOS: $OSV"
case "$ARCH" in
  x86_64) echo "Intel Mac detected." ;;
  arm64)  echo "Apple silicon Mac detected." ;;
  *)      echo "Unrecognized processor ($ARCH). This may not work." ;;
esac
MAJOR="${OSV%%.*}"; MINOR="$(echo "$OSV" | cut -d. -f2)"
if [ "$MAJOR" = "10" ] && [ "${MINOR:-0}" -lt 13 ] 2>/dev/null; then
  echo "macOS $OSV is older than 10.13. The video tools this needs may not install."
  echo "You can run the videos on GitHub instead: Actions, Make social videos, Run workflow."
fi

# 1. Python 3 (needs 3.8 or newer)
PY="$(command -v python3)"
if [ -z "$PY" ] || ! "$PY" -c 'import sys; sys.exit(0 if sys.version_info >= (3,8) else 1)' 2>/dev/null; then
  echo
  echo "Python 3.8 or newer was not found."
  echo "Fix: open Terminal, type  xcode-select --install  and press Return (free, from Apple),"
  echo "or install Python from https://www.python.org/downloads/macos/ . Then double-click this file again."
  exit 1
fi
echo "Using $("$PY" --version 2>&1)"

# 2. Private folder with Pillow and ffmpeg (skipped if ffmpeg is already on your Mac)
if [ ! -d .venv ]; then "$PY" -m venv .venv || { echo "Could not set up the private Python folder."; exit 1; }; fi
PKGS="pillow"
command -v ffmpeg >/dev/null 2>&1 || PKGS="$PKGS imageio-ffmpeg"
echo "Installing: $PKGS (only into .venv)"
.venv/bin/python -m pip install --quiet --upgrade pip >/dev/null 2>&1
.venv/bin/python -m pip install --quiet --upgrade $PKGS || {
  echo "Could not install $PKGS. Check your internet connection, then try again."
  echo "If it keeps failing on an old Mac, use GitHub instead: Actions, Make social videos, Run workflow."
  exit 1; }

# 3. Make the videos
echo "Making videos. This takes a few minutes."
.venv/bin/python make_videos.py || { echo "Something went wrong. See the messages above and out/status.json."; exit 1; }

echo
echo "Done. Opening the folder. These videos are drafts: Antoinnette approves each one before anything is posted."
open out
