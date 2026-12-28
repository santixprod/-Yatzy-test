# украшения и значки тем: python tools/dc.py <папка dc-*.png, ic-*.png> [имена] → ae/dc/<имя>.webp (вырезано по зелёному/пурпурному фону, обрезано по предмету)
import sys, os, glob, numpy as np
from PIL import Image
from scipy import ndimage as nd
src = sys.argv[1]; out = os.path.dirname(os.path.abspath(__file__)) + '/../ae/dc/'; os.makedirs(out, exist_ok=True); want = sys.argv[2:]
for f in sorted(glob.glob(src + '/dc-*.png') + glob.glob(src + '/ic-*.png')):
    n = os.path.basename(f)[:-4]
    if want and not any(n.startswith(w) or n.startswith('dc-' + w) or n.startswith('ic-' + w) for w in want): continue
    a = np.asarray(Image.open(f).convert('RGB'), float) / 255; a = a[75:, 110:] if n == 'dc-lux-claw' else a; key = np.median(np.concatenate([a[:5].reshape(-1, 3), a[-5:].reshape(-1, 3), a[:, :5].reshape(-1, 3)]), 0)
    hi = [1] if key[1] > max(key[0], key[2]) else [0, 2]; lo = [i for i in range(3) if i not in hi]; sp = np.min(a[..., hi], -1) - np.max(a[..., lo], -1); ks = np.min(key[hi]) - np.max(key[lo])
    al = 1 - np.clip((sp / ks - .1) / .5, 0, 1); lim = np.max(a[..., lo], -1); c = np.where((al < 1)[..., None], np.clip((a - key * (1 - al)[..., None]) / np.maximum(al, .25)[..., None], 0, 1), a)
    near = nd.binary_dilation(al < .5, iterations=4)
    for i in hi: c[..., i] = np.where(near | (al < 1), np.minimum(c[..., i], np.max(c[..., lo], -1) + .02), c[..., i])
    lab, k = nd.label(al > .3); sz = nd.sum(al > .3, lab, range(1, k + 1)); al = al * np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > max(sz) * .02]) if k else al
    ys, xs = np.where(al > .1); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; q = np.dstack([c * al[..., None], al])[y0:y1, x0:x1]; M = 144 if n.startswith('ic-') else next((v for k, v in dict(top=1100, reef=1100, pile=1100, head=760, kraken=820, fox=760, arm=520, tail2=480, tent=300, turtle=520, fish=180, claw=300).items() if n.endswith('-' + k)), 560)
    s = min(1, M / max(q.shape[:2])); h, w = max(1, round(q.shape[0] * s)), max(1, round(q.shape[1] * s)); r = np.dstack([np.asarray(Image.fromarray(q[..., i].astype('float32')).resize((w, h), Image.LANCZOS)) for i in range(4)]); A = np.clip(r[..., 3:], 0, 1); r = np.dstack([np.clip(np.where(A > .004, r[..., :3] / np.maximum(A, .004), 0), 0, 1), A])
    if n.startswith('dc-') and not n.endswith('-bit'):  # мягкая тень запечена: телефон не считает её на каждом кадре
        P = 16; r = np.pad(r, ((P if 'btn' in n or 'gear' in n else 0, P + 8), (P, 0 if 'corner' in n or any(k in n for k in ('head', 'kraken', 'fox', 'arm', 'tail2')) else P), (0, 0))); sh = np.clip(nd.gaussian_filter(np.roll(r[..., 3], 9, 0), 7), 0, 1) * .42; A = r[..., 3:]; o = A + sh[..., None] * (1 - A); rgb = (r[..., :3] * A + np.array([.13, .03, .08]) * sh[..., None] * (1 - A)) / np.maximum(o, .003); r = np.clip(np.dstack([rgb, o]), 0, 1); h, w = r.shape[:2]
    Image.fromarray((r * 255).round().astype('uint8')).save(out + n + '.webp', quality=86, method=6); print(n, w, h, os.path.getsize(out + n + '.webp') // 1024, 'КБ')
# материалы: mt-<тема>2 — стол, 3 — кнопка, 4 — панель
for f in sorted(glob.glob(src + '/mt-*[234].png')):
    t, k = os.path.basename(f)[3:-5], os.path.basename(f)[-5]
    if want and t not in want: continue
    im = Image.open(f).convert('RGB'); im.thumbnail((720, 720))
    if k == '4': im = im.resize((520, 520), Image.LANCZOS); t2 = Image.new('RGB', (1040, 1040)); t2.paste(im, (0, 0)); t2.paste(im.transpose(0), (520, 0)); t2.paste(t2.crop((0, 0, 1040, 520)).transpose(1), (0, 520)); im = t2  # зеркально — без шва
    g = f'{out}m-{t}-' + {'2': 'tray', '3': 'btn', '4': 'panel'}[k] + '.webp'; im.save(g, quality=62 if k == '4' else 78, method=6); print(t, k, os.path.getsize(g) // 1024, 'КБ')
# рельеф на весь экран: mt-<тема>7 → m-<тема>-bg.webp
for f in sorted(glob.glob(src + '/mt-*7.png')):
    t = os.path.basename(f)[3:-5]
    if want and t not in want: continue
    im = Image.open(f).convert('RGB'); a = np.asarray(im, float); L = a.mean(-1); b = nd.gaussian_filter(L, 60); k = np.clip(b.mean() / np.maximum(b, 1), .35, 1.5)[..., None]; a = np.clip(a * k, 0, 255)  # ровный свет: без ярких пятен под текстом
    g = f'{out}m-{t}-bg.webp'; Image.fromarray(a.astype('uint8')).resize((900, round(900 * im.height / im.width)), Image.LANCZOS).save(g, quality=74, method=6); print(t, 'bg', os.path.getsize(g) // 1024, 'КБ')
