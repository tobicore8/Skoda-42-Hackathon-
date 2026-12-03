#!/bin/sh
# Regenerates the placeholder media in src/web/public/media (macOS: needs `say`, `afconvert` and ffmpeg, e.g. brew install ffmpeg).
# The podcast is a system text-to-speech clip, the video is plain title cards. No third-party material.
set -e
dir=src/web/public/media
mkdir -p "$dir"
tmp=$(mktemp -d)

say -v Samantha -o "$tmp/podcast.aiff" "Ask your team what they need from you before you tell them what you need from them. In your first week, listen more than you talk."
afconvert -f m4af -d aac -b 48000 "$tmp/podcast.aiff" "$dir/sample-podcast.m4a"

font=/System/Library/Fonts/Helvetica.ttc
card() { # start end text
  printf "drawtext=fontfile=%s:text='%s':fontcolor=0x78FAAE:fontsize=36:x=(w-text_w)/2:y=(h-text_h)/2:enable='between(t,%s,%s)'" "$font" "$3" "$1" "$2"
}
ffmpeg -y -loglevel error -f lavfi -i "color=c=0x0E3A2F:s=640x360:r=10:d=8" \
  -vf "$(card 0 2 'Start every shift with safety'),$(card 2 4 'Name one risk of the day'),$(card 4 6 'Check protective equipment'),$(card 6 8 'Ask if anything is unclear')" \
  -c:v libx264 -pix_fmt yuv420p -movflags +faststart "$dir/sample-video.mp4"

rm -rf "$tmp"
ls -l "$dir"
