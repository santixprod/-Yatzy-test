# детали интерфейса тем: python tools/kit.py <папка kt-*.png> [темы] → ae/kit/<тема>-{pn,bt,tr,or}.webp
# фон одноцветный (зелёный или малиновый) — вырезаем по цвету, у плашек оставляем только сам предмет
import sys, os, glob, numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage as nd
src = sys.argv[1]; root = os.path.dirname(os.path.abspath(__file__)) + '/../'; out = root + 'ae/kit/'; os.makedirs(out, exist_ok=True)
W_ = dict(pn=420, bt=640, tr=720, **{'or': 780}); names = sys.argv[2:] or sorted({os.path.basename(f)[3:-7] for f in glob.glob(src + '/kt-*-pn.png')})
CROP = dict(cyber=(.272, .742), midnight=(.276, .732))  # поле для кубиков: только средний отсек
MIR = dict(volcano=(0, .485), coffee=(.39, 1))  # нарисован только кусок полосы: берём его и отражаем
CALM = {'nebula', 'retro', 'cyber', 'dusk', 'aurora'}  # самые яркие темы: гасим в самой картинке, а не фильтром в браузере
def quiet(im, t):
    a = im.getchannel('A'); r = ImageEnhance.Color(im.convert('RGB')).enhance(.8); r = ImageEnhance.Brightness(r).enhance(.88 if t in ('bt', 'or') else 1); r.putalpha(a); return r
def cut(f, t):
    a = np.asarray(Image.open(f).convert('RGB'), float) / 255; cr = next((v for q, v in CROP.items() if f'kt-{q}-tr.' in f), None); edge = np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3)]) 
    # какой ключ: зелёный или малиновый — по краям картинки
    gr = np.mean(edge[:, 1] - np.maximum(edge[:, 0], edge[:, 2]) > .25); mg = np.mean(np.minimum(edge[:, 0], edge[:, 2]) - edge[:, 1] > .25); hi, lo = ([1], [0, 2]) if gr >= mg else ([0, 2], [1])
    if max(gr, mg) < .15: print('  фон не одноцветный', f); return None
    sp = np.min(a[..., hi], -1) - np.max(a[..., lo], -1); es = np.min(edge[:, hi], -1) - np.max(edge[:, lo], -1); ks = np.median(es[es > .25]); al = 1 - np.clip((sp / ks - .14) / .5, 0, 1)
    if t != 'or':  # сплошной предмет: берём самый большой кусок и заливаем дырки
        lab, n = nd.label(al > .5); k = 1 + np.argmax(nd.sum(al > .5, lab, range(1, n + 1))); m = nd.binary_fill_holes(lab == k); m = nd.binary_opening(m, iterations=5); al = np.clip(nd.gaussian_filter(nd.binary_erosion(m, iterations=2).astype(float), .8) * 1.15 - .07, 0, 1); inside = nd.binary_erosion(m, iterations=9)
    else: lab, n = nd.label(al > .4); sz = nd.sum(al > .4, lab, range(1, n + 1)); al = al * (np.isin(lab, 1 + np.where(sz > 60)[0]) | (al < .4)); inside = nd.binary_erosion(al > .97, iterations=2)
    c = a.copy(); lim = np.max(a[..., lo], -1) + .04
    for i in hi: c[..., i] = np.where(inside, c[..., i], np.minimum(c[..., i], lim))  # цветной отсвет фона по краям
    ys, xs = np.where(al > .5); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    if cr: x0, x1 = int(cr[0] * a.shape[1]), int(cr[1] * a.shape[1])
    if cr:  # скругляем углы: рядом были соседние отсеки
        hh, ww = y1 - y0, x1 - x0; rr = hh * .15; Y, X = np.mgrid[0:hh, 0:ww]; d = np.hypot(np.maximum(rr - np.minimum(X, ww - 1 - X), 0), np.maximum(rr - np.minimum(Y, hh - 1 - Y), 0)); al[y0:y1, x0:x1] *= np.clip(rr - d, 0, 1)
    if t == 'or': cx = np.where((al > .5).sum(0) > 3)[0]; x0, x1 = cx[0], cx[-1] + 1; y0 = max(0, y0 - 2)
    k = next((v for q, v in MIR.items() if f'kt-{q}-or.' in f), None) if t == 'or' else None
    if k: p = np.dstack([c, al])[y0:y1, int(k[0] * a.shape[1]):int(k[1] * a.shape[1])]; return Image.fromarray((np.hstack([p, p[:, ::-1]]) * 255).round().astype('uint8'))
    return Image.fromarray((np.dstack([c, al])[y0:y1, x0:x1] * 255).round().astype('uint8'))
for n in names:
    s = []
    for t, w in W_.items():
        f = f'{src}/kt-{n}-{t}.png'; im = cut(f, t) if os.path.exists(f) else None
        if im is None: continue
        im = im.resize((w, {'pn': 420, 'tr': 400, 'bt': 88}.get(t) or round(w * im.height / im.width)), Image.LANCZOS); im = quiet(im, t) if n in CALM else im; o = f'{out}{n}-{t}.webp'; im.save(o, quality=80, method=6, alpha_quality=80); s.append(f'{t} {im.width}x{im.height} {os.path.getsize(o) // 1024}К')
    print(n.ljust(9), ' '.join(s))
