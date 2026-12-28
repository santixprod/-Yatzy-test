# предметы для сундуков и рюкзака: python tools/items.py <папка it-*.png> <папка снимков питомцев> → ae/pv/*.webp
# it-*: вырезаем по зелёному фону; питомцы — снимки настоящих 3D-моделей, уже прозрачные
import sys, os, glob, numpy as np
from PIL import Image
from scipy import ndimage as nd
out = os.path.dirname(os.path.abspath(__file__)) + '/../ae/pv/'; os.makedirs(out, exist_ok=True)
def save(rgba, name, M, q=86):
    ys, xs = np.where(rgba[..., 3] > .06); r = rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy(); r[..., :3] *= r[..., 3:]
    s = min(1, M / max(r.shape[:2])); h, w = round(r.shape[0] * s), round(r.shape[1] * s)
    r = np.dstack([np.asarray(Image.fromarray(r[..., i].astype('float32')).resize((w, h), Image.LANCZOS)) for i in range(4)]); A = np.clip(r[..., 3:], 0, 1); r = np.dstack([np.clip(np.where(A > .004, r[..., :3] / np.maximum(A, .004), 0), 0, 1), A])
    Image.fromarray((r * 255).round().astype('uint8')).save(out + name + '.webp', quality=q, method=6); print(name, w, h, os.path.getsize(out + name + '.webp') // 1024, 'КБ')
for f in sorted(glob.glob(sys.argv[1] + '/it-*.png')):
    a = np.asarray(Image.open(f).convert('RGB'), float) / 255; key = np.median(np.concatenate([a[:5].reshape(-1, 3), a[:, :5].reshape(-1, 3), a[:, -5:].reshape(-1, 3)]), 0)
    sp = a[..., 1] - np.maximum(a[..., 0], a[..., 2]); ks = key[1] - max(key[0], key[2])
    hue = sp / np.maximum(a[..., 1], .05) / (ks / key[1])  # доля зелёного независимо от яркости: тень на фоне тоже фон
    al = 1 - np.clip((np.maximum(hue, sp / ks) - .3) / .45, 0, 1); al = nd.gaussian_filter(nd.grey_erosion(al, 3), .6)
    lab, k = nd.label(al > .4); sz = nd.sum(al > .4, lab, range(1, k + 1)); al *= nd.binary_dilation(np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > max(sz) * .02]), iterations=3)
    c = a.copy(); c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]) * 1.02)  # зелёный отсвет долой
    n = os.path.basename(f)[:-4]
    if n == 'it-egg-w': c[..., 1] = np.minimum(c[..., 1], c[..., 0] * .93 + .01)
    save(np.dstack([c, al]), n, 420 if 'chest' in n or 'egg' in n else 240)
for f in sorted(glob.glob(sys.argv[2] + '/[a-z]*.png')) if len(sys.argv) > 2 else []:
    n = os.path.basename(f)[:-4]
    if len(n) > 2: save(np.asarray(Image.open(f).convert('RGBA'), float) / 255, 'pet-' + n, 300)
