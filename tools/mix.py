#!/usr/bin/env python3
"""Mix voiceover.wav + work/music.wav (-14 dB) + work/sfx.wav (-7.5 dB, peak-capped) -> work/mix.wav."""
import argparse
import wave
import numpy as np

SR = 24000


def read_wav(path: str) -> np.ndarray:
    with wave.open(path, "rb") as wf:
        sr = wf.getframerate()
        ch = wf.getnchannels()
        raw = wf.readframes(wf.getnframes())
    if sr != SR:
        raise RuntimeError(f"Expected {SR} Hz for {path}, got {sr}")
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    return x


def gated_rms(x: np.ndarray, floor_db: float = -40.0) -> float:
    win = int(SR * 0.05)
    frames = np.array([
        np.sqrt(np.mean(x[i:i + win] ** 2) + 1e-12)
        for i in range(0, max(1, len(x) - win), win)
    ])
    thresh = 10.0 ** (floor_db / 20.0)
    active = frames[frames > thresh]
    return float(np.sqrt(np.mean(active ** 2))) if len(active) else float(np.sqrt(np.mean(x ** 2) + 1e-12))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="voiceover.wav")
    ap.add_argument("--music", default="work/music.wav")
    ap.add_argument("--sfx", default="work/sfx.wav")
    ap.add_argument("--out", default="work/mix.wav")
    ap.add_argument("--music-db", type=float, default=-14.0)
    ap.add_argument("--sfx-db", type=float, default=-7.5)
    args = ap.parse_args()

    v = read_wav(args.voice)
    m = read_wav(args.music)
    s = read_wav(args.sfx)

    n = len(v)
    m = np.pad(m, (0, max(0, n - len(m))))[:n]
    s = np.pad(s, (0, max(0, n - len(s))))[:n]

    v_rms = gated_rms(v)
    m_rms = gated_rms(m) or 1e-6
    s_rms = gated_rms(s) or 1e-6

    m_gain = (v_rms * (10.0 ** (args.music_db / 20.0))) / m_rms
    s_gain = (v_rms * (10.0 ** (args.sfx_db / 20.0))) / s_rms

    # Cap SFX peaks ~4 dB below voice peak so no hit pokes out over narration
    v_peak = float(np.max(np.abs(v))) or 0.8
    s_scaled = np.clip(s * s_gain, -v_peak * 0.63, v_peak * 0.63)

    mix = v + m * m_gain + s_scaled

    # Linear gain to target -1.5 dBFS peak + soft safety limiter
    peak = float(np.max(np.abs(mix))) or 1.0
    target_peak = 10.0 ** (-1.5 / 20.0)
    if peak > target_peak:
        mix = mix * (target_peak / peak)
    mix = np.tanh(mix * 1.02) / np.tanh(1.02)

    pcm = (np.clip(mix, -0.99, 0.99) * 32767.0).astype(np.int16)
    with wave.open(args.out, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    print(
        f"Mixed {args.out}: voice_gRMS={20*np.log10(v_rms):.1f}dB, "
        f"music={args.music_db}dB, sfx={args.sfx_db}dB, peak={20*np.log10(np.max(np.abs(mix))):.2f}dB"
    )


if __name__ == "__main__":
    main()
