"""Original soundtrack for the professionals ad: a 120 BPM amapiano / afro-house groove, written in code.

Every hit is placed on the ad's own timeline (ad.html): a photo cut every 1.5 beats, the hook at 5.25 s,
the three reasons from 8.25 s, the 8% offer at 11.25 s and the end card at 13.25 s.
No samples or third-party music are used, so the track is free to use anywhere.

Usage: python3 music.py out.wav [pros|organisers|customers]
Each ad keeps the same timeline and groove; the variant changes the key, and the customers ad uses a
brighter major progression (I-V-vi-IV) so the three ads sound related but not identical.
"""
import sys, wave
import numpy as np

SR = 44100
BPM = 120
BEAT = 60 / BPM
S16 = BEAT / 4
LEN = 15.75
N = int(SR * (LEN + 1.0))
VARIANT = sys.argv[2] if len(sys.argv) > 2 else "pros"
TRANSPOSE = {"pros": 0, "organisers": -3, "customers": 2}[VARIANT]
rng = np.random.default_rng({"pros": 7, "organisers": 11, "customers": 23}[VARIANT])

# ad timeline (seconds)
CUTS = [i * 0.75 for i in range(7)]
HOOK, REASONS, OFFER, END = 5.25, 8.25, 11.25, 13.25
LINES = [REASONS + 0.05, REASONS + 0.85, REASONS + 1.65]
EIGHT = OFFER + 0.2

L = np.zeros(N); R = np.zeros(N)


def t_(dur):
    return np.arange(int(SR * dur)) / SR


def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    L[i:i + len(sig)] += sig * np.cos((pan + 1) * np.pi / 4)
    R[i:i + len(sig)] += sig * np.sin((pan + 1) * np.pi / 4)


def onepole_lp(x, cutoff):
    """Simple one-pole low-pass; cutoff may be an array (a sweep)."""
    cutoff = np.broadcast_to(np.asarray(cutoff, float), x.shape)
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x); z = 0.0
    for k in range(len(x)):
        z = (1 - a[k]) * x[k] + a[k] * z
        y[k] = z
    return y


def hp(x, cutoff):
    return x - onepole_lp(x, cutoff)


def note(m):
    return 440.0 * 2 ** ((m + TRANSPOSE - 69) / 12)


# ---- instruments -------------------------------------------------------------
def kick(g=1.0):
    t = t_(0.45)
    f = 45 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.tanh(2.2 * np.sin(ph) * np.exp(-t * 7.5)) * g


def clap():
    t = t_(0.25)
    env = np.zeros_like(t)
    for d in (0, 0.011, 0.022):
        env += np.where(t >= d, np.exp(-(t - d) * 60), 0)
    env += 0.5 * np.exp(-t * 14)
    return hp(rng.standard_normal(len(t)), 900) * env * 0.5


def shaker(acc=1.0):
    t = t_(0.07)
    return hp(rng.standard_normal(len(t)), 5000) * np.exp(-t * 70) * 0.22 * acc


def rim():
    t = t_(0.08)
    return (np.sin(2 * np.pi * 1700 * t) * 0.6 + hp(rng.standard_normal(len(t)), 3000) * 0.4) * np.exp(-t * 55) * 0.35


def log_drum(m, dur=0.32):
    """The amapiano 'log drum': a sine with a quick pitch dip and some grit."""
    t = t_(dur)
    f = note(m) * (1 + 0.6 * np.exp(-t * 40))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) + 0.35 * np.sin(2 * ph)
    return np.tanh(1.8 * s) * np.exp(-t * 6.5) * 0.55


def pad(ms, dur, g=0.12, bright=1400):
    t = t_(dur)
    s = np.zeros_like(t)
    for m in ms:
        for det in (-0.12, 0.0, 0.12):
            f = note(m + det)
            s += 2 * ((t * f) % 1) - 1  # saw
    s /= len(ms) * 3
    env = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.25)
    return onepole_lp(s, bright) * env * g


def stab(ms, g=0.22, dur=0.22):
    t = t_(dur)
    s = sum(np.sign(np.sin(2 * np.pi * note(m) * t)) * 0.5 + np.sin(2 * np.pi * note(m) * t) for m in ms) / len(ms)
    return onepole_lp(s, 2600) * np.exp(-t * 14) * g


def bell(m, g=0.16):
    t = t_(0.6)
    f = note(m)
    s = np.sin(2 * np.pi * f * t + 1.2 * np.sin(2 * np.pi * f * 3.5 * t) * np.exp(-t * 6))
    return s * np.exp(-t * 5) * g


def impact(g=1.0):
    t = t_(1.6)
    boom = np.sin(2 * np.pi * (38 + 40 * np.exp(-t * 6)) * t) * np.exp(-t * 2.6)
    crash = hp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 3.2) * 0.35
    return (np.tanh(1.5 * boom) + crash) * g


def riser(dur, g=0.35):
    t = t_(dur)
    x = t / dur
    noise = onepole_lp(rng.standard_normal(len(t)), 300 + 7000 * x ** 2) * x ** 2
    tone = np.sin(2 * np.pi * np.cumsum(220 + 660 * x ** 2) / SR) * x ** 3 * 0.25
    return (noise + tone) * g


def whoosh(g=0.25):
    t = t_(0.35)
    return onepole_lp(rng.standard_normal(len(t)), 800 + 5000 * np.sin(np.pi * t / 0.35)) * np.sin(np.pi * t / 0.35) * g


# ---- arrangement -------------------------------------------------------------
# A minor: Am7 - Fmaj7 - C - G, one chord per bar (2 s)
CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]]
ROOTS = [45, 41, 48, 43]
if VARIANT == "customers":  # C - G - Am - F: same notes, a lifted, celebratory major feel
    CHORDS = [[48, 55, 60, 64], [55, 59, 62, 67], [57, 60, 64, 67], [53, 57, 60, 64]]
    ROOTS = [48, 43, 45, 41]
# log-drum rhythm in 16ths across one bar (amapiano-style syncopation)
LOG_PAT = [0, 3, 6, 10, 11, 14]
LOG_OFF = [0, 0, 7, 0, 12, 7]


def groove(start, end, full=True, logs=True):
    t = start
    k = 0
    while t < end - 1e-6:
        step = int(round(t / S16))
        bar = int(t // (BEAT * 4)) % 4
        pos = step % 16
        if pos % 4 == 0:
            add(kick(), t, 0.9)
        if full and pos in (4, 12):
            add(clap(), t, 0.8, 0.05)
        add(shaker(1.4 if pos % 2 else 0.8), t, 1.0, 0.35 if pos % 2 else -0.35)
        if full and pos in (2, 7, 13):
            add(rim(), t, 0.8, -0.4)
        if logs and pos in LOG_PAT:
            idx = LOG_PAT.index(pos)
            add(log_drum(ROOTS[bar] - 12 + LOG_OFF[idx]), t, 0.9)
        t += S16
        k += 1


# A: quick cuts — full groove, a bright accent on each photo change
groove(0.0, HOOK)
for i, c in enumerate(CUTS):
    add(whoosh(0.18), max(0, c - 0.12), 1.0, -0.5 if i % 2 else 0.5)
    add(bell([76, 79, 81, 79, 76, 74, 72][i]), c, 0.9, 0.3 if i % 2 else -0.3)
for b in range(3):
    add(pad(CHORDS[b], 2.0, 0.09), b * 2.0)

# hook: impact, then a held, opening chord with half-time kick and a riser into the reasons
add(impact(0.9), HOOK)
add(pad(CHORDS[0] + [72], 3.0, 0.16, bright=900), HOOK)
for k in range(3):
    add(kick(0.8), HOOK + 1.0 + k * 1.0, 0.7)
for k, d in enumerate([0.05, 0.37, 0.69, 1.01]):  # one stab per line of text
    add(stab([69, 72, 76], 0.16), HOOK + d, 1.0, (-0.2, 0.2)[k % 2])
add(riser(1.5), REASONS - 1.5)

# reasons: the full groove returns, a chord stab with each line
groove(REASONS, OFFER)
add(impact(0.5), REASONS)
for i, tl in enumerate(LINES):
    add(stab([[69, 72, 76], [65, 69, 72], [67, 71, 74]][i], 0.28), tl)
for b in range(2):
    add(pad(CHORDS[(b + 1) % 4], 1.5, 0.1), REASONS + b * 1.5)
# snare-style fill into the offer
for k in range(8):
    add(clap(), OFFER - 0.5 + k * 0.0625, 0.25 + 0.08 * k)

# offer: big hit on "8%"
add(impact(1.0), OFFER)
add(stab([57, 64, 69, 72, 76], 0.38, 0.6), EIGHT)
add(bell(81, 0.22), EIGHT)
groove(OFFER + 0.5, END, full=False)
add(pad([57, 64, 67, 72], 2.0, 0.12), OFFER)
add(riser(0.75, 0.25), END - 0.75)

# end card: groove plays out under the logo, closing chord and a final button
groove(END, LEN - 0.5)
add(impact(0.6), END)
add(pad([53, 57, 60, 64, 69], 2.5, 0.14, bright=1800), END)
add(stab([57, 60, 64, 69], 0.32, 0.9), LEN - 0.5)
add(kick(1.0), LEN - 0.5)

# ---- master ------------------------------------------------------------------
mix = np.stack([L, R], 1)
mix = mix[: int(SR * LEN)]
fade = np.ones(len(mix)); fl = int(SR * 0.35); fade[-fl:] = np.linspace(1, 0, fl)
mix *= fade[:, None]
mix = np.tanh(mix * 1.1)
mix /= np.max(np.abs(mix)) / 0.89

out = sys.argv[1] if len(sys.argv) > 1 else "soundtrack.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print("wrote", out, f"{len(mix) / SR:.2f}s")
