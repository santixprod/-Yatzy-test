# смягчение фонов тем: python tools/soft.py <папка исходных th-*.webp> → ae/bg/th-*.webp
# Фон — это фон: лёгкая расфокусировка, меньше контраста и насыщенности, без ярких бликов под текстом. Образцы *-s.webp не трогаем.
import sys, os, glob
import numpy as np
from PIL import Image, ImageFilter
# тема: (радиус размытия при ширине 720, сжатие контраста, насыщенность)
P = {'xmas': (4.2, .2, .88), 'lv20': (5.5, .3, .84), 'lux': (5.5, .3, .8), 'royal': (4, .2, .9), 'cyber': (5.5, .26, .8), 'coffee': (5, .28, .86), 'forest': (4.5, .24, 1), 'sakura': (5, .3, .84), 'arctic': (4, .2, .95),
     'volcano': (4, .2, .85), 'nebula': (5, .28, .78), 'aurora': (4, .2, .82), 'ocean': (3.5, .16, .92), 'snow': (3.5, .2, .95), 'retro': (3, .2, .78), 'midnight': (2.5, .2, .9), 'dusk': (3, .24, .8)}
src = sys.argv[1]; out = os.path.dirname(os.path.abspath(__file__)) + '/../ae/bg/'
for f in sorted(glob.glob(src + '/th-*.webp')):
    n = os.path.basename(f)[3:-5]
    if n.endswith('-s') or n not in P: continue
    r, k, s = P[n]; im = Image.open(f).convert('RGB').filter(ImageFilter.GaussianBlur(r)); a = np.asarray(im).astype(np.float32) / 255
    g = (a @ np.array([.3, .59, .11], np.float32))[..., None]; a = g + (a - g) * s                       # насыщенность
    m = np.asarray(im.filter(ImageFilter.GaussianBlur(90))).astype(np.float32) / 255; m = m.mean(2, keepdims=True) * .1 + m * .9
    a = a + (m - a) * k                                                                                    # к общему тону места
    a += np.random.default_rng(1).normal(0, .006, a.shape[:2] + (1,))                                      # зерно от полос на градиентах
    Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8)).save(out + 'th-' + n + '.webp', quality=80, method=6); print(n, os.path.getsize(out + 'th-' + n + '.webp') // 1024, 'КБ', end=' · ')

# кнопки: середина под текстом гладкая, рисунок остаётся по краям. python tools/soft.py <фоны> <исходные кнопки *-bt.webp>
B = {'volcano': (16, .5, .82), 'nebula': (14, .5, .85), 'aurora': (10, .4, .92), 'ocean': (9, .35, 1), 'arctic': (8, .3, 1), 'lux': (6, .3, 1)}
if len(sys.argv) > 2:
    for n, (r, k, d) in B.items():
        im = Image.open(f'{sys.argv[2]}/{n}-bt.webp').convert('RGBA'); w, h = im.size; a = np.asarray(im).astype(np.float32)
        c = np.asarray(im.convert('RGB').filter(ImageFilter.GaussianBlur(r))).astype(np.float32); mean = c[int(h * .35):int(h * .65), int(w * .2):int(w * .8)].mean((0, 1)); c = (c + (mean - c) * k) * d
        x = np.abs(np.linspace(-1, 1, w))[None, :]; y = np.abs(np.linspace(-1, 1, h))[:, None]
        t = np.clip((.86 - x) / .16, 0, 1) * np.clip((.56 - y) / .22, 0, 1); t = (t * t * (3 - 2 * t))[..., None]
        a[..., :3] = a[..., :3] * (1 - t) + c * t
        Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(f'{out}../kit/{n}-bt.webp', quality=86, method=6)
