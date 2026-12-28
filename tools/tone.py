# цвета окна профиля из картинки фона: python tools/tone.py → scene-tone.js
import glob, os, json, colorsys, numpy as np
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)) + '/../'
def hx(h, l, s): return '#%02x%02x%02x' % tuple(round(255 * v) for v in colorsys.hls_to_rgb(h % 1, l, s))
def lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; c = [v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4 for v in c]; return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
ACC = {'lv30': .125, 'cup': .94, 'royal': .125, 'robot': .52, 'galaxy': .09, 'phoenix': .1, 'train': .11, 'library': .1, 'nynight': .12, 'dragon': .03, 'fireflies': .47}  # выбранный вручную тон кнопок
o = {}
for f in sorted(glob.glob(D + 'ae/bg/st-*-s.webp')):
    n = os.path.basename(f)[3:-7]; a = np.asarray(Image.open(f).convert('RGB').resize((48, 40)), float).reshape(-1, 3) / 255
    H = np.array([colorsys.rgb_to_hls(*p) for p in a]); w = H[:, 2] * (1 - abs(2 * H[:, 1] - 1))
    hist = np.zeros(36); np.add.at(hist, (H[:, 0] * 36).astype(int) % 36, w); sm = hist + .6 * (np.roll(hist, 1) + np.roll(hist, -1)); base = (sm.argmax() + .5) / 36
    b = H[:, 1] > .42; h2 = np.zeros(36); np.add.at(h2, (H[b, 0] * 36).astype(int) % 36, w[b]); ac = ACC.get(n, (h2.argmax() + .5) / 36 if h2.sum() else base); s = min(.55, max(.16, float(np.average(H[:, 2], weights=w + 1e-6)) * .7))
    acc = hx(ac, .68, .82); o[n] = {'bg': hx(base, .075, s), 'panel': hx(base, .135, s * .9), 'line': hx(base, .24, s * .7), 'ink': hx(base, .965, .5), 'mute': hx(base, .74, .24), 'acc': acc, 'on-acc': hx(ac, .09, .7)}
    c = lambda x, y: (max(lum(x), lum(y)) + .05) / (min(lum(x), lum(y)) + .05)
    r = c(o[n]['mute'], o[n]['panel']), c(o[n]['acc'], o[n]['on-acc']), c(o[n]['acc'], o[n]['panel'])
    if min(r) < 5: print('слабый контраст', n, [round(v, 1) for v in r])
open(D + 'scene-tone.js', 'w').write('// Создано tools/tone.py — руками не править\nexport const TONE = ' + json.dumps(o, separators=(',', ':')) + ';\n'); print(len(o))
