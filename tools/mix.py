#!/usr/bin/env python3
"""Mix voiceover, music, and sfx stems to a master WAV with 50% gated RMS balancing and 4x oversampled limiting.

CLI:
  python3 tools/mix.py <voice_wav> <music_wav> <sfx_wav> <out_wav> [--music-db -6.0] [--sfx-db -6.5] [--ceil-dbtp -1.2]
"""
import argparse
import math
import os
import sys
import numpy as np
from scipy import ndimage, signal

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from dsp import SR, ns, st, dbg, read_wav, write_wav, integrated, true_peak, fades


def resample_to_sr(x: np.ndarray, src_sr: int, dst_sr: int = SR) -> np.ndarray:
    x = st(x)
    if src_sr == dst_sr:
        return x
    g = math.gcd(src_sr, dst_sr)
    up, down = dst_sr // g, src_sr // g
    return signal.resample_poly(x, up, down, axis=-1)


def fit_length(x: np.ndarray, n: int) -> np.ndarray:
    x = st(x)
    if x.shape[1] >= n:
        return x[:, :n]
    out = np.zeros((2, n), dtype=np.float64)
    out[:, :x.shape[1]] = x
    return out


def gated_rms_db(x: np.ndarray, win_s: float = 0.1, gate_pct: float = 50.0, floor_db: float = -60.0) -> float:
    """50% gated RMS in dBFS: mean square of the top (100 - gate_pct)% of active (> floor_db) 100ms blocks."""
    x = st(x)
    w = max(1, ns(win_s))
    n_blocks = x.shape[1] // w
    if n_blocks == 0:
        ms = float(np.mean(x ** 2))
        return 10.0 * np.log10(ms + 1e-24)
    trimmed = x[:, :n_blocks * w].reshape(2, n_blocks, w)
    block_ms = np.mean(trimmed ** 2, axis=(0, 2))
    block_db = 10.0 * np.log10(block_ms + 1e-24)
    active = block_ms[block_db > floor_db]
    if len(active) == 0:
        active = block_ms
    thresh = np.percentile(active, gate_pct)
    top = active[active >= thresh]
    return float(10.0 * np.log10(np.mean(top) + 1e-24))


def peak_db(x: np.ndarray) -> float:
    return float(20.0 * np.log10(np.max(np.abs(x)) + 1e-24))


def limiter(x: np.ndarray, ceil_db: float = -1.2, look: float = 0.003, rel: float = 0.08):
    """4x-oversampled peak detection, look-ahead min filter, release one-pole, centred smoothing."""
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1.0 - np.exp(-1.0 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1.0 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest")
    g3 = np.minimum(g3, 1.0)
    return x * g3[None, :], g3


def main():
    ap = argparse.ArgumentParser(description="Mix voiceover, music, and sfx stems.")
    ap.add_argument("voice_wav", help="Path to voiceover WAV")
    ap.add_argument("music_wav", help="Path to music WAV")
    ap.add_argument("sfx_wav", help="Path to sfx WAV")
    ap.add_argument("out_wav", help="Path to output mixed WAV")
    ap.add_argument("--music-db", type=float, default=-6.0, help="Music 50%% gated RMS relative to voice (dB)")
    ap.add_argument("--sfx-db", type=float, default=-6.5, help="Max SFX 50%% gated RMS relative to voice (dB)")
    ap.add_argument("--ceil-dbtp", type=float, default=-1.2, help="Limiter true-peak ceiling (dBTP)")
    args = ap.parse_args()

    v_raw, v_sr = read_wav(args.voice_wav)
    m_raw, m_sr = read_wav(args.music_wav)
    s_raw, s_sr = read_wav(args.sfx_wav)

    v = resample_to_sr(v_raw, v_sr, SR)
    n = v.shape[1]
    dur = n / SR
    m = fit_length(resample_to_sr(m_raw, m_sr, SR), n)
    s = fit_length(resample_to_sr(s_raw, s_sr, SR), n)

    v_rms = gated_rms_db(v)
    m_rms_raw = gated_rms_db(m)
    s_rms_raw = gated_rms_db(s)

    # Scale music to exact target dB vs voice (50% gated RMS)
    m = m * dbg((v_rms + args.music_db) - m_rms_raw)

    # Scale sfx to be at or below sfx_db vs voice (50% gated RMS)
    s = s * dbg((v_rms + args.sfx_db) - s_rms_raw)

    m_rms = gated_rms_db(m)
    s_rms = gated_rms_db(s)

    mix_raw = v + m + s
    y, g3 = limiter(mix_raw, ceil_db=args.ceil_dbtp)
    y = fades(y, 0.002, 0.03)

    os.makedirs(os.path.dirname(os.path.abspath(args.out_wav)), exist_ok=True)
    write_wav(args.out_wav, y, bits=24)

    mix_rms = gated_rms_db(y)
    max_gr = float(-20.0 * np.log10(g3.min() + 1e-12))

    print(f"Mixed master: {args.out_wav} ({dur:.3f} s, {n} samples @ {SR} Hz, 24-bit stereo)")
    print(f"  Voice : gated_rms={v_rms:.2f} dBFS | peak={peak_db(v):.2f} dBFS | lufs={integrated(v):.2f} LUFS")
    print(f"  Music : gated_rms={m_rms:.2f} dBFS ({m_rms - v_rms:+.2f} dB vs voice) | peak={peak_db(m):.2f} dBFS | lufs={integrated(m):.2f} LUFS")
    print(f"  SFX   : gated_rms={s_rms:.2f} dBFS ({s_rms - v_rms:+.2f} dB vs voice) | peak={peak_db(s):.2f} dBFS | lufs={integrated(s):.2f} LUFS")
    print(f"  Master: gated_rms={mix_rms:.2f} dBFS | peak={peak_db(y):.2f} dBFS | true_peak={true_peak(y):.2f} dBTP | lufs={integrated(y):.2f} LUFS | max_GR={max_gr:.2f} dB")


if __name__ == "__main__":
    main()
