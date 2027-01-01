#!/bin/bash
# Double-click this file on a Mac (Intel or Apple silicon) to make the social videos.
# It installs what it needs once, makes the videos, then opens the folder.
cd "$(dirname "$0")" || exit 1
echo "Momma Mindframe social video maker"
echo

# 1. Homebrew (the standard Mac tool installer)
for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do
  if [ -x "$b" ]; then eval "$("$b" shellenv)"; break; fi
done
if ! command -v brew >/dev/null 2>&1; then
  echo "This needs Homebrew, a free tool installer from brew.sh."
  read -r -p "Install Homebrew now? It may ask for your Mac password. (y/n) " ans
  if [ "$ans" != "y" ] && [ "$ans" != "Y" ]; then echo "Stopped. Nothing was installed."; exit 0; fi
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)" || { echo "Homebrew did not install."; exit 1; }
  for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do
    if [ -x "$b" ]; then eval "$("$b" shellenv)"; break; fi
  done
fi

# 2. ffmpeg and Python
command -v ffmpeg >/dev/null 2>&1 || brew install ffmpeg || { echo "Could not install ffmpeg."; exit 1; }
command -v python3 >/dev/null 2>&1 || brew install python || { echo "Could not install Python."; exit 1; }

# 3. Pillow, in its own folder so nothing else on your Mac changes
if [ ! -d .venv ]; then python3 -m venv .venv || { echo "Could not set up Python."; exit 1; }; fi
.venv/bin/python -m pip install --quiet --upgrade pillow || { echo "Could not install Pillow."; exit 1; }

# 4. Make the videos
echo "Making videos. This takes a few minutes."
.venv/bin/python make_videos.py || { echo "Something went wrong making the videos."; exit 1; }

echo
echo "Done. Opening the folder with your videos, captions and posting calendar."
open out
