#!/usr/bin/env python3
import base64
import json
import os
import struct
import sys
import urllib.request
import urllib.error

def main():
    script_path = sys.argv[1] if len(sys.argv) > 1 else "script.txt"
    out_wav = sys.argv[2] if len(sys.argv) > 2 else "voiceover.wav"

    with open(script_path, "r", encoding="utf-8") as f:
        text = " ".join(line.strip() for line in f if line.strip())

    api_key = os.environ.get("GEMINI_TTS_API_KEY") or os.environ.get("GEMINI_API_KEY")
    if not api_key:
        print("ERROR: Neither GEMINI_TTS_API_KEY nor GEMINI_API_KEY is set", file=sys.stderr)
        sys.exit(1)

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key={api_key}"
    payload = {
        "contents": [{
            "parts": [{
                "text": (
                    "Read this comedic everyday Malaysian story with crisp, lively, "
                    "conversational pacing, clear pauses at punctuation, and upbeat storytelling energy:\n\n"
                    + text
                )
            }]
        }],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": "Sadaltager"
                    }
                }
            }
        }
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        print(f"HTTP {e.code}: {body[:500]}", file=sys.stderr)
        sys.exit(1)

    parts = data["candidates"][0]["content"]["parts"]
    audio_b64 = None
    mime_type = "audio/L16;rate=24000"
    for p in parts:
        if "inlineData" in p:
            audio_b64 = p["inlineData"]["data"]
            mime_type = p["inlineData"].get("mimeType", mime_type)
            break

    if not audio_b64:
        print("ERROR: No inlineData audio in response", file=sys.stderr)
        sys.exit(1)

    raw = base64.b64decode(audio_b64)
    if mime_type.startswith("audio/wav") or raw[:4] == b"RIFF":
        with open(out_wav, "wb") as f:
            f.write(raw)
    else:
        # Gemini TTS returns signed 16-bit little-endian PCM at 24000 Hz mono
        sample_rate = 24000
        for tok in mime_type.split(";"):
            if tok.strip().startswith("rate="):
                sample_rate = int(tok.strip().split("=")[1])
        num_channels = 1
        bits_per_sample = 16
        byte_rate = sample_rate * num_channels * bits_per_sample // 8
        block_align = num_channels * bits_per_sample // 8
        data_size = len(raw)
        header = struct.pack(
            "<4sI4s4sIHHIIHH4sI",
            b"RIFF", 36 + data_size, b"WAVE",
            b"fmt ", 16, 1, num_channels, sample_rate, byte_rate, block_align, bits_per_sample,
            b"data", data_size,
        )
        with open(out_wav, "wb") as f:
            f.write(header)
            f.write(raw)

    print(f"Wrote {out_wav} ({len(raw)} bytes, mime={mime_type})")

if __name__ == "__main__":
    main()
