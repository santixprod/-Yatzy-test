# python3 tools/dice/check.py [папка с .raw] — читаемость граней на реальном размере (32 px): контраст точек, чистота поля и «чтение» числа
import sys, os, math
import numpy as np
from PIL import Image
root = os.path.dirname(os.path.abspath(__file__)) + '/../../'; src = sys.argv[1] if len(sys.argv) > 1 else None
G = .47; P = {1: [(0, 0)], 2: [(G, G), (-G, -G)], 3: [(G, G), (0, 0), (-G, -G)], 4: [(x, y) for x in (-G, G) for y in (-G, G)]}
P[5] = P[4] + [(0, 0)]; P[6] = P[4] + [(-G, 0), (G, 0)]; ALL = P[6] + [(0, 0)]
if src: names = sorted(f[:-6] for f in os.listdir(src) if f.endswith('.f.raw'))
else: names = sorted(f[:-5] for f in os.listdir(root + 'ae/dice') if f.endswith('.webp') and not f.endswith('-b.webp') and f != 'all.webp')
def load(n):
    if not src: return Image.open(root + f'ae/dice/{n}.webp').convert('RGB')
    b = open(f'{src}/{n}.f.raw', 'rb').read(); k = round(math.sqrt(len(b) / 4 / 6)); return Image.frombytes('RGBA', (k * 3, k * 2), b).transpose(Image.FLIP_TOP_BOTTOM).convert('RGB')
def lab(a):
    a = a / 255.; a = np.where(a > .04045, ((a + .055) / 1.055) ** 2.4, a / 12.92); M = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]]); x = a @ M.T / np.array([.9505, 1, 1.089]); f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
N = 32; y, x = np.mgrid[0:N, 0:N]; u = (x + .5) / N * 2 - 1; v = -((y + .5) / N * 2 - 1); bad = []
print('кубик        ΔL мин  шум поля  узнано')
for n in names:
    im = load(n); F = im.width // 3; dl = []; ns = []; okc = 0
    for k in range(1, 7):
        i, j = (k - 1) % 3, (k - 1) // 3; a = lab(np.asarray(im.crop((i * F, j * F, i * F + F, j * F + F)).resize((N, N), Image.BOX), float))
        d = np.min([np.hypot(u - px, v - py) for px, py in P[k]], 0); fld = (d > (.5 if k == 1 else .3)) & (np.maximum(abs(u), abs(v)) < .68); bg = np.median(a[fld], 0); ns.append(a[fld][:, 0].std())
        dist = lambda c, r: np.median(a[np.hypot(u - c[0], v - c[1]) < r], 0); pts = [dist(c, .3 if k == 1 else .15) for c in P[k]]; dl.append(min(abs(p[0] - bg[0]) for p in pts))
        on = tuple(np.linalg.norm(dist(c, .3 if k == 1 and c == (0, 0) else .15) - bg) > 28 for c in ALL); okc += on == tuple(any(np.hypot(c[0] - q[0], c[1] - q[1]) < .01 for q in P[k]) for c in ALL)
    f = '' if min(dl) >= 28 and max(ns) <= 13 and okc == 6 else '  ← плохо'; print(f'{n:12s} {min(dl):5.0f} {max(ns):8.1f} {okc:6d}/6{f}'); f and bad.append(n)
print('плохо:', bad or 'нет'); sys.exit(bool(bad))
