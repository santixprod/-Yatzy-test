# обводки из картинок: python tools/fr.py <папка fr-*.png> [имена] → ae/fr/<имя>.webp
# вырезаем фон по его цвету (чёрный — как свечение), находим отверстие, приводим его к одному размеру и центру
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
src = sys.argv[1]; root = os.path.dirname(os.path.abspath(__file__)) + '/../'; out = root + 'ae/fr/'; os.makedirs(out, exist_ok=True)
BG = dict(cosmic='k', crown='g', dragonf='k', ice='k', fire='k', laurel='m', nylights='m', szlove='g', szflow='k', szsnow='k', bronze='m', mintf='m', tape='g', steel='m', wavef='m', duskf='k', gold='m', neon='k', sakura='g', rainbow='k', lv10='m')
DARK = dict(cosmic=.42, fire=.55)  # чёрный фон со свечением: темнее порога и связано с фоном — это свет, а не предмет
RIM = dict(cosmic=1.27)  # до какого радиуса (в долях отверстия) кольцо точно сплошное
TIGHT = dict(szflow=1.08, nylights=1.04, laurel=1.02, crown=1.02)  # подтянуть кольцо к аватарке
OUT = dict(bronze=1.262)  # дальше этого радиуса — тень от предмета, убираем
SIZE, HOLE = 384, .57  # сторона картинки и доля отверстия (вокруг остаётся место короне, хвосту, огню)
for n in sys.argv[2:] or BG:
    f = f'{src}/fr-{n}.png'
    if not os.path.exists(f): print(n, 'нет картинки'); continue
    a = np.asarray(Image.open(f).convert('RGB'), float) / 255; H, W = a.shape[:2]; r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = BG[n]
    if k == 'k':  # чёрный фон: прозрачность = яркость, внутри предмета — сплошная
        m = nd.gaussian_filter(a.max(-1), .6); T = DARK.get(n, .14); low = m < T; lab_, _ = nd.label(low); ids = set(np.unique(np.concatenate([lab_[0], lab_[-1], lab_[:, 0], lab_[:, -1]]))) | {lab_[H // 2, W // 2]}; ids.discard(0)
        bgm = np.isin(lab_, list(ids)); dist = nd.distance_transform_edt(~bgm); body = np.clip(dist / 2.5, 0, 1); mm = a.max(-1); glow = np.clip(mm * 1.15 - .05, 0, 1); al = np.maximum(glow, body); c = np.where((body < 1)[..., None], a / np.maximum(mm, .06)[..., None] * (1 - body)[..., None] + a * body[..., None], a)
    else:
        key = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0); hi = [1] if k == 'g' else [0, 2]; lo = [i for i in range(3) if i not in hi]
        sp = np.min(a[..., hi], -1) - np.max(a[..., lo], -1); ks = np.min(key[hi]) - np.max(key[lo]); al = 1 - np.clip((sp / ks - .12) / .55, 0, 1); c = a.copy(); lim = np.max(a[..., lo], -1)
        for i in hi: c[..., i] = np.where(al < 1, np.minimum(c[..., i], lim + .06), c[..., i])
        c = np.where((al < 1)[..., None], np.clip((a - key * (1 - al)[..., None]) / np.maximum(al, .2)[..., None], 0, 1) * .5 + c * .5, c)
        for i in hi: c[..., i] = np.where(al < 1, np.minimum(c[..., i], np.max(c[..., lo], -1) + .06), c[..., i])
    # отверстие: пустая область вокруг середины; радиус — по лучам (медиана), центр — подгонкой окружности
    solid = al > .5; cy, cx = H / 2, W / 2
    for _ in range(6):
        P = []
        for t in np.linspace(0, 2 * np.pi, 180, endpoint=False):
            for q in np.arange(W * .1, W * .5, .5):
                y, x = int(cy + q * np.sin(t)), int(cx + q * np.cos(t))
                if not (0 <= y < H and 0 <= x < W): break
                if solid[y, x]: P.append((x, y)); break
        P = np.array(P, float); A = np.c_[2 * P, np.ones(len(P))]; w = np.ones(len(P))
        for _ in range(8):
            s = np.linalg.lstsq(A * w[:, None], (P ** 2).sum(1) * w, rcond=None)[0]; R = np.sqrt(s[2] + s[0] ** 2 + s[1] ** 2); e = np.hypot(P[:, 0] - s[0], P[:, 1] - s[1]) - R; w = 1 / (1 + (e / (W * .01)) ** 2)
        cx, cy = s[0], s[1]
    if n in RIM: rr = np.hypot(np.arange(W)[None] - cx, np.arange(H)[:, None] - cy) / R; z = (rr > .99) & (rr < RIM[n]); al[z] = 1; c[z] = a[z]
    al[np.hypot(np.arange(W)[None] - cx, np.arange(H)[:, None] - cy) < R * .80] = 0
    if n in OUT: al[np.hypot(np.arange(W)[None] - cx, np.arange(H)[:, None] - cy) > R * OUT[n]] = 0
    half = R / HOLE * TIGHT.get(n, 1); box = (cx - half, cy - half, cx + half, cy + half); im = Image.fromarray((np.dstack([np.clip(c, 0, 1), al]) * 255).round().astype('uint8'))
    pm = np.asarray(im, float); pm[..., :3] *= pm[..., 3:] / 255; big = Image.fromarray(pm.round().astype('uint8')).transform((SIZE * 2, SIZE * 2), Image.EXTENT, box, Image.BICUBIC).resize((SIZE, SIZE), Image.BOX)
    q = np.asarray(big, float); q[..., :3] = np.where(q[..., 3:] > 0, q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0); Image.fromarray(np.clip(q, 0, 255).astype('uint8')).save(out + n + '.webp', quality=86, method=6)
    e2 = np.concatenate([q[0, :, 3], q[-1, :, 3], q[:, 0, 3], q[:, -1, 3]]); print(f'{n:9s} центр {cx / W:.3f},{cy / H:.3f} отверстие {R / W:.3f} край {(e2 > 60).mean():.2f}', os.path.getsize(out + n + '.webp') // 1024, 'КБ')
