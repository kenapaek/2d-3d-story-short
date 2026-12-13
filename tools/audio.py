#!/usr/bin/env python3
"""Synthesize music.wav and sfx.wav for the Timothy Dexter 3D cartoon short (99.670 s, 2991 frames @ 30 fps)."""
import os
import sys
import math
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from dsp import (
    SR, TAU, ns, tt, rng, dbg, lp, hp, bp, peq, shelf, pan, st, place,
    fades, widen, make_ir, convolve_st, colored, smooth_noise, modal, phase,
    integrated, momentary_max, write_wav,
)
import instruments as I
import sfx_gen as G

FPS = 30.0
TOTAL_FRAMES = 2991
DUR = 99.670
N = ns(DUR)  # 4,784,160 samples at 48 kHz

fr = lambda f: f / FPS
F = I.m2f


# ==============================================================================
# MUSIC: Jaunty 1700s nautical/march underscore -> twist drone (f 2555) -> fanfare (f 2750-2985)
# ==============================================================================
def build_music():
    R = rng(1776)
    rr = lambda: rng(int(R.integers(1 << 30)))

    tr = {}
    send = {
        "pluck": 0.16,
        "snare": 0.12,
        "kick": 0.10,
        "fife": 0.18,
        "pad": 0.24,
        "brass": 0.18,
        "glock": 0.22,
        "cymbal": 0.18,
        "timpani": 0.18,
    }
    for k in send:
        tr[k] = np.zeros((2, N))

    def add(name, x, t, p=0.0, g=1.0):
        place(tr[name], pan(x, p) if np.ndim(x) == 1 else x, t, g)

    # 120 BPM (Q = 0.5 s, 4/4 bar = 2.0 s), G major nautical hornpipe / march
    Q = 0.5
    BAR = 4 * Q

    # Chords in G major: G, C, D, Em, Am
    CH = {
        "G":  {"bass": (43, 38), "triad": [55, 59, 62], "hi": [67, 71, 74]},
        "C":  {"bass": (36, 43), "triad": [55, 60, 64], "hi": [67, 72, 76]},
        "D":  {"bass": (38, 45), "triad": [57, 62, 66], "hi": [69, 74, 78]},
        "D7": {"bass": (38, 45), "triad": [57, 60, 66], "hi": [69, 72, 78]},
        "Em": {"bass": (40, 47), "triad": [55, 59, 64], "hi": [67, 71, 76]},
        "Am": {"bass": (45, 40), "triad": [57, 60, 64], "hi": [69, 72, 76]},
    }

    PROG_8 = ["G", "G", "C", "D", "G", "Em", "Am", "D7"]

    # Jaunty 8-bar 1700s nautical fife motif (midi notes in G5-G6 range, kept light)
    MEL_8 = [
        # Bar 1 (G)
        (0, 0.0, 0.5, 79), (0, 0.5, 0.5, 83), (0, 1.0, 1.0, 86), (0, 2.0, 0.5, 83), (0, 2.5, 0.5, 81), (0, 3.0, 1.0, 79),
        # Bar 2 (G)
        (1, 0.0, 0.5, 74), (1, 0.5, 0.5, 79), (1, 1.0, 0.5, 83), (1, 1.5, 0.5, 86), (1, 2.0, 1.5, 84), (1, 3.5, 0.5, 83),
        # Bar 3 (C)
        (2, 0.0, 1.0, 84), (2, 1.0, 0.5, 83), (2, 1.5, 0.5, 81), (2, 2.0, 1.0, 79), (2, 3.0, 1.0, 76),
        # Bar 4 (D)
        (3, 0.0, 0.5, 78), (3, 0.5, 0.5, 81), (3, 1.0, 1.0, 86), (3, 2.0, 1.5, 81),
        # Bar 5 (G)
        (4, 0.0, 0.5, 79), (4, 0.5, 0.5, 83), (4, 1.0, 1.0, 86), (4, 2.0, 0.5, 91), (4, 2.5, 0.5, 88), (4, 3.0, 1.0, 86),
        # Bar 6 (Em)
        (5, 0.0, 0.5, 83), (5, 0.5, 0.5, 86), (5, 1.0, 1.0, 88), (5, 2.0, 1.0, 86), (5, 3.0, 1.0, 83),
        # Bar 7 (Am)
        (6, 0.0, 0.5, 84), (6, 0.5, 0.5, 83), (6, 1.0, 0.5, 81), (6, 1.5, 0.5, 79), (6, 2.0, 1.0, 76), (6, 3.0, 1.0, 81),
        # Bar 8 (D7)
        (7, 0.0, 0.5, 79), (7, 0.5, 0.5, 78), (7, 1.0, 1.0, 74), (7, 2.0, 1.5, 79),
    ]

    SN_MARCH = [3, 0, 1, 1, 2, 0, 1, 0, 3, 0, 1, 1, 2, 0, 1, 0]
    SN_LIGHT = [1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 1, 1]

    TWIST_T = fr(2555)    # 85.167 s
    FANFARE_T = fr(2750)  # 91.667 s
    END_T = fr(2985)      # 99.500 s

    # Loop 8-bar sections from t=0 up to TWIST_T (85.167s -> 42.58 bars -> 43 bars)
    n_bars = int(math.ceil(TWIST_T / BAR))
    for bar_idx in range(n_bars):
        tb = bar_idx * BAR
        if tb >= TWIST_T:
            break
        ch_name = PROG_8[bar_idx % 8]
        ch = CH[ch_name]

        # Plucked bass on beats 1, 2, 3, 4 (root/fifth walking feel)
        for beat in range(4):
            t = tb + beat * Q
            if t >= TWIST_T - 0.05:
                break
            if beat in (0, 2):
                m = ch["bass"][0] if beat == 0 else ch["bass"][1]
                add("pluck", I.pluck(F(m), 0.78, rr(), dur=0.55, bright=0.45), t, -0.1)
                # Soft nautical kick / low drum on 1 & 3
                add("kick", I.timpani(F(m - 12 if m > 42 else m), 0.42 if beat == 0 else 0.34, rr(), dur=0.35), t, 0.0)
            else:
                # Off-beat plucked chordal mid-bass
                add("pluck", I.pluck(F(ch["triad"][0]), 0.42, rr(), dur=0.35, bright=0.6), t, 0.2)
                add("pluck", I.pluck(F(ch["triad"][1]), 0.36, rr(), dur=0.35, bright=0.6), t + 0.008, -0.2)

        # Snare pattern (light during setup/hook, full march during escalations/pivots)
        pat = SN_LIGHT if (bar_idx % 8 in (0, 1) and bar_idx < 8) else SN_MARCH
        for s in range(16):
            v = pat[s]
            if not v:
                continue
            t = tb + s * Q / 4.0
            if t >= TWIST_T - 0.03:
                break
            vv = 0.48 * {1: 0.45, 2: 0.85, 3: 0.92}[v] * R.uniform(0.92, 1.06)
            if v == 3:
                add("snare", I.snare(vv * 0.35, rr(), dur=0.2), t - 0.024, 0.08)
            add("snare", I.snare(vv, rr(), dur=0.25), t + R.normal(0, 0.0015), 0.08)

        # Warm woodwind/brass pad every 2 bars (or per bar)
        if bar_idx % 2 == 0:
            dur_pad = min(BAR * 1.95, TWIST_T - tb - 0.05)
            if dur_pad > 0.3:
                add("pad", I.pad([F(m) for m in ch["triad"]], dur_pad, 0.42, rr(), att=0.22, rel=0.35, warm=850.0), tb, 0.0)

        # Fife + glock melody on alternating 8-bar cycles (so narration breathes)
        cycle = bar_idx // 8
        bar_in_cycle = bar_idx % 8
        # Play fife in hook (bars 0-1), escalation 1 (bars 10-15), pivot 1 (bars 20-23), pivot 2 (bars 34-39)
        play_fife = (cycle == 0 and bar_in_cycle in (0, 1, 4, 5)) or (cycle in (1, 2, 4))
        if play_fife:
            for (mb, mbeat, mdur, mmidi) in MEL_8:
                if mb == bar_in_cycle:
                    t = tb + mbeat * Q
                    if t >= TWIST_T - 0.15:
                        continue
                    add("fife", I.fife(F(mmidi), min(mdur * Q * 0.88, TWIST_T - t), 0.42, rr()), t, 0.22)
                    if cycle in (2, 4) and mbeat in (0.0, 2.0):
                        add("glock", I.glock(F(mmidi), 0.32, rr(), dur=0.9), t, -0.28)

        # Subtle brass horn stabs on pivot downbeats (f 1171 -> ~39.0s, f 2121 -> ~70.7s)
        if bar_idx in (20, 36):
            for k, m in enumerate(ch["triad"]):
                add("brass", I.brass(F(m), 0.22, 0.55, rr(), "horn", scoop=-10), tb + 0.004 * k, -0.25 + 0.25 * k)
            add("cymbal", I.cymbal(0.32, rr(), dur=1.4), tb, 0.0)

    # Hard cut of jaunty march right at twist (f 2555 = 85.167 s)
    cut_mask = np.ones(N)
    c0, c1 = ns(TWIST_T - 0.03), ns(TWIST_T + 0.01)
    cut_mask[c0:c1] = np.linspace(1.0, 0.0, c1 - c0)
    cut_mask[c1:] = 0.0
    for k in tr:
        tr[k] *= cut_mask[None, :]

    # ============ TWIST: Low stunned drone (f 2555 = 85.17 s -> f 2750 = 91.67 s)
    drone_dur = FANFARE_T - TWIST_T
    add("pad", I.pad([F(31), F(38), F(43), F(46)], drone_dur, 0.62, rr(), att=0.18, rel=0.45, warm=420.0, detune=11.0),
        TWIST_T + 0.05, 0.0)
    add("brass", I.brass(F(31), drone_dur - 0.1, 0.48, rr(), "soft", scoop=-12, rel=0.2), TWIST_T + 0.08, -0.1)
    add("timpani", I.timpani(F(31), 0.72, rr(), dur=2.4), TWIST_T + 0.02, 0.0)

    # Snare roll leading into the triumphant fanfare (90.7s -> 91.67s)
    for t_r, v_r in I.snare_roll(FANFARE_T - 0.95, FANFARE_T - 0.02, 0.15, 0.85, rr(), rate=28.0):
        add("snare", I.snare(v_r, rr(), dur=0.16, buzz=True), t_r, 0.05)

    # ============ PAYOFF: Triumphant final fanfare & chord (f 2750 = 91.67 s -> f 2985 = 99.50 s)
    # Fanfare arpeggio: G4 - B4 - D5 -> sustained G major chord
    fanfare_notes = [
        (FANFARE_T, 0.22, 67),
        (FANFARE_T + 0.22, 0.22, 71),
        (FANFARE_T + 0.44, 0.26, 74),
        (FANFARE_T + 0.72, 2.2, 79),
    ]
    for tn, td, tm in fanfare_notes:
        add("brass", I.brass(F(tm), td, 0.82, rr(), "stab", scoop=-10), tn, 0.15)
        add("fife", I.fife(F(tm + 12), td, 0.55, rr()), tn, -0.2)

    # Big triumphant chord at FANFARE_T and resolving final chord at FANFARE_T + 0.72 -> END_T
    for m in [43, 55, 59, 62, 67]:
        add("brass", I.brass(F(m), 0.65, 0.75, rr(), "horn", scoop=-8), FANFARE_T, (m - 56) / 24.0)
    add("timpani", I.timpani(F(43), 0.88, rr(), dur=2.2), FANFARE_T, -0.1)
    add("cymbal", I.cymbal(0.55, rr(), dur=2.4), FANFARE_T, 0.0)

    # Final sustained G major chord (92.4 s -> 99.5 s)
    hold_dur = END_T - (FANFARE_T + 0.72) - 0.35
    add("pad", I.pad([F(43), F(55), F(59), F(62), F(67)], hold_dur, 0.68, rr(), att=0.25, rel=0.55, warm=1100.0),
        FANFARE_T + 0.72, 0.0)
    for m in [43, 55, 59, 62, 67, 71]:
        add("brass", I.brass(F(m), hold_dur * 0.75, 0.65, rr(), "horn", scoop=-6, rel=0.45),
            FANFARE_T + 0.72, (m - 56) / 24.0)
    add("timpani", I.timpani(F(43), 0.85, rr(), dur=2.6), FANFARE_T + 0.72, -0.1)
    add("glock", I.glock(F(79), 0.65, rr(), dur=2.4), FANFARE_T + 0.72, -0.3)
    add("glock", I.glock(F(91), 0.60, rr(), dur=2.4), FANFARE_T + 0.85, 0.3)

    # Final sting/button at f 2970 (99.00 s)
    for m in [43, 55, 59, 62, 67]:
        add("brass", I.brass(F(m), 0.35, 0.72, rr(), "stab", scoop=-8), fr(2968), (m - 56) / 24.0)
    add("timpani", I.timpani(F(43), 0.75, rr(), dur=0.6), fr(2968), 0.0)
    add("cymbal", I.cymbal(0.38, rr(), dur=0.65), fr(2968), 0.0)

    # Balance tracks and add hall reverb
    TARGET = {
        "pluck": -3.0,
        "snare": -6.0,
        "kick": -4.0,
        "fife": -4.5,
        "pad": -4.0,
        "brass": -2.5,
        "glock": -5.5,
        "cymbal": -10.5,
        "timpani": -4.0,
    }
    hall = make_ir(1.35, 19, pre=0.016, hf=1.45)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    ref = -20.0
    for k, x in tr.items():
        if not np.any(x):
            continue
        L = integrated(x)
        if not np.isfinite(L):
            continue
        g = dbg(ref + TARGET[k] - L)
        x = x * g
        dry += x
        wet += send[k] * x

    out = dry + 0.65 * convolve_st(wet.mean(0), hall)
    out = hp(out, 30, 2)
    out = fades(out, 0.01, 0.08)
    return out


# ==============================================================================
# SFX: Story-specific cues aligned to work/PLAN.md (frame / 30.0)
# ==============================================================================
def sfx_parchment_rustle(r):
    dur = 0.65
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    nz = bp(r.standard_normal(n), 1400, 7500, 2) * env * 0.65
    # Crisp paper crinkles
    crk = np.zeros(n)
    for _ in range(18):
        tm = r.uniform(0.03, dur - 0.06)
        L = ns(0.025)
        tl = np.arange(L) / SR
        c = hp(r.standard_normal(L), 2500) * np.exp(-tl / 0.004) * r.uniform(0.3, 1.0)
        k = ns(tm)
        crk[k:k + L] += c[:max(0, n - k)]
    return fades(nz + 0.8 * crk, 0.005, 0.04)


def sfx_coin_clink(r, count=2):
    dur = 0.55
    n = ns(dur)
    y = np.zeros(n)
    for i in range(count):
        f0 = r.uniform(4200, 5800)
        c = modal(0.35, [(f0, 1.0, 0.09), (f0 * 1.48, 0.7, 0.06), (f0 * 2.13, 0.45, 0.04)], r)
        c += hp(r.standard_normal(len(c)), 4000) * np.exp(-tt(0.35) / 0.001) * 0.45
        k = ns(i * 0.09)
        y[k:k + len(c)] += c[:max(0, n - k)] * (0.9 ** i)
    return fades(y, 0.001, 0.04)


def sfx_thump(r, f0=78.0):
    dur = 0.35
    t = tt(dur)
    body = np.exp(-t / 0.055) * np.sin(phase(f0 * (1 + 0.35 * np.exp(-t / 0.012))))
    wood = modal(dur, [(160, 0.7, 0.035), (340, 0.45, 0.02)], r)
    nz = lp(r.standard_normal(len(t)), 600, 2) * np.exp(-t / 0.015) * 0.8
    return fades(body * 1.4 + wood + nz, 0.001, 0.03)


def sfx_wood_tap(r):
    dur = 0.25
    t = tt(dur)
    tap = modal(dur, [(420, 1.0, 0.022), (890, 0.7, 0.014), (1650, 0.4, 0.008)], r)
    click = bp(r.standard_normal(len(t)), 800, 4500, 1) * np.exp(-t / 0.003) * 0.7
    return fades(tap + click, 0.0005, 0.02)


def sfx_metal_clang(r):
    dur = 0.95
    t = tt(dur)
    modes = [(520, 1.0, 0.18), (895, 0.85, 0.14), (1410, 0.65, 0.11), (2180, 0.45, 0.08), (3340, 0.25, 0.05)]
    y = modal(dur, modes, r, glide=0.02)
    hit = bp(r.standard_normal(len(t)), 900, 7000, 1) * np.exp(-t / 0.004) * 1.2
    return fades(y + hit, 0.0005, 0.08)


def sfx_sizzle(r):
    dur = 1.1
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.clip(t / 0.04, 0, 1) * np.exp(-np.maximum(t - 0.08, 0) / 0.38)
    nz = hp(r.standard_normal(n), 3200, 2) * env
    crk = G.bubbles(dur, r, 140, 2200, 6500, (0.002, 0.006), env, rise=(6, 18)) * 0.5
    return fades(nz * 0.75 + crk, 0.005, 0.08)


def sfx_ship_bell(r):
    dur = 1.6
    n = ns(dur)
    y = np.zeros(n)
    for idx, dt in enumerate([0.0, 0.22]):
        f0 = 880.0
        b = modal(1.2, [(f0, 1.0, 0.42), (f0 * 2.0, 0.55, 0.28), (f0 * 2.42, 0.45, 0.22), (f0 * 3.85, 0.25, 0.12)], r)
        b += hp(r.standard_normal(len(b)), 3500) * np.exp(-tt(1.2) / 0.002) * 0.35
        k = ns(dt)
        y[k:k + len(b)] += b[:max(0, n - k)] * (0.85 if idx else 1.0)
    return fades(y, 0.001, 0.1)


def sfx_flash_ting(r):
    dur = 0.9
    sw = G.whoosh(0.45, r, 0.18, 500, 4800, 0.85, 0.12, 0.35)
    ting = I.glock(F(91), 0.85, r, dur=0.85) + 0.5 * I.triangle(0.65, r, dur=0.85, f=2093.0)
    y = np.zeros(ns(dur))
    y[:len(sw)] += sw * 0.8
    y[:len(ting)] += ting[:len(y)]
    return fades(y, 0.001, 0.08)


def sfx_bubble_boil(r):
    dur = 1.6
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6
    bub = G.bubbles(dur, r, 95, 220, 1400, (0.010, 0.035), env, rise=(5, 14))
    steam = bp(colored(n, r, 0.5), 1400, 5000, 1) * env * 0.22
    return fades(bub + steam, 0.03, 0.12)


def sfx_coin_cascade(r):
    dur = 1.4
    n = ns(dur)
    out = np.zeros((2, n))
    for i in range(28):
        tm = r.uniform(0.0, 0.95)
        f0 = r.uniform(3600, 6400)
        c = modal(0.28, [(f0, 1.0, 0.07), (f0 * 1.52, 0.6, 0.05), (f0 * 2.18, 0.35, 0.03)], r)
        c += hp(r.standard_normal(len(c)), 3800) * np.exp(-tt(0.28) / 0.001) * 0.35
        place(out, pan(c * r.uniform(0.35, 1.0), r.uniform(-0.75, 0.75)), tm)
    return fades(out, 0.002, 0.1)


def sfx_cheer_ding(r):
    dur = 1.5
    ding = I.glock(F(88), 0.9, r, dur=1.2) + 0.5 * I.triangle(0.7, r, dur=1.2, f=1760.0)
    app = G.applause(1.3, r, people=18) * 0.65
    out = np.zeros((2, ns(dur)))
    place(out, st(ding), 0.0)
    place(out, app, 0.05)
    place(out, pan(G.hurrah(r, 190.0, 1.05) * 0.45, -0.3), 0.08)
    place(out, pan(G.hurrah(r, 240.0, 1.15) * 0.45, 0.35), 0.14)
    return fades(out, 0.002, 0.15)


def sfx_coal_rumble(r):
    dur = 1.4
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.clip(t / 0.08, 0, 1) * np.exp(-np.maximum(t - 0.35, 0) / 0.45)
    rum = lp(colored(n, r, 1.8), 180, 2) * env * 1.4
    clatter = np.zeros(n)
    for _ in range(14):
        tm = r.uniform(0.05, 0.95)
        k_ = modal(0.14, [(r.uniform(350, 800), 1.0, 0.015), (r.uniform(1100, 2400), 0.5, 0.008)], r)
        _k = ns(tm)
        clatter[_k:_k + len(k_)] += k_[:max(0, n - _k)] * r.uniform(0.3, 0.9)
    return fades(rum + 0.7 * clatter, 0.01, 0.12)


def sfx_icy_chime(r):
    dur = 1.3
    out = np.zeros((2, ns(dur)))
    for i, m in enumerate([91, 95, 98, 103]):
        g = I.glock(F(m), 0.65, r, dur=1.0)
        place(out, pan(g, -0.45 + 0.3 * i), i * 0.06)
    shimmer = hp(r.standard_normal(ns(0.8)), 5500, 2) * np.exp(-tt(0.8) / 0.25) * 0.15
    place(out, widen(shimmer, r, 10, 0.7), 0.02)
    return fades(out, 0.002, 0.12)


def sfx_ka_ching(r):
    dur = 0.9
    n = ns(dur)
    out = np.zeros((2, n))
    # "ka-" mechanical drawer click
    ka = bp(r.standard_normal(ns(0.08)), 900, 5000, 1) * np.exp(-tt(0.08) / 0.008) * 0.9
    ka += modal(0.08, [(1200, 0.8, 0.015), (2600, 0.5, 0.01)], r)
    place(out, st(ka), 0.0)
    # "-ching!" bright bell + coins
    c1 = modal(0.65, [(2637, 1.0, 0.22), (5274, 0.45, 0.12)], r)
    c2 = modal(0.65, [(3136, 1.0, 0.24), (6272, 0.45, 0.12)], r)
    place(out, pan(c1, -0.2), 0.09)
    place(out, pan(c2, 0.25), 0.14)
    return fades(out, 0.001, 0.08)


def sfx_crate_pop(r):
    dur = 0.4
    t = tt(dur)
    pop = np.exp(-t / 0.028) * np.sin(phase(135 * (1 + 1.1 * np.exp(-t / 0.008))))
    wood = modal(dur, [(260, 0.9, 0.04), (640, 0.55, 0.02)], r)
    snap = hp(r.standard_normal(len(t)), 1400) * np.exp(-t / 0.004) * 0.8
    return fades(pop * 1.2 + wood + snap, 0.0005, 0.03)


def sfx_meow_zap(r):
    dur = 0.7
    # Formant "meow!"
    d_m = 0.36
    t_m = tt(d_m)
    f0 = 420.0 * np.interp(t_m, [0, 0.12, d_m], [0.85, 1.35, 0.78])
    forms = G.vowel_track(len(t_m), [(0, "i"), (0.12, "a"), (d_m, "u")])
    amp = np.clip(t_m / 0.03, 0, 1) * np.clip((d_m - t_m) / 0.06, 0, 1)
    meow = G.vox(f0, forms, amp, r, scale=1.45, tilt=0.9, breath=0.18)
    # Cartoon zap/zip
    d_z = 0.28
    t_z = tt(d_z)
    zap = np.sin(phase(np.linspace(380, 1900, len(t_z)))) * np.sin(np.pi * t_z / d_z) * 0.55
    out = np.zeros((2, ns(dur)))
    place(out, pan(meow, -0.25), 0.0)
    place(out, pan(zap, 0.3), 0.26)
    return fades(out, 0.002, 0.04)


def sfx_twist_sting(r):
    dur = 1.2
    t = tt(dur)
    # Comic downward brass slide + low thud
    thud = np.exp(-t / 0.14) * np.sin(phase(68 * (1 - 0.3 * t))) * 1.4
    slide = I.brass(F(55), 0.55, 0.85, r, "stab", scoop=0.0, fall=-4.5)
    scratch = bp(r.standard_normal(ns(0.22)), 900, 4200, 2) * np.exp(-tt(0.22) / 0.04) * 0.8
    out = np.zeros((2, ns(dur)))
    place(out, st(thud), 0.0)
    place(out, st(slide), 0.02)
    place(out, st(scratch), 0.0)
    return fades(out, 0.001, 0.08)


def sfx_fanfare_hit(r):
    dur = 1.6
    boom = I.timpani(F(43), 0.95, r, dur=1.5)
    cym = I.cymbal(0.65, r, dur=1.5)
    sparkle = I.glock(F(79), 0.75, r, dur=1.3) + I.glock(F(91), 0.65, r, dur=1.3)
    out = np.zeros((2, ns(dur)))
    place(out, st(boom), 0.0)
    place(out, widen(cym, r, 10, 0.6), 0.0)
    place(out, pan(sparkle, 0.2), 0.03)
    return fades(out, 0.001, 0.12)


def sfx_final_ding(r):
    dur = 0.45
    y = I.triangle(0.75, r, dur=dur, f=1975.5) + 0.6 * I.glock(F(91), 0.65, r, dur=dur)
    return fades(y, 0.0005, 0.08)


def build_sfx():
    R = rng(2026)
    rr = lambda: rng(int(R.integers(1 << 30)))
    out = np.zeros((2, N))
    send = np.zeros(N)

    def place_sfx(frame, x, gain=1.0, p=0.0, rev=0.14):
        t = fr(frame)
        x = np.asarray(x, float)
        pk = np.max(np.abs(x)) + 1e-12
        x = x / pk * gain
        sx = pan(x, p) if x.ndim == 1 else x
        place(out, sx, t)
        if rev > 0:
            G._place_mono(send, rev * sx.mean(0), t)

    # All story-specific cues from work/PLAN.md
    place_sfx(20,   sfx_parchment_rustle(rr()),        gain=0.45, p=-0.25, rev=0.10)
    place_sfx(95,   sfx_coin_clink(rr(), 2),           gain=0.55, p=0.30,  rev=0.18)
    place_sfx(170,  G.creak(0.45, rr(), 65, 115, G.TIMBER), gain=0.40, p=-0.20, rev=0.15)
    place_sfx(200,  G.water_bed(1.4, rr(), 0.7, 0.5),  gain=0.25, p=0.0,   rev=0.10)
    place_sfx(340,  sfx_thump(rr(), 82.0),             gain=0.55, p=0.0,   rev=0.12)
    place_sfx(473,  G.whoosh(0.45, rr(), 0.12, 350, 2200, 0.8, 0.14, 0.18), gain=0.42, p=0.0, rev=0.10)
    place_sfx(560,  sfx_wood_tap(rr()),                gain=0.48, p=-0.15, rev=0.12)
    place_sfx(640,  G.whoosh(0.42, rr(), 0.10, 420, 2800, 0.85, 0.12, 0.22), gain=0.48, p=0.0, rev=0.10)
    place_sfx(670,  sfx_metal_clang(rr()),             gain=0.55, p=0.20,  rev=0.18)
    place_sfx(810,  G.splash_big(rr())[:ns(1.2)],      gain=0.45, p=-0.25, rev=0.15)
    place_sfx(850,  sfx_sizzle(rr()),                  gain=0.42, p=0.20,  rev=0.12)
    place_sfx(1001, G.whoosh(0.42, rr(), 0.10, 400, 2600, 0.85, 0.12, 0.22), gain=0.48, p=0.0, rev=0.10)
    place_sfx(1110, sfx_ship_bell(rr()),               gain=0.52, p=-0.20, rev=0.22)
    place_sfx(1171, sfx_flash_ting(rr()),              gain=0.55, p=0.0,   rev=0.20)
    place_sfx(1320, sfx_bubble_boil(rr()),             gain=0.44, p=0.15,  rev=0.15)
    place_sfx(1520, sfx_coin_cascade(rr()),            gain=0.55, p=0.0,   rev=0.20)
    place_sfx(1685, sfx_cheer_ding(rr()),              gain=0.55, p=0.0,   rev=0.22)
    place_sfx(1744, G.whoosh(0.42, rr(), 0.10, 380, 2500, 0.85, 0.12, 0.22), gain=0.48, p=0.0, rev=0.10)
    place_sfx(1860, sfx_coal_rumble(rr()),             gain=0.52, p=-0.15, rev=0.18)
    place_sfx(2050, sfx_icy_chime(rr()),               gain=0.50, p=0.20,  rev=0.22)
    place_sfx(2125, sfx_ship_bell(rr()),               gain=0.52, p=-0.25, rev=0.22)
    place_sfx(2200, sfx_thump(rr(), 68.0),             gain=0.58, p=0.10,  rev=0.15)
    place_sfx(2290, sfx_ka_ching(rr()),                gain=0.58, p=0.15,  rev=0.18)
    place_sfx(2402, G.whoosh(0.42, rr(), 0.10, 420, 2700, 0.85, 0.12, 0.22), gain=0.48, p=0.0, rev=0.10)
    place_sfx(2440, sfx_crate_pop(rr()),               gain=0.52, p=-0.15, rev=0.14)
    place_sfx(2480, sfx_meow_zap(rr()),                gain=0.52, p=0.0,   rev=0.16)
    place_sfx(2530, sfx_coin_clink(rr(), 3),           gain=0.52, p=0.20,  rev=0.16)
    place_sfx(2555, sfx_twist_sting(rr()),             gain=0.65, p=0.0,   rev=0.18)
    place_sfx(2750, sfx_fanfare_hit(rr()),             gain=0.65, p=0.0,   rev=0.22)
    place_sfx(2975, sfx_final_ding(rr()),              gain=0.50, p=0.0,   rev=0.20)

    room = make_ir(0.95, 77, pre=0.01, hf=1.6)
    out += 0.45 * convolve_st(send, room)
    out = hp(out, 28, 2)
    out = fades(out, 0.005, 0.06)
    return out


def main():
    os.makedirs(os.path.join(ROOT, "work"), exist_ok=True)
    music_path = os.path.join(ROOT, "work", "music.wav")
    sfx_path = os.path.join(ROOT, "work", "sfx.wav")

    print("Synthesizing work/music.wav (99.670 s @ 48 kHz stereo)...", flush=True)
    m = build_music()
    write_wav(music_path, m, bits=24)
    print(f"  wrote {music_path}: integrated={integrated(m):.2f} LUFS, peak={20*np.log10(np.abs(m).max()+1e-12):.2f} dBFS", flush=True)

    print("Synthesizing work/sfx.wav (99.670 s @ 48 kHz stereo)...", flush=True)
    s = build_sfx()
    write_wav(sfx_path, s, bits=24)
    print(f"  wrote {sfx_path}: integrated={integrated(s):.2f} LUFS, peak={20*np.log10(np.abs(s).max()+1e-12):.2f} dBFS", flush=True)


if __name__ == "__main__":
    main()
