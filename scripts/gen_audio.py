#!/usr/bin/env python3
"""Generate the royalty-free demo clip for The Whitney Challenge.

Recreates the *shape* of the famous moment WITHOUT using any copyrighted
recording: a suspense build -> a silent pause -> a faint "keyboard cue"
(David Foster's real-world tell) -> an off-grid KICK DROP -> a payoff chord.

Outputs:
  assets/whitney-drop.wav     16-bit mono PCM, 44.1kHz
  assets/audio_meta.json      { dropMs, durationMs, sampleRate }  (single source of truth)

The drop is placed deliberately OFF a round grid value to mirror why the real
challenge is hard (arranger David Foster: "it's just so random"). The script
self-checks that a real transient exists at dropMs and exits non-zero if not.
"""

import json
import math
import os
import struct
import wave

SAMPLE_RATE = 44100
# Deliberately un-round: the real drop doesn't land on an obvious beat.
DROP_MS = 4630
DURATION_MS = 8200

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, "..", "assets")
WAV_PATH = os.path.join(ASSETS, "whitney-drop.wav")
META_PATH = os.path.join(ASSETS, "audio_meta.json")


def ms_to_samples(ms):
    return int(round(ms * SAMPLE_RATE / 1000.0))


N = ms_to_samples(DURATION_MS)
buf = [0.0] * N


def add_tone(start_ms, dur_ms, freqs, gain, attack_ms=40, release_ms=300):
    """Additive sine 'pad' with linear attack and exponential release."""
    start = ms_to_samples(start_ms)
    dur = ms_to_samples(dur_ms)
    atk = max(1, ms_to_samples(attack_ms))
    rel = max(1, ms_to_samples(release_ms))
    for i in range(dur):
        idx = start + i
        if idx < 0 or idx >= N:
            continue
        # envelope
        if i < atk:
            env = i / atk
        elif i > dur - rel:
            env = math.exp(-4.0 * (i - (dur - rel)) / rel)
        else:
            env = 1.0
        t = i / SAMPLE_RATE
        s = 0.0
        for k, f in enumerate(freqs):
            # higher partials quieter
            s += math.sin(2 * math.pi * f * t) / (k + 1)
        buf[idx] += gain * env * s


def add_kick(at_ms, gain=0.95):
    """Punchy kick: pitch sweep 150->48 Hz, fast exp decay, + a click attack."""
    start = ms_to_samples(at_ms)
    dur = ms_to_samples(180)
    f0, f1 = 150.0, 48.0
    for i in range(dur):
        idx = start + i
        if idx < 0 or idx >= N:
            continue
        t = i / SAMPLE_RATE
        prog = i / dur
        f = f0 * (f1 / f0) ** prog          # exponential pitch drop
        env = math.exp(-18.0 * t)            # fast body decay
        body = math.sin(2 * math.pi * f * t) * env
        # short click for attack transient (first ~3ms)
        click = 0.0
        if i < ms_to_samples(3):
            click = (1.0 - i / max(1, ms_to_samples(3))) * 0.6
        buf[idx] += gain * (body + click)


def normalize_and_write():
    peak = max(1e-9, max(abs(x) for x in buf))
    scale = 0.89 / peak  # leave a little headroom
    frames = bytearray()
    for x in buf:
        v = int(max(-1.0, min(1.0, x * scale)) * 32767)
        frames += struct.pack("<h", v)
    os.makedirs(ASSETS, exist_ok=True)
    with wave.open(WAV_PATH, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(bytes(frames))


def self_check():
    """A transient must exist at DROP_MS and NOT during the pause."""
    def window_peak(center_ms, half_ms=25):
        c = ms_to_samples(center_ms)
        h = ms_to_samples(half_ms)
        lo, hi = max(0, c - h), min(N, c + h)
        return max((abs(buf[i]) for i in range(lo, hi)), default=0.0)

    drop_peak = window_peak(DROP_MS)
    pause_peak = window_peak(DROP_MS - 400)  # inside the silent pause
    ok = drop_peak > 0.4 and drop_peak > pause_peak * 5
    print(f"  drop_peak={drop_peak:.3f}  pause_peak={pause_peak:.3f}  ratio={drop_peak/max(pause_peak,1e-9):.1f}x")
    return ok


def main():
    # 1) Suspense build: a held, swelling pad (vocal-ish stack around A3/E4).
    add_tone(0, 3000, [220.0, 330.0, 440.0], gain=0.22, attack_ms=900, release_ms=700)
    # 2) The pause: (buffer stays ~silent from ~2700ms to the cue)
    # 3) Foster's cue: faint keyboard note just before the drop.
    add_tone(DROP_MS - 380, 520, [523.25], gain=0.10, attack_ms=20, release_ms=250)
    # 4) THE DROP: off-grid kick.
    add_kick(DROP_MS)
    # 5) Payoff: fuller celebratory chord sustaining after the hit.
    add_tone(DROP_MS + 30, DURATION_MS - DROP_MS - 200,
             [261.63, 329.63, 392.0, 523.25], gain=0.20, attack_ms=25, release_ms=1200)

    normalize_and_write()
    with open(META_PATH, "w") as f:
        json.dump({"dropMs": DROP_MS, "durationMs": DURATION_MS,
                   "sampleRate": SAMPLE_RATE}, f, indent=2)

    print(f"Wrote {os.path.relpath(WAV_PATH)} ({N} frames, {DURATION_MS}ms)")
    print(f"Wrote {os.path.relpath(META_PATH)} (dropMs={DROP_MS})")
    print("Self-check:")
    if not self_check():
        raise SystemExit("FAIL: no clean transient detected at dropMs")
    print("  PASS")


if __name__ == "__main__":
    main()
