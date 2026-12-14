#!/usr/bin/env python3
"""Synthesize sparse marimba/electric-piano ostinato (108 BPM) + timed SFX stems for Tycho Brahe short."""
import math
import os
import wave
import numpy as np

SR = 24000
DURATION = 80.74
N = int(SR * DURATION)


def save_wav(path: str, data: np.ndarray):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    clipped = np.clip(data, -0.99, 0.99)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def synth_music() -> np.ndarray:
    out = np.zeros(N, dtype=np.float32)
    beat_s = 60.0 / 108.0  # 108 BPM
    step_s = beat_s / 2.0  # eighth notes
    # D minor playful-curious marimba pattern (Hz)
    pattern = [
        293.66, 349.23, 440.00, 349.23, 523.25, 440.00, 349.23, 329.63,
        293.66, 349.23, 440.00, 587.33, 523.25, 440.00, 392.00, 329.63,
    ]
    total_steps = int(DURATION / step_s)
    for i in range(total_steps):
        t0 = i * step_s
        idx0 = int(t0 * SR)
        dur = 0.28
        length = min(int(dur * SR), N - idx0)
        if length <= 0:
            continue
        t = np.arange(length, dtype=np.float32) / SR
        freq = pattern[i % len(pattern)]
        env = np.exp(-t * 14.0) * (1.0 - np.exp(-t * 180.0))
        tone = (
            0.7 * np.sin(2 * np.pi * freq * t)
            + 0.22 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 25.0)
        )
        out[idx0:idx0 + length] += 0.22 * tone * env

        # Soft brushed shaker on off-beats
        if i % 2 == 1:
            hlen = min(int(0.05 * SR), N - idx0)
            rng = np.random.default_rng(1000 + i)
            noise = rng.normal(0, 1, hlen).astype(np.float32)
            # simple high-pass diff
            hp = np.diff(noise, prepend=0)
            henv = np.exp(-np.arange(hlen, dtype=np.float32) / SR * 55.0)
            out[idx0:idx0 + hlen] += 0.035 * hp * henv

    # Warm low bass pulse on bar starts
    bar_steps = 8
    for i in range(0, total_steps, bar_steps):
        t0 = i * step_s
        idx0 = int(t0 * SR)
        length = min(int(0.45 * SR), N - idx0)
        if length <= 0:
            continue
        t = np.arange(length, dtype=np.float32) / SR
        bfreq = 73.42 if (i // bar_steps) % 2 == 0 else 87.31
        benv = np.exp(-t * 6.0) * (1.0 - np.exp(-t * 80.0))
        out[idx0:idx0 + length] += 0.24 * np.sin(2 * np.pi * bfreq * t) * benv

    return out


def add_ding(buf: np.ndarray, t_s: float, freq=1046.5, dur=0.35, amp=0.35):
    idx0 = int(t_s * SR)
    length = min(int(dur * SR), N - idx0)
    if length <= 0:
        return
    t = np.arange(length, dtype=np.float32) / SR
    env = np.exp(-t * 12.0) * (1.0 - np.exp(-t * 250.0))
    buf[idx0:idx0 + length] += amp * (
        0.75 * np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * freq * 2.0 * t)
    ) * env


def add_whoosh(buf: np.ndarray, t_s: float, dur=0.28, amp=0.28):
    idx0 = int(t_s * SR)
    length = min(int(dur * SR), N - idx0)
    if length <= 0:
        return
    t = np.arange(length, dtype=np.float32) / SR
    rng = np.random.default_rng(int(t_s * 100))
    noise = rng.normal(0, 1, length).astype(np.float32)
    env = np.sin(np.pi * t / dur) ** 1.5
    # smooth band
    smooth = np.convolve(noise, np.ones(8) / 8.0, mode="same")
    buf[idx0:idx0 + length] += amp * smooth * env


def add_clang(buf: np.ndarray, t_s: float, amp=0.38):
    idx0 = int(t_s * SR)
    dur = 0.42
    length = min(int(dur * SR), N - idx0)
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
    length = min(int(dur * SR), N - idx0)
    if length <= 0:
        return
    t = np.arange(length, dtype=np.float32) / SR
    freq = f0 + (f1 - f0) * (t / dur)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 26.0) * (1.0 - np.exp(-t * 300.0))
    buf[idx0:idx0 + length] += amp * np.sin(phase) * env


def synth_sfx() -> np.ndarray:
    out = np.zeros(N, dtype=np.float32)
    # 22 timed SFX cues aligned to shot cuts and key visual actions
    add_ding(out, 0.4, 1174.6, 0.35, 0.30)   # S1 brass glint
    add_whoosh(out, 5.75, 0.25, 0.26)        # S1->S2 dissolve
    add_pop(out, 8.2, 260, 480, 0.28)        # S2 scroll reveal
    add_whoosh(out, 12.1, 0.22, 0.28)        # S2->S3 alley
    add_clang(out, 14.0, 0.36)               # S3 sword clash 1
    add_clang(out, 15.8, 0.38)               # S3 sword clash 2
    add_pop(out, 17.25, 420, 160, 0.35)      # S4 nose thud
    add_whoosh(out, 21.2, 0.28, 0.28)        # S4->S5 morning dissolve
    add_pop(out, 24.15, 340, 760, 0.34)      # S5 brass nose snap on
    add_ding(out, 24.3, 1318.5, 0.32, 0.30)  # S5 sparkle
    add_whoosh(out, 29.05, 0.25, 0.32)       # S5->S6 whip-pan
    add_ding(out, 35.2, 783.99, 0.38, 0.32)  # S6b king gifts island chime
    add_whoosh(out, 39.6, 0.28, 0.26)        # S6->S7 dissolve
    add_pop(out, 43.5, 220, 440, 0.30)       # S7 beer mug / moose hiccup
    add_ding(out, 46.8, 987.77, 0.30, 0.26)  # S7 clock chime
    add_whoosh(out, 50.15, 0.22, 0.26)       # S7->S8 rooftop
    add_ding(out, 56.5, 1174.6, 0.35, 0.28)  # S8 star measurement chime
    add_whoosh(out, 62.73, 0.28, 0.28)       # S8->S9 dissolve
    add_pop(out, 66.65, 300, 620, 0.32)      # S9 pivot pop
    add_whoosh(out, 72.4, 0.25, 0.28)        # S9->S10 Kepler enters
    add_clang(out, 74.83, 0.34)              # S10 orrery flip sting
    add_ding(out, 75.0, 1567.98, 0.45, 0.32) # S10 ironic brass glint
    return out


if __name__ == "__main__":
    save_wav("work/music.wav", synth_music())
    save_wav("work/sfx.wav", synth_sfx())
    print("Wrote work/music.wav and work/sfx.wav")
