#!/usr/bin/env bash
set -euo pipefail

AUDIO_PATH="${1:-assets/mix.m4a}"
OUT_MP4="${2:-out/tycho-brahe-short.mp4}"

mkdir -p "$(dirname "$OUT_MP4")"

ls -1 out/chunk_*.mp4 | sort -V | sed "s|^|file '../|" | sed "s|\$|'|" > out/concat.txt
ffmpeg -y -f concat -safe 0 -i out/concat.txt -c copy out/video_only.mp4
ffmpeg -y -i out/video_only.mp4 -i "$AUDIO_PATH" -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT_MP4"
echo "Finished: $OUT_MP4"
