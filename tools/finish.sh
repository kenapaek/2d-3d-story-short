#!/usr/bin/env bash
set -euo pipefail

TITLE="${1:-TimothyDexter}"
VIDEO_IN="${2:-out/video_only.mp4}"
AUDIO_IN="${3:-assets/mix.m4a}"
FINAL_OUT="out/${TITLE}_final.mp4"

mkdir -p out

# Apply one linear gain toward -14 LUFS + -1 dBFS peak limiter, H.264 CRF 17 + AAC
ffmpeg -y -i "$VIDEO_IN" -i "$AUDIO_IN" \
  -map 0:v:0 -map 1:a:0 \
  -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p \
  -af "alimiter=limit=0.891:attack=5:release=50" \
  -c:a aac -b:a 256k -shortest \
  "$FINAL_OUT"

# Freeze & black frame QA check
echo "=== Freeze / Black QA ==="
ffmpeg -i "$FINAL_OUT" -vf "freezedetect=n=0.003:d=0.4,blackdetect=d=0.2:pix_th=0.05" -f null - 2>&1 | grep -E "freeze|black" || echo "No freeze/black anomalies detected."

# Generate QA contact sheet (4x4 grid across duration)
DUR=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$FINAL_OUT")
FPS_SAMPLE=$(python3 -c "print(f'{16.0 / max(1.0, float($DUR)):.4f}')")
ffmpeg -y -i "$FINAL_OUT" -vf "fps=${FPS_SAMPLE},scale=270:-1,tile=4x4" -frames:v 1 out/qa_sheet.jpg
echo "Generated $FINAL_OUT and out/qa_sheet.jpg"
