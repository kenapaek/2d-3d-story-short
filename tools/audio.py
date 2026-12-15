#!/usr/bin/env python3
"""Synthesize sparse marimba/piano ostinato + timed SFX stems dynamically sized to voiceover.wav."""
import argparse
import os
import wave
import numpy as np

SR = 24000


def get_wav_duration_sr(path: str) -> tuple[float, int]:
    with wave.open(path, "rb") as wf:
        sr = wf.getframerate()
        n = wf.getnframes()
    return n / float(sr), sr


def save_wav(path: str, data: np.ndarray, sr: int = SR):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    clipped = np.clip(data, -0.99, 0.99)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def synth_music(duration: float, sr: int, hook_end_s: float = 5.67) -> np.ndarray:
    n_samples = int(np.ceil(duration * sr))
    out = np.zeros(n_samples, dtype=np.float32)
    beat_s = 60.0 / 112.0  # 112 BPM upbeat comedy marimba
    step_s = beat_s / 2.0
    # C major playful pentatonic-ish marimba ostinato
    pattern = [
        261.63, 329.63, 392.00, 440.00, 523.25, 440.00, 392.00, 329.63,
        293.66, 349.23, 440.00, 523.25, 493.88, 392.00, 329.63, 293.66,
    ]
    total_steps = int(duration / step_s)
    for i in range(total_steps):
        t0 = i * step_s
        if t0 < hook_end_s:
            continue  # Hold BGM silent during opening Hook
        idx0 = int(t0 * sr)
        dur = 0.26
        length = min(int(dur * sr), n_samples - idx0)
        if length <= 0:
            continue
        t = np.arange(length, dtype=np.float32) / sr
        freq = pattern[i % len(pattern)]
        env = np.exp(-t * 14.0) * (1.0 - np.exp(-t * 180.0))
        tone = (
            0.72 * np.sin(2 * np.pi * freq * t)
            + 0.22 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 24.0)
        )
        fade_in = min(1.0, max(0.0, (t0 - hook_end_s) / 1.2))
        out[idx0:idx0 + length] += 0.22 * fade_in * tone * env

        if i % 2 == 1:
            hlen = min(int(0.045 * sr), n_samples - idx0)
            rng = np.random.default_rng(1000 + i)
            noise = rng.normal(0, 1, hlen).astype(np.float32)
            hp = np.diff(noise, prepend=0)
            henv = np.exp(-np.arange(hlen, dtype=np.float32) / sr * 55.0)
            out[idx0:idx0 + hlen] += 0.03 * fade_in * hp * henv

    # Warm bass pulse
    bar_steps = 8
    for i in range(0, total_steps, bar_steps):
        t0 = i * step_s
        if t0 < hook_end_s:
            continue
        idx0 = int(t0 * sr)
        length = min(int(0.42 * sr), n_samples - idx0)
        if length <= 0:
            continue
        t = np.arange(length, dtype=np.float32) / sr
        bfreq = 65.41 if (i // bar_steps) % 2 == 0 else 73.42
        benv = np.exp(-t * 6.5) * (1.0 - np.exp(-t * 80.0))
        fade_in = min(1.0, max(0.0, (t0 - hook_end_s) / 1.2))
        out[idx0:idx0 + length] += 0.22 * fade_in * np.sin(2 * np.pi * bfreq * t) * benv

    return out


def add_ding(buf: np.ndarray, sr: int, t_s: float, freq=1046.5, dur=0.35, amp=0.34):
    idx0 = int(t_s * sr)
    length = min(int(dur * sr), len(buf) - idx0)
    if length <= 0 or idx0 < 0:
        return
    t = np.arange(length, dtype=np.float32) / sr
    env = np.exp(-t * 12.0) * (1.0 - np.exp(-t * 240.0))
    buf[idx0:idx0 + length] += amp * (
        0.75 * np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * freq * 2.0 * t)
    ) * env


def add_whoosh(buf: np.ndarray, sr: int, t_s: float, dur=0.25, amp=0.28):
    idx0 = int(t_s * sr)
    length = min(int(dur * sr), len(buf) - idx0)
    if length <= 0 or idx0 < 0:
        return
    t = np.arange(length, dtype=np.float32) / sr
    rng = np.random.default_rng(int(t_s * 100) + 7)
    noise = rng.normal(0, 1, length).astype(np.float32)
    env = np.sin(np.pi * t / dur) ** 1.5
    smooth = np.convolve(noise, np.ones(8) / 8.0, mode="same")
    buf[idx0:idx0 + length] += amp * smooth * env


def add_pop(buf: np.ndarray, sr: int, t_s: float, f0=300.0, f1=640.0, amp=0.34):
    idx0 = int(t_s * sr)
    dur = 0.11
    length = min(int(dur * sr), len(buf) - idx0)
    if length <= 0 or idx0 < 0:
        return
    t = np.arange(length, dtype=np.float32) / sr
    freq = f0 + (f1 - f0) * (t / dur)
    phase = 2 * np.pi * np.cumsum(freq) / sr
    env = np.exp(-t * 26.0) * (1.0 - np.exp(-t * 300.0))
    buf[idx0:idx0 + length] += amp * np.sin(phase) * env


def add_horn(buf: np.ndarray, sr: int, t_s: float, dur=0.32, amp=0.36):
    idx0 = int(t_s * sr)
    length = min(int(dur * sr), len(buf) - idx0)
    if length <= 0 or idx0 < 0:
        return
    t = np.arange(length, dtype=np.float32) / sr
    env = (1.0 - np.exp(-t * 140.0)) * np.minimum(1.0, (dur - t) / 0.04)
    # Dual-tone car horn (F4 + A4 minor-ish punch)
    sig = 0.55 * np.tanh(1.8 * np.sin(2 * np.pi * 349.23 * t)) + 0.45 * np.tanh(1.8 * np.sin(2 * np.pi * 440.0 * t))
    buf[idx0:idx0 + length] += amp * sig * env


def add_clang(buf: np.ndarray, sr: int, t_s: float, amp=0.34):
    idx0 = int(t_s * sr)
    dur = 0.36
    length = min(int(dur * sr), len(buf) - idx0)
    if length <= 0 or idx0 < 0:
        return
    t = np.arange(length, dtype=np.float32) / sr
    env = np.exp(-t * 12.0) * (1.0 - np.exp(-t * 400.0))
    sig = (np.sin(2 * np.pi * 780 * t) + 0.7 * np.sin(2 * np.pi * 1190 * t)) / 1.7
    buf[idx0:idx0 + length] += amp * sig * env


def synth_sfx(duration: float, sr: int) -> np.ndarray:
    n_samples = int(np.ceil(duration * sr))
    out = np.zeros(n_samples, dtype=np.float32)

    # 27 timed SFX hits locked to shot cuts, props, horns, footsteps, and reveals
    add_pop(out, sr, 1.60, 260, 560, 0.32)       # S1 handbrake click/pop
    add_whoosh(out, sr, 5.65, 0.24, 0.26)        # S1->S2 dissolve
    add_pop(out, sr, 7.10, 420, 740, 0.28)       # S2 receipt scribble
    add_ding(out, sr, 10.65, 1174.6, 0.3, 0.28)  # S3 5-min promise chime
    add_whoosh(out, sr, 14.08, 0.26, 0.26)       # S3->S4 street dissolve
    add_horn(out, sr, 16.5, 0.18, 0.22)          # S4 distant traffic beep
    add_pop(out, sr, 22.8, 320, 680, 0.30)       # S5 spots gap!
    add_whoosh(out, sr, 24.28, 0.24, 0.26)       # S5->S6 dissolve
    add_pop(out, sr, 25.8, 480, 240, 0.32)       # S6 handbrake drop thud
    add_whoosh(out, sr, 29.33, 0.25, 0.26)       # S6->S7 kopitiam dissolve
    add_clang(out, sr, 34.8, 0.28)               # S8 uncle cleaver chop 1
    add_clang(out, sr, 36.4, 0.28)               # S8 uncle cleaver chop 2
    add_whoosh(out, sr, 37.97, 0.22, 0.24)       # S8->S9 dissolve
    add_ding(out, sr, 39.2, 1396.9, 0.22, 0.32)  # S9 phone ring ping 1
    add_ding(out, sr, 39.65, 1396.9, 0.22, 0.32) # S9 phone ring ping 2
    add_horn(out, sr, 40.3, 0.36, 0.36)          # S9 car horn blast!
    add_whoosh(out, sr, 42.73, 0.22, 0.32)       # S9->S10 whip-pan
    add_horn(out, sr, 43.2, 0.35, 0.38)          # S10 sedan horn 1
    add_horn(out, sr, 44.1, 0.35, 0.38)          # S10 sedan horn 2
    add_whoosh(out, sr, 45.66, 0.24, 0.32)       # S10->S11 whip-pan
    add_whoosh(out, sr, 47.25, 0.22, 0.28)       # S11 drain leap
    add_pop(out, sr, 48.50, 340, 140, 0.36)      # S11 landing thud
    add_pop(out, sr, 51.50, 280, 480, 0.28)      # S12 flip-flop slap 1
    add_pop(out, sr, 53.15, 280, 480, 0.28)      # S12 flip-flop slap 2
    add_horn(out, sr, 53.9, 0.30, 0.34)          # S12 background horn
    add_whoosh(out, sr, 55.14, 0.25, 0.26)       # S12->S13 dissolve
    add_pop(out, sr, 55.33, 380, 160, 0.34)      # S13 skid stop
    add_pop(out, sr, 59.85, 220, 380, 0.26)      # S14 window whir pop
    add_whoosh(out, sr, 64.10, 0.20, 0.32)       # S14->S15 whip-pan
    add_clang(out, sr, 64.83, 0.36)              # S15 shock sting
    add_whoosh(out, sr, 68.64, 0.26, 0.26)       # S15->S16 dissolve
    add_pop(out, sr, 75.83, 360, 200, 0.30)      # S17 points at receipt
    add_whoosh(out, sr, 83.67, 0.24, 0.26)       # S18->S19 dissolve
    add_ding(out, sr, 84.0, 1567.98, 0.45, 0.34) # S19 Teh Ais x12 reveal chime
    add_pop(out, sr, 87.2, 320, 180, 0.30)       # S20 lunch bag handoff
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="voiceover.wav")
    args = ap.parse_args()

    duration, sr = get_wav_duration_sr(args.voice)
    save_wav("work/music.wav", synth_music(duration, sr), sr)
    save_wav("work/sfx.wav", synth_sfx(duration, sr), sr)
    print(f"Wrote work/music.wav and work/sfx.wav ({duration:.3f}s @ {sr} Hz)")
