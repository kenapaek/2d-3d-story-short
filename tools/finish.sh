#!/usr/bin/env bash
set -euo pipefail

AUDIO_PATH="${1:-assets/mix.m4a}"
OUT_MP4="${2:-out/tycho-brahe-short.mp4}"

mkdir -p "$(dirname "$OUT_MP4")"

CHUNK_COUNT=$(ls -1 out/chunk_*.mp4 2>/dev/null | wc -l | tr -d ' ')
if [ "$CHUNK_COUNT" -ne 15 ]; then
  echo "Expected 15 chunks in out/chunk_*.mp4, found $CHUNK_COUNT" >&2
  exit 1
fi

ls -1 out/chunk_*.mp4 | sort | sed "s|^out/|file '|" | sed "s|\$|'|" > out/concat.txt
ffmpeg -y -f concat -safe 0 -i out/concat.txt -c copy out/video_only.mp4
ffmpeg -y -i out/video_only.mp4 -i "$AUDIO_PATH" -c:v copy -c:a copy -shortest -movflags +faststart "$OUT_MP4"
echo "Finished: $OUT_MP4"
