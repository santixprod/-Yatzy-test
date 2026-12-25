# python tools/snd/make.py [имена…] — звуки реакций: оркестр (MuseScore General, лицензия MIT, через fluidsynth) + синтез ударов, свистов, сервоприводов.
# Все события стоят в те же секунды, что и в сценах react3d.js. Хвосты затухают сами, ничего не обрывается.
import sys, os, subprocess, tempfile, numpy as np, mido, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '../..'); OUT = os.path.join(ROOT, 'sounds'); SF = '/usr/share/sounds/sf3/MuseScore_General.sf3'
rng = np.random.default_rng(7)
def T(d): return np.arange(int(d * SR)) / SR
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'hp', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfilt(butter(o, hi, 'lp', fs=SR, output='sos'), x, axis=0)
    return x
class Mix:
    def __init__(s, d): s.d = d; s.dry = np.zeros((int(d * SR), 2)); s.wet = np.zeros_like(s.dry)
    def add(s, x, t=0, g=1., rev=.25, pan=0.):
        x = np.asarray(x, float)
        if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.2
        i = int(max(0, t) * SR); n = min(len(x), len(s.dry) - i)
        if n > 0: s.dry[i:i + n] += x[:n] * g; s.wet[i:i + n] += x[:n] * g * rev
        return s
    def out(s, name, lufs=-19, size=1.6, tail=.5):
        n = int(size * SR); e = np.exp(-np.arange(n) / SR * 6.9 / size)[:, None]; ir = filt(rng.normal(size=(n, 2)) * e, 180, 6500); ir /= np.sqrt((ir ** 2).sum(0)); ir[:int(.012 * SR)] *= .2
        y = s.dry + np.stack([fftconvolve(s.wet[:, c], ir[:, c])[:len(s.dry)] for c in (0, 1)], 1); y = filt(y, 28); y /= np.abs(y).max() / .9
        y = np.tanh(y * 1.5) / np.tanh(1.5); k = int(tail * SR); y[-k:] *= (np.cos(np.linspace(0, np.pi, k)) * .5 + .5)[:, None]; y[:60] *= np.linspace(0, 1, 60)[:, None]
        w = tempfile.mktemp('.wav'); sf.write(w, y, SR)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-af', f'loudnorm=I={lufs}:TP=-1.5:LRA=14', '-ar', str(SR), '-ac', '2', '-b:a', '112k', f'{OUT}/a-{name}.mp3'], check=True); os.remove(w); print(name, s.d)
def orch(ev, d):
    """ev: (инструмент GM или 'dr', ноты, начало, длина, сила)"""
    mf = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mf.tracks.append(tr); ch = {}; q = []
    for p, ns, t, l, v in ev:
        if p == 'dr': c = 9
        else:
            if p not in ch: ch[p] = [c for c in range(16) if c != 9][len(ch)]; q.append((0, 0, mido.Message('program_change', channel=ch[p], program=p)))
            c = ch[p]
        for n in (ns if isinstance(ns, (list, tuple)) else [ns]): q.append((t, 2, mido.Message('note_on', channel=c, note=n, velocity=int(min(127, v))))); q.append((t + l, 1, mido.Message('note_off', channel=c, note=n)))
    q.sort(key=lambda e: (e[0], e[1])); now = 0
    for t, _, m in q: k = int(t * 960); tr.append(m.copy(time=k - now)); now = k
    a, b = tempfile.mktemp('.mid'), tempfile.mktemp('.wav'); mf.save(a); subprocess.run(['fluidsynth', '-ni', '-g', '.8', '-R', '0', '-C', '0', '-r', str(SR), '-F', b, SF, a], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    x, _ = sf.read(b); os.remove(a); os.remove(b); x = x[:int(d * SR)]; return x / (np.abs(x).max() + 1e-9)
def load(f, a=0, b=None):
    w = tempfile.mktemp('.wav'); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{HERE}/src/{f}' if os.path.exists(f'{HERE}/src/{f}') else f'{OUT}/{f}', '-ar', str(SR), '-ac', '2', w], check=True); x, _ = sf.read(w); os.remove(w); x = x[int(a * SR):int(b * SR) if b else None]; return x / np.abs(x).max()
def fade(x, i=.005, o=.1):
    x = x.copy(); a, b = int(i * SR), int(o * SR); s = (slice(None),) + (None,) * (x.ndim - 1); x[:a] *= np.linspace(0, 1, a)[s]; x[-b:] *= np.linspace(1, 0, b)[s] ** 1.5; return x
# --- синтез ---
def boom(d=1.6, f=48, k=5):
    t = T(d); p = np.cumsum(f * (1 + 2.6 * np.exp(-t * 28))) / SR * 2 * np.pi; return np.sin(p) * np.exp(-t * k) + filt(rng.normal(size=len(t)), None, 900) * np.exp(-t * 22) * .8
def noise(d, lo, hi, env): return filt(rng.normal(size=int(d * SR)), lo, hi) * env(np.linspace(0, 1, int(d * SR)))
def whoosh(d=.6, lo=300, hi=5000, peak=.6):
    n = int(d * SR); u = np.linspace(0, 1, n); x = rng.normal(size=n); y = np.zeros(n); lp = 0; bp = 0; fc = lo * (hi / lo) ** np.where(u < peak, u / peak, 1 - (u - peak) / (1 - peak) * .7); a = 2 * np.sin(np.pi * np.minimum(fc, 9000) / SR)
    for i in range(n): lp += a[i] * bp; h = x[i] - lp - .7 * bp; bp += a[i] * h; y[i] = bp
    e = np.where(u < peak, (u / peak) ** 2, (1 - (u - peak) / (1 - peak)) ** 1.6); y *= e; return y / np.abs(y).max()
def riser(d, f0=90, f1=700):
    t = T(d); u = t / d; p = np.cumsum(f0 * (f1 / f0) ** (u ** 1.6)) / SR * 2 * np.pi; x = sum(np.sin(p * k * (1 + .003 * j)) / k for k in (1, 2, 3) for j in (-1, 1)); y = x * .18 * u ** 2 + filt(rng.normal(size=len(t)), 1500) * u ** 3 * .5; return fade(y, .01, .012)
def clang(f=820, d=1.2, k=5, bright=1.):
    t = T(d); r = [1, 1.51, 2.23, 2.76, 3.42, 4.11, 5.43, 6.79]; x = sum(np.sin(2 * np.pi * f * q * t + i) * np.exp(-t * k * (1 + i * .55)) / (1 + i * .5 / bright) for i, q in enumerate(r)); return x / 3 + filt(rng.normal(size=len(t)), 2500) * np.exp(-t * 90) * .7
def clack(f=1500, d=.12):
    t = T(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 60) + np.sin(2 * np.pi * f * 1.62 * t) * np.exp(-t * 85) + filt(rng.normal(size=len(t)), 1200) * np.exp(-t * 130) * 1.4 + np.sin(2 * np.pi * 170 * t) * np.exp(-t * 40))
def servo(d=.3, f0=220, f1=620):
    t = T(d); u = t / d; f = f0 + (f1 - f0) * np.sin(u * np.pi / 2) ** 2; p = np.cumsum(f) / SR * 2 * np.pi; x = np.tanh(2 * np.sin(p) + .8 * np.sin(p * 2.01) + .5 * np.sin(p * 7.03)) * (.8 + .2 * np.sin(2 * np.pi * 46 * t)); return filt(x, 200, 4200) * np.sin(np.pi * u) ** .5 * .5 + filt(rng.normal(size=len(t)), 3000, 9000) * np.sin(np.pi * u) * .12
def shing(d=1.1):
    t = T(d); x = sum(np.sin(2 * np.pi * f * t * (1 + .002 * np.exp(-t * 9))) * np.exp(-t * k) for f, k in ((2650, 4), (3720, 5), (5130, 6), (6890, 8), (8420, 10))); return x / 4 * np.minimum(1, t / .012) + filt(rng.normal(size=len(t)), 4500) * np.exp(-t * 16) * .8
def hum(d, f=55):
    t = T(d); return fade(np.tanh(1.6 * (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.005 * t) + .3 * np.sin(2 * np.pi * f * 3.01 * t))) * (.85 + .15 * np.sin(2 * np.pi * 5 * t)), .1, d * .5)
MK = {}
def snd(f): MK[f.__name__[1:]] = f; return f
@snd
def _cup():
    D = 7.2; m = Mix(D); H = 1.08; e = []
    n = 26
    for i in range(n): e.append(('dr', 38, i * H / n, .05, 26 + 62 * (i / n) ** 1.5))
    for i in range(12): e.append((47, 43, .25 + i * .069, .06, 30 + i * 6))
    C = lambda t, l, v, b, *ch: e.extend([(57, [c for c in ch], t, l, v * .8), (60, [c + 12 if c < 55 else c for c in ch], t, l, v * .75), (58, b, t, l, v * .85), (48, [c + 12 for c in ch], t, l, v * .6), (47, b + 12 if b < 38 else b, t, l, v)])
    def tp(n, t, l, v=108): e.extend([(56, n, t, l, v), (61, [n, n - 12], t, l, v * .72)])
    C(H, .42, 112, 36, 48, 55, 60, 64); tp(72, H, .34); e.append(('dr', [49, 36], H, 1.5, 118))
    for q, t in ((67, 1.53), (72, 1.68), (76, 1.83)): tp(q, t, .12, 96)
    C(1.98, .4, 100, 41, 53, 57, 60, 65); tp(77, 1.98, .4); tp(76, 2.43, .2, 98); C(2.66, .85, 108, 43, 50, 55, 59, 62); tp(79, 2.66, .82, 116); e.append(('dr', 57, 2.66, 1, 88))
    for i, q in enumerate((71, 72, 74, 76, 77, 79, 81, 83)): e.append((56, q, 3.56 + i * .0585, .055, 84 + i * 4)); e.append((73, q + 12, 3.56 + i * .0585, .055, 80))
    for i in range(9): e.append((47, 43, 3.52 + i * .056, .05, 50 + 7 * i)); e.append(('dr', 38, 3.52 + i * .056, .04, 42 + 7 * i))
    C(4.03, 1.95, 116, 36, 48, 55, 60, 64); tp(84, 4.03, 1.9, 120); e += [(56, [76, 79], 4.03, 1.9, 104), ('dr', [49, 57, 36], 4.03, 2, 122), (14, [72, 79], 4.03, 2, 88), (9, [84, 88, 91, 96], 4.03, 1.5, 76)]
    m.add(orch(e, D), 0, 1., .35); m.add(boom(1.8, 46, 4), H, .55, .2); m.add(boom(1.8, 44, 3.6), 4.03, .5, .2); m.add(whoosh(.5, 300, 6000, .9), H - .46, .22)
    a = load('r-applause.mp3'); a = fade(a, .25, 1.2); m.add(a, H + .05, .16, .2); m.add(a[:int(3 * SR)] if len(a) > 3 * SR else a, 4.05, .26, .2); m.out('cup', -18, 2.0, .9)
@snd
def _yatzy():
    D = 6.4; m = Mix(D); TT = [1.64, 1.86, 2.06, 2.27, 2.48]; Z = 2.7; e = []
    for i, q in enumerate((60, 64, 67, 72, 62, 65, 69, 74, 64, 67, 71, 76, 65, 69, 72, 77)): t = .06 + i * .095; e += [(45, q, t, .09, 62 + i * 3), (13, q + 12, t, .08, 50 + i * 3)]
    for i in range(24): e.append(('dr', 38, .5 + i * .0475, .04, 14 + i * 2.6))
    for i, (t, c) in enumerate(zip(TT, ((60, 64, 67), (62, 65, 69), (64, 67, 71), (65, 69, 72), (67, 71, 74)))): e += [(61, list(c), t, .11, 92 + i * 5), (56, c[2] + 12 if i > 2 else c[2], t, .11, 96 + i * 5), (13, [c[2] + 12, c[0] + 24], t, .2, 100), ('dr', [36, 42], t, .1, 96 + i * 5), (32, c[0] - 24, t, .12, 100)]
    def hitc(t, l, v, b, *c): e.extend([(61, list(c), t, l, v), (56, [c[-1] + 12, c[1] + 12], t, l, v), (57, [x - 12 for x in c], t, l, v * .9), (66, [c[1], c[2]], t, l, v * .7), (32, b, t, l, 112), (1, [c[0], c[1], c[2]], t, l, v * .7)])
    hitc(Z, .34, 116, 36, 60, 64, 67, 72); e.append(('dr', [49, 36, 38], Z, 1.4, 124))
    for t, c, b in ((3.08, (60, 64, 67, 72), 36), (3.265, (62, 65, 69, 74), 38), (3.45, (64, 67, 72, 76), 40)): hitc(t, .13, 104, b, *c); e.append(('dr', [38, 42], t, .1, 100))
    hitc(3.73, .3, 112, 41, 65, 69, 72, 77); e.append(('dr', [49, 36], 3.73, 1, 104)); hitc(4.1, .3, 112, 43, 65, 71, 74, 79); e.append(('dr', [36, 38], 4.1, .4, 110))
    for i in range(6): e.append(('dr', [47 - i % 3 * 2], 4.28 + i * .031, .03, 84 + i * 6))
    hitc(4.47, 1.25, 122, 36, 60, 64, 67, 76); e += [('dr', [49, 57, 36], 4.47, 1.6, 126), (9, [84, 88, 91, 96], 4.47, 1.2, 84)]
    for k in range(8): t = Z + k * .185; e.append(('dr', 42 if k % 2 else 46, t, .08, 66))
    m.add(orch(e, D), 0, 1., .22); m.add(boom(1.3, 52, 6), Z, .45, .1); m.add(boom(1.3, 50, 5.5), 4.47, .35, .1); m.add(riser(1, 120, 900), Z - 1.02, .14)
    a = fade(load('r-applause.mp3'), .2, 1.2); m.add(a, Z + .08, .26, .15); m.out('yatzy', -18, 1.1, .8)
@snd
def _lv25():
    D = 7.0; m = Mix(D); H = 1.74; TT = [.38, .64, 1.02, 1.18, 1.58]; e = [(52, [38, 45, 50], 0, 1.7, 58), (43, [26, 38], 0, 1.72, 84), (44, [62, 65, 69], .2, 1.5, 54)]
    for i, (t, n) in enumerate(zip(TT, (38, 41, 45, 46, 49))): v = 88 + i * 8; e += [(116, 40, t, .6, v), (57, [n, n + 12], t, .16, v), (58, n - 12, t, .16, v), (47, 38, t, .3, v)]
    e += [(116, [36, 43], H, 1, 127), (55, [38, 50], H, .5, 104), (47, [38, 45], H, 1, 124), ('dr', [49, 57, 36], H, 2, 124), (52, [50, 57, 62, 65, 69], H, .72, 118), (57, [38, 45, 50, 53], H, .66, 118), (58, 26, H, .66, 124), (60, [57, 62, 65], H, .66, 112), (48, [62, 65, 69, 74], H, .66, 100)]
    def ch(t, l, b, c, mel, v=110): e.extend([(52, [x + 12 for x in c], t, l, v), (57, list(c), t, l, v * .9), (58, b, t, l, v), (48, [x + 12 for x in c] + [mel + 12], t, l, v * .8), (60, [mel, mel - 12], t, l, v + 8), (56, mel + (12 if mel < 72 else 0), t, l, v * .72), (43, b, t, l, v * .8)])
    ch(2.45, .58, 34, (46, 53, 58, 62), 65); ch(3.05, .56, 36, (48, 55, 60, 64), 67); ch(3.65, 2.3, 26, (50, 57, 62, 66), 69, 122)
    for t in (2.45, 2.75, 2.9, 3.05, 3.35, 3.5): e.append((116, 38, t, .4, 96)); e.append((47, 38, t, .2, 88))
    for i in range(7): e.append((47, 38, 3.23 + i * .06, .05, 60 + i * 8))
    e += [('dr', [49, 57], 3.65, 2, 120), (14, [62, 74], 2.45, 2, 104), (14, [62, 69, 74], 3.65, 2.4, 100), (116, [36, 43], 3.65, 1, 126)]
    m.add(orch(e, D), 0, 1., .5); m.add(riser(1.36, 60, 420), H - 1.38, .3, .3); m.add(boom(2.6, 38, 2.6), H, 1., .25); m.add(boom(2.2, 38, 3), 3.65, .8, .25)
    for i, t in enumerate(TT): m.add(clang(520 + i * 90, .8, 8), t, .07, .5, (-1) ** i * .4); m.add(whoosh(.22, 400, 5000, .85), t - .19, .1)
    m.add(clang(880, 2.4, 2.4), 2.45, .2, .7); m.add(shing(1.4), 2.45, .08, .6); m.out('lv25', -17, 3.0, 1.0)
@snd
def _diamond():
    D = 7.6; m = Mix(D); L = .34; S = [.72, 1.0, 1.26, 1.52, 1.78, 2.04, 2.3, 2.56]; MASK = [2.86, 3.0, 3.14]; EYE = 3.5; GO = 4.3
    m.add(whoosh(.34, 200, 3500, .92), 0, .4); m.add(boom(1.6, 42, 4), L, .9, .3); m.add(clang(240, 1.6, 4), L, .3, .5); m.add(clack(700, .2), L, .5)
    for i, t in enumerate(S):
        p = (-1) ** i * .55; m.add(servo(.24, 170 + i * 26, 430 + i * 44), t - .16, .34, .25, p); m.add(clack(900 + 130 * (i % 4), .14), t + .07, .5, .3, p); m.add(clang(430 + 70 * (i % 5), .5, 13), t + .07, .13, .4, p)
        for k in range(4): m.add(clack(1900 + 260 * k + 60 * i, .05), t - .12 + k * .045, .13, .3, -p * (k % 2 * 2 - 1))
        m.add(boom(.3, 70, 16), t + .07, .28, .1)
    for i, t in enumerate(MASK): m.add(servo(.13, 420, 900), t - .12, .26, .2); m.add(clang(620 + i * 160, .7, 9), t, .24, .4); m.add(clack(1300, .16), t, .7, .3); m.add(boom(.5, 60, 9), t, .45, .15)
    t = T(.9); p = np.cumsum(120 * 8 ** (t / .9)) / SR * 2 * np.pi; m.add(fade(np.sin(p) * .4 + np.sin(p * 1.5) * .2, .05, .2), EYE - .1, .25, .5); m.add(shing(1.3), EYE, .16, .6); m.add(hum(3.6, 52), EYE, .24, .2)
    m.add(riser(.78, 80, 1100), GO - .79, .55, .3); m.add(boom(2.6, 36, 2.5), GO, 1.15, .3); m.add(noise(1.8, 200, 7000, lambda u: np.exp(-u * 7)), GO, .4, .5); m.add(clang(300, 2.6, 2.2), GO, .16, .6); m.add(whoosh(.9, 6000, 300, .08), GO, .3, .4)
    e = [(48, [50, 57, 62], .3, 3.1, 40), (52, [50, 57], 2.4, 1.8, 52)]
    for i, t in enumerate(S): e.append((38, 38 if i % 2 == 0 else 50, t + .06, .16, 96)); e.append((116, 42, t + .07, .3, 74))
    e += [(57, [38, 45, 50], EYE, .7, 88), (58, 26, EYE, .7, 96), (57, [38, 45, 50, 54], GO, 2.1, 118), (58, 26, GO, 2.1, 122), (60, [57, 62, 66], GO, 2.1, 112), (48, [62, 66, 69, 74], GO, 2.3, 106), (52, [62, 66, 69], GO, 2.3, 112), ('dr', [49, 57], GO, 2, 112), (47, 38, GO, 1, 122)] + [(9, n, GO + .15 + i * .085, .6, 78) for i, n in enumerate((86, 90, 93, 98, 102, 98, 105))]
    m.add(orch(e, D), 0, .62, .45); m.out('diamond', -17, 2.4, 1.0)
@snd
def _skull():
    D = 6.0; m = Mix(D); UP = .5; SL = 1.95; TB = 2.55; PT = 3.45; e = [(43, [24, 36], 0, 5, 74), (52, [48, 51, 55], .2, 1.7, 56), (14, [48, 60], .02, 3, 116), (44, [60, 61], .4, 1.45, 60)]
    e += [(116, 36, TB, 1, 118), (47, 36, TB, 1, 112), (14, [43, 55], PT, 2.4, 108), (52, [44, 48, 51], TB, 1.0, 74), (57, [36, 43, 48], TB, .7, 96), (52, [43, 47, 53], PT, 1.7, 78), (58, 24, PT, 1.6, 92)]
    m.add(orch(e, D), 0, .9, .6); w = noise(5.4, 150, 900, lambda u: np.sin(np.pi * u) ** .7) * (.6 + .4 * np.sin(2 * np.pi * .45 * T(5.4) + 1)); m.add(w, 0, .22, .4); m.add(whoosh(.9, 120, 1200, .5), UP - .3, .4, .4)
    m.add(whoosh(.34, 500, 8000, .8), SL - .27, .75, .3); m.add(shing(1.6), SL, .42, .6); m.add(boom(.9, 48, 6), SL + .02, .55, .2); m.add(boom(2., 40, 3.6), TB, 1., .3); m.add(noise(.7, 80, 1500, lambda u: np.exp(-u * 9)), TB, .7, .2)
    for i in range(9): m.add(clack(500 + 90 * (i % 3), .07), TB + .12 + i * .07 + rng.uniform(0, .02), .16 * .85 ** i, .3)
    for i in range(6): t0 = PT + .35 + i * .16; t = T(.16); f = 96 - i * 4; x = filt(np.sign(np.sin(2 * np.pi * f * t)) * .6 + rng.normal(size=len(t)) * .25, 90, 1100) * np.sin(np.pi * t / .16) ** 1.4; m.add(x, t0, .55 * (1 - i * .08), .7)
    m.out('skull', -18, 2.8, .9)
@snd
def _rainbow():
    D = 6.2; m = Mix(D); e = []; SC = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96]; W = [.95, 1.1, 1.25, 1.4, 1.55, 1.7]; LK = 2.35
    for i in range(16): e.append((46, SC[i], .12 + i * .05, .7, 54 + i * 3))
    for i, t in enumerate(W): e += [(46, [60 + [0, 4, 7, 12, 16, 19][i]], t, 1, 96), (9, 84 + [0, 4, 7, 12, 16, 19][i] - 12 * (i > 3), t, .8, 82), (45, 60 + [0, 4, 7, 12, 16, 19][i], t, .2, 90)]
    e += [(48, [55, 60, 64], .2, 2.1, 44), (48, [53, 57, 60, 65], 1.6, .7, 66)]
    for i in range(14): e.append((46, SC[i + 2], 1.86 + i * .034, .5, 66 + i * 3))
    e += [(48, [48, 55, 60, 64, 67, 72], LK, 1.5, 100), (60, [55, 60, 64], LK, 1.5, 84), (73, [84], LK, .7, 88), (73, 88, LK + .75, .7, 84), ('dr', 49, LK, 2, 74), (9, [84, 88, 91], LK, 1.4, 92), (47, 48, LK, 1, 80), (48, [53, 57, 65, 69], LK + 1.5, .62, 88), (73, 89, LK + 1.5, .6, 84), (48, [48, 55, 64, 67, 76], LK + 2.1, 1.3, 90), (73, 91, LK + 2.1, 1.2, 86), (46, [72, 76, 79, 84], LK + 2.1, 1.3, 84)]
    for i in range(12): e.append((9, SC[4 + (i * 5) % 12], LK + .4 + i * .2, .5, 50 + (i * 13) % 20))
    m.add(orch(e, D), 0, 1., .4); m.add(boom(1.4, 55, 5), LK, .25, .2)
    for i, t in enumerate(W): m.add(whoosh(.4, 500, 6000, .4), t - .1, .1, .4, i / 2.5 - 1)
    m.out('rainbow', -19, 2.2, 1.0)
@snd
def _lol():
    D = 4.7; m = Mix(D); m.add(fade(load('lol.mp3', 0, 2.1), .002, .14), 0, 1., .05); t = T(.16); m.add(np.sin(2 * np.pi * np.cumsum(320 + 900 * (t / .16)) / SR) * np.exp(-t * 14), 2.07, .5, .1)
    for i, (x, g) in enumerate(((2.34, 1), (2.56, .7), (2.76, .5), (2.94, .36))): m.add(clack(1500, .1), x, .55 * g, .15); m.add(clack(1900, .08), x + .055, .4 * g, .15)
    c = load('r-crickets.mp3'); c = fade(c[:int(1.6 * SR)], .2, .5); m.add(c, 3.02, .3, .1); m.out('lol', -19, .8, .4)
if __name__ == '__main__':
    for n in sys.argv[1:] or MK: MK[n]()
