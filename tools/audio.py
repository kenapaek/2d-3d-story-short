#!/usr/bin/env python3
"""Synthesize sparse marimba/electric-piano ostinato (108 BPM) + timed SFX stems for Tycho Brahe short."""
import argparse
import os
import wave
import numpy as np

SR = 24000


def get_voice_duration(voice_path: str, fallback: float = 80.74) -> float:
    if os.path.exists(voice_path):
        with wave.open(voice_path, "rb") as wf:
            return wf.getnframes() / float(wf.getframerate())
    return fallback


def save_wav(path: str, data: np.ndarray):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    clipped = np.clip(data, -0.99, 0.99)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def synth_music(duration_s: float) -> np.ndarray:
    n_samples = int(SR * duration_s)
    out = np.zeros(n_samples, dtype=np.float32)
    beat_s = 60.0 / 108.0
    step_s = beat_s / 2.0
    pattern = [
        293.66, 349.23, 440.00, 349.23, 523.25, 440.00, 349.23, 329.63,
        293.66, 349.23, 440.00, 587.33, 523.25, 440.00, 392.00, 329.63,
    ]
    total_steps = int(duration_s / step_s)
    hook_end_s = 5.775  # Hold music silent during 0..5.77s Hook

    for i in range(total_steps):
        t0 = i * step_s
        if t0 < hook_end_s:
            continue
        fade_in = min(1.0, (t0 - hook_end_s) / 0.45)
        idx0 = int(t0 * SR)
        dur = 0.28
        length = min(int(dur * SR), n_samples - idx0)
        if length <= 0:
            continue
        t = np.arange(length, dtype=np.float32) / SR
        freq = pattern[i % len(pattern)]
        env = np.exp(-t * 14.0) * (1.0 - np.exp(-t * 180.0))
        tone = (
            0.7 * np.sin(2 * np.pi * freq * t)
            + 0.22 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 25.0)
        )
        out[idx0:idx0 + length] += 0.22 * fade_in * tone * env

        if i % 2 == 1:
            hlen = min(int(0.05 * SR), n_samples - idx0)
            rng = np.random.default_rng(1000 + i)
            noise = rng.normal(0, 1, hlen).astype(np.float32)
            hp = np.diff(noise, prepend=0)
            henv = np.exp(-np.arange(hlen, dtype=np.float32) / SR * 55.0)
            out[idx0:idx0 + hlen] += 0.035 * fade_in * hp * henv

    bar_steps = 8
    for i in range(0, total_steps, bar_steps):
        t0 = i * step_s
        if t0 < hook_end_s:
            continue
        fade_in = min(1.0, (t0 - hook_end_s) / 0.45)
        idx0 = int(t0 * SR)
        length = min(int(0.45 * SR), n_samples - idx0)
        if length <= 0:
            continue
        t = np.arange(length, dtype=np.float32) / SR
        bfreq = 73.42 if (i // bar_steps) % 2 == 0 else 87.31
        benv = np.exp(-t * 6.0) * (1.0 - np.exp(-t * 80.0))
        out[idx0:idx0 + length] += 0.24 * fade_in * np.sin(2 * np.pi * bfreq * t) * benv

    return out


def add_ding(buf: np.ndarray, t_s: float, freq=1046.5, dur=0.35, amp=0.35):
    idx0 = int(t_s * SR)
    length = min(int(dur * SR), len(buf) - idx0)
    if length <= 0:
        return
    t = np.arange(length, dtype=np.float32) / SR
    env = np.exp(-t * 12.0) * (1.0 - np.exp(-t * 250.0))
    buf[idx0:idx0 + length] += amp * (
        0.75 * np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * freq * 2.0 * t)
    ) * env


def add_whoosh(buf: np.ndarray, t_s: float, dur=0.28, amp=0.28):
    idx0 = int(t_s * SR)
    length = min(int(dur * SR), len(buf) - idx0)
    if length <= 0:
        return
    t = np.arange(length, dtype=np.float32) / SR
    rng = np.random.default_rng(int(t_s * 100))
    noise = rng.normal(0, 1, length).astype(np.float32)
    env = np.sin(np.pi * t / dur) ** 1.5
    smooth = np.convolve(noise, np.ones(8) / 8.0, mode="same")
    buf[idx0:idx0 + length] += amp * smooth * env


def add_clang(buf: np.ndarray, t_s: float, amp=0.38):
    idx0 = int(t_s * SR)
    dur = 0.42
    length = min(int(dur * SR), len(buf) - idx0)
    if length <= 0:
        return
    t = np.arange(length, dtype=np.float32) / SR
    env = np.exp(-t * 11.0) * (1.0 - np.exp(-t * 400.0))
    sig = (
        np.sin(2 * np.pi * 880 * t)
        + 0.8 * np.sin(2 * np.pi * 1340 * t)
        + 0.6 * np.sin(2 * np.pi * 2170 * t)
    ) / 2.4
    buf[idx0:idx0 + length] += amp * sig * env


def add_pop(buf: np.ndarray, t_s: float, f0=320.0, f1=680.0, amp=0.36):
    idx0 = int(t_s * SR)
    dur = 0.12
    length = min(int(dur * SR), len(buf) - idx0)
    if length <= 0:
        return
    t = np.arange(length, dtype=np.float32) / SR
    freq = f0 + (f1 - f0) * (t / dur)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 26.0) * (1.0 - np.exp(-t * 300.0))
    buf[idx0:idx0 + length] += amp * np.sin(phase) * env


def synth_sfx(duration_s: float) -> np.ndarray:
    out = np.zeros(int(SR * duration_s), dtype=np.float32)
    # 23 SFX cues locked to exact 21-shot cuts and physical beats
    add_ding(out, 0.40, 1174.6, 0.35, 0.30)   # S1 brass glint
    add_whoosh(out, 5.77, 0.25, 0.26)        # S1->S2 dissolve
    add_pop(out, 8.95, 280, 520, 0.28)       # S2->S3 tight cut
    add_whoosh(out, 12.10, 0.22, 0.28)       # S3->S4 alley
    add_clang(out, 15.27, 0.36)              # S5 sword clash 1 (f458)
    add_clang(out, 16.40, 0.38)              # S5 sword clash 2 (f492)
    add_pop(out, 17.20, 420, 150, 0.36)      # S6 impact + dust puff (f516)
    add_whoosh(out, 21.20, 0.28, 0.28)       # S6->S7 morning dissolve
    add_pop(out, 23.73, 280, 520, 0.26)      # S7->S8 vanity cut
    add_pop(out, 26.50, 340, 760, 0.34)      # S8 brass nose snap (f795)
    add_ding(out, 26.62, 1318.5, 0.32, 0.30) # S8 sparkle
    add_whoosh(out, 29.07, 0.25, 0.32)       # S8->S9 whip-pan (f872)
    add_whoosh(out, 35.20, 0.25, 0.32)       # S10->S11 whip-pan (f1056)
    add_ding(out, 37.50, 783.99, 0.38, 0.32) # S11 king gifts island (f1125)
    add_whoosh(out, 39.63, 0.28, 0.26)       # S11->S12 banquet dissolve
    add_pop(out, 45.83, 220, 460, 0.32)      # S13 moose drink gulp (f1375)
    add_pop(out, 50.13, 300, 540, 0.28)      # S14->S15 peek pop (f1504)
    add_whoosh(out, 52.70, 0.22, 0.26)       # S15->S16 guessing (f1581)
    add_whoosh(out, 55.67, 0.22, 0.26)       # S16->S17 rooftop (f1670)
    add_ding(out, 58.00, 1174.6, 0.35, 0.28) # S17 quadrant star chime (f1740)
    add_whoosh(out, 62.73, 0.28, 0.28)       # S17->S18 chamber dissolve
    add_whoosh(out, 66.67, 0.24, 0.30)       # S18->S19 twist whip-pan (f2000)
    add_clang(out, 74.83, 0.34)              # S21 orrery flip sting (f2245)
    add_ding(out, 75.50, 1567.98, 0.45, 0.32)# S21 revelation chime (f2265)
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="work/voiceover.wav")
    args = ap.parse_args()
    dur_s = get_voice_duration(args.voice)
    save_wav("work/music.wav", synth_music(dur_s))
    save_wav("work/sfx.wav", synth_sfx(dur_s))
    print(f"Wrote work/music.wav and work/sfx.wav ({dur_s:.2f}s)")
