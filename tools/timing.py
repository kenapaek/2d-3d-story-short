#!/usr/bin/env python3
"""Align script sentences to voiceover.wav silence/speech boundaries -> work/phrases.json."""
import argparse
import json
import math
import os
import re
import wave
import numpy as np


def split_sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [p.strip() for p in parts if p.strip()]


def detect_pauses(wav_path: str, min_silence_s: float = 0.22, db_thresh: float = -38.0):
    with wave.open(wav_path, "rb") as wf:
        sr = wf.getframerate()
        nch = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        nframes = wf.getnframes()
        raw = wf.readframes(nframes)
    dtype = np.int16 if sampwidth == 2 else np.int32
    audio = np.frombuffer(raw, dtype=dtype).astype(np.float32)
    if nch > 1:
        audio = audio.reshape(-1, nch).mean(axis=1)
    peak = np.max(np.abs(audio)) or 1.0
    audio = audio / peak
    duration = nframes / sr

    hop = int(sr * 0.01)  # 10ms
    rms = np.array([
        np.sqrt(np.mean(audio[i:i + hop] ** 2) + 1e-12)
        for i in range(0, len(audio), hop)
    ])
    db = 20.0 * np.log10(rms + 1e-9)
    silent = db < db_thresh

    pauses = []
    in_sil = False
    start_idx = 0
    for idx, is_s in enumerate(silent):
        if is_s and not in_sil:
            in_sil = True
            start_idx = idx
        elif not is_s and in_sil:
            in_sil = False
            dur = (idx - start_idx) * 0.01
            if dur >= min_silence_s and start_idx > 5:
                pauses.append(((start_idx + idx) * 0.5 * 0.01, dur))
    return duration, pauses


def align_sentences(sentences: list[str], duration: float, pauses: list[tuple[float, float]]):
    # Find speech start & end
    total_chars = sum(max(1, len(re.sub(r"\W+", "", s))) for s in sentences)
    # Use cumulative character proportions to snap to nearest detected pause if within 1.5s
    cum_fracs = []
    acc = 0
    for s in sentences[:-1]:
        acc += max(1, len(re.sub(r"\W+", "", s)))
        cum_fracs.append(acc / total_chars)

    boundaries = [0.0]
    used_pauses = set()
    for frac in cum_fracs:
        est = frac * duration
        best_t = est
        best_dist = 1.6
        best_i = -1
        for i, (pt, pdur) in enumerate(pauses):
            if i in used_pauses or pt <= boundaries[-1] + 0.5:
                continue
            d = abs(pt - est) - min(0.3, pdur * 0.4)
            if d < best_dist:
                best_dist = d
                best_t = pt
                best_i = i
        if best_i >= 0:
            used_pauses.add(best_i)
        boundaries.append(round(best_t, 3))
    boundaries.append(round(duration, 3))

    fps = 30
    total_frames = math.ceil(duration * fps)
    phrases = []
    for i, s in enumerate(sentences):
        t0 = boundaries[i]
        t1 = boundaries[i + 1]
        f0 = round(t0 * fps)
        f1 = total_frames if i == len(sentences) - 1 else round(t1 * fps)
        phrases.append({
            "index": i,
            "text": s,
            "start_s": t0,
            "end_s": t1,
            "start_frame": f0,
            "end_frame": f1,
            "words": len(s.split()),
        })
    return total_frames, phrases


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("wav")
    ap.add_argument("script")
    ap.add_argument("--out", default="work")
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)
    with open(args.script, "r") as f:
        text = f.read()
    sentences = split_sentences(text)
    duration, pauses = detect_pauses(args.wav)
    total_frames, phrases = align_sentences(sentences, duration, pauses)

    out_path = os.path.join(args.out, "phrases.json")
    with open(out_path, "w") as f:
        json.dump({
            "duration_seconds": round(duration, 6),
            "fps": 30,
            "total_frames": total_frames,
            "detected_pauses": len(pauses),
            "phrases": phrases,
        }, f, indent=2)
    print(f"Wrote {out_path}: {len(phrases)} phrases, {duration:.3f}s, {total_frames} frames")


if __name__ == "__main__":
    main()
