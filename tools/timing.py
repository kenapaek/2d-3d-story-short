#!/usr/bin/env python3
"""Align script phrases to voiceover.wav using ffmpeg silencedetect + DP."""
import argparse
import json
import math
import re
import subprocess
from pathlib import Path


def ffprobe_duration(wav_path: str) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            wav_path,
        ],
        text=True,
    ).strip()
    return float(out)


def detect_speech_segments(wav_path: str, total_dur: float, noise_db: float = -35.0, min_sil: float = 0.14):
    cmd = [
        "ffmpeg",
        "-i",
        wav_path,
        "-af",
        f"silencedetect=noise={noise_db}dB:d={min_sil}",
        "-f",
        "null",
        "-",
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    silences = []
    cur_start = None
    for line in res.stderr.splitlines():
        m1 = re.search(r"silence_start:\s*([0-9.]+)", line)
        if m1:
            cur_start = float(m1.group(1))
        m2 = re.search(r"silence_end:\s*([0-9.]+)", line)
        if m2 and cur_start is not None:
            silences.append((cur_start, float(m2.group(1))))
            cur_start = None
    if cur_start is not None:
        silences.append((cur_start, total_dur))

    speech = []
    pos = 0.0
    for s_start, s_end in silences:
        if s_start > pos + 0.05:
            speech.append((pos, s_start))
        pos = max(pos, s_end)
    if total_dur > pos + 0.05:
        speech.append((pos, total_dur))
    return speech, silences


def count_syllables(text: str) -> int:
    # Malay / English heuristic: vowel groups
    words = re.findall(r"[A-Za-zÀ-ÿ0-9]+", text.lower())
    total = 0
    for w in words:
        groups = re.findall(r"[aeiouy]+", w)
        total += max(1, len(groups))
    return max(1, total)


def split_phrases(script_text: str):
    lines = [ln.strip() for ln in script_text.splitlines() if ln.strip()]
    phrases = []
    for ln in lines:
        # Split on sentence-ending or strong clause punctuation while keeping punctuation
        parts = re.split(r"(?<=[.!?])\s+|(?<=,)\s+(?=[A-Z])", ln)
        for p in parts:
            p = p.strip()
            if p:
                phrases.append(p)
    return phrases


def align_phrases(phrases, speech_segs, total_dur):
    if not speech_segs:
        speech_segs = [(0.0, total_dur)]

    total_speech_dur = sum(e - s for s, e in speech_segs)
    syls = [count_syllables(p) for p in phrases]
    total_syls = sum(syls)
    rate = total_speech_dur / max(1, total_syls)

    # Map each phrase proportionally into the speech timeline, snapping boundaries to segment edges when close
    cum_speech = []
    acc = 0.0
    for s, e in speech_segs:
        cum_speech.append((s, e, acc, acc + (e - s)))
        acc += e - s

    def speech_time_to_real(t_speech: float) -> float:
        for s, e, a0, a1 in cum_speech:
            if t_speech <= a1 + 1e-6:
                return s + max(0.0, t_speech - a0)
        return cum_speech[-1][1]

    out = []
    cur_s = 0.0
    for i, (p, sy) in enumerate(zip(phrases, syls)):
        dur_s = sy * rate
        t0 = speech_time_to_real(cur_s)
        cur_s += dur_s
        t1 = speech_time_to_real(cur_s) if i < len(phrases) - 1 else speech_segs[-1][1]
        # Snap t0 to segment start if within 0.25s
        for s, e, _, _ in cum_speech:
            if abs(t0 - s) < 0.22:
                t0 = s
                break
        f0 = int(round(t0 * 30))
        f1 = int(round(t1 * 30))
        out.append({
            "index": i,
            "text": p,
            "syllables": sy,
            "start": round(t0, 3),
            "end": round(t1, 3),
            "start_frame": f0,
            "end_frame": max(f0 + 1, f1),
        })
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("script")
    ap.add_argument("--out", default="work")
    args = ap.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    dur = ffprobe_duration(args.audio)
    total_frames = math.ceil(dur * 30.0)
    script_text = Path(args.script).read_text(encoding="utf-8")
    phrases = split_phrases(script_text)
    speech_segs, silences = detect_speech_segments(args.audio, dur)
    aligned = align_phrases(phrases, speech_segs, dur)

    payload = {
        "duration_seconds": round(dur, 4),
        "fps": 30,
        "total_frames": total_frames,
        "speech_segments": [[round(s, 3), round(e, 3)] for s, e in speech_segs],
        "phrases": aligned,
    }
    (out_dir / "phrases.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Duration: {dur:.3f}s | Total frames: {total_frames} | Speech segs: {len(speech_segs)} | Phrases: {len(aligned)}")
    for item in aligned:
        print(f"  [{item['start_frame']:4d}-{item['end_frame']:4d}] ({item['start']:5.2f}s-{item['end']:5.2f}s) {item['text']}")


if __name__ == "__main__":
    main()
