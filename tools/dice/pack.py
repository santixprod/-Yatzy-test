# python3 tools/dice/pack.py <папка с .raw> — собирает ae/dice: развёртки граней, крупные превью и общий лист мелких (порядок — LIST в dice-tex.js)
import sys, os, math, json
import numpy as np
from PIL import Image
src = sys.argv[1]; root = os.path.dirname(os.path.abspath(__file__)) + '/../../'; out = root + 'ae/dice/'; os.makedirs(out, exist_ok=True)
new = {f[:-6] for f in os.listdir(src) if f.endswith('.f.raw')}
names = sorted(new | {f[:-7] for f in os.listdir(out) if f.endswith('-b.webp')})  # остальные кубики берём готовыми
def rd(p, w, h): return np.frombuffer(open(p, 'rb').read(), np.uint8).reshape(h, w, 4)[::-1].copy()
def side(p, k): return int(round(math.sqrt(os.path.getsize(p) / 4 * k)))
thumbs = []; C = 168
for n in names:
    if n not in new: thumbs.append(Image.open(out + n + '-b.webp').convert('RGBA').resize((C, C), Image.LANCZOS)); continue
    F = side(f'{src}/{n}.f.raw', 1.5) // 3; a = rd(f'{src}/{n}.f.raw', F * 3, F * 2)[..., :3]
    y, x = np.mgrid[0:F, 0:F]; u = (x + .5) / F * 2 - 1; v = (y + .5) / F * 2 - 1; r = .335; m = 1 - (.062 if n in ('ember', 'lava', 'obsidian', 'bone', 'szfrost', 'legend', 'cyber', 'diamond', 'prism', 'party', 'toxic', 'ruby') else .034) - r  # за скруглением угла — цвет края: в полёте грань квадратная
    dx = np.abs(u) - m; dy = np.abs(v) - m; ox = np.maximum(dx, 0); oy = np.maximum(dy, 0); l = np.hypot(ox, oy); k = np.where(l > r, r / np.maximum(l, 1e-6), 1)
    sx = np.where(dx > 0, np.sign(u) * (m + ox * k), u); sy = np.where(dy > 0, np.sign(v) * (m + oy * k), v)
    ix = np.clip(((sx + 1) / 2 * F).astype(int), 0, F - 1); iy = np.clip(((sy + 1) / 2 * F).astype(int), 0, F - 1)
    for j in range(2):
        for i in range(3): t = a[j * F:(j + 1) * F, i * F:(i + 1) * F].copy(); a[j * F:(j + 1) * F, i * F:(i + 1) * F] = t[iy, ix]
    Image.fromarray(a).save(out + n + '.webp', quality=86, method=6)
    T = side(f'{src}/{n}.t.raw', 1); t = Image.fromarray(rd(f'{src}/{n}.t.raw', T, T)); t.save(out + n + '-b.webp', quality=86, method=6); thumbs.append(t.resize((C, C), Image.LANCZOS))
R = math.ceil(len(names) / 6); S = Image.new('RGBA', (C * 6, C * R))
for i, t in enumerate(thumbs): S.paste(t, (C * (i % 6), C * (i // 6)))
S.save(out + 'all.webp', quality=88, method=6)
open(root + 'dice-tex.js', 'w').write("// Создано tools/dice/pack.py — порядок кубиков на листе ae/dice/all.webp (6 в ряд)\nexport const DTEX = " + json.dumps(names) + ";\n")
print(len(names), 'кубиков,', sum(os.path.getsize(out + f) for f in os.listdir(out)) // 1024, 'КБ')
