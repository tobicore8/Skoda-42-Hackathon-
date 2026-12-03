#!/bin/sh
# Regenerates the placeholder media in src/web/public/media (macOS: needs `say`, `afconvert`, ffmpeg and Pillow, e.g. brew install ffmpeg; pip install pillow).
# The podcast is a system text-to-speech clip, the video is plain title cards. No third-party material.
set -e
dir=src/web/public/media
mkdir -p "$dir"
tmp=$(mktemp -d)

say -v Samantha -o "$tmp/podcast.aiff" "Ask your team what they need from you before you tell them what you need from them. In your first week, listen more than you talk."
afconvert -f m4af -d aac -b 48000 "$tmp/podcast.aiff" "$dir/sample-podcast.m4a"

# Title cards are drawn with Python Pillow (pip install pillow), so ffmpeg does not need the drawtext filter.
python3 - "$tmp" <<'PY'
import sys
from PIL import Image, ImageDraw, ImageFont
cards = ["Start every shift with safety", "Name one risk of the day", "Check protective equipment", "Ask if anything is unclear"]
font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 36)
for i, text in enumerate(cards, 1):
    img = Image.new("RGB", (640, 360), "#0E3A2F")  # Emerald Green
    draw = ImageDraw.Draw(img)
    w = draw.textlength(text, font=font)
    draw.text(((640 - w) / 2, 160), text, font=font, fill="#78FAAE")  # Electric Green
    img.save(f"{sys.argv[1]}/card{i}.png")
PY
# Each card is shown for 2 seconds.
ffmpeg -y -loglevel error -framerate 1/2 -i "$tmp/card%d.png" -vf "fps=10,format=yuv420p" \
  -c:v libx264 -movflags +faststart "$dir/sample-video.mp4"

rm -rf "$tmp"
ls -l "$dir"
