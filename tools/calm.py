# спокойная подложка темы вместо картинки: только цвет и свет, без предметов. python tools/calm.py <папка th-*.png> → ae/bg/th-*.webp
import sys, os, glob, numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1]; out = os.path.dirname(os.path.abspath(__file__)) + '/../ae/bg/'; rng = np.random.default_rng(7)
for f in sorted(glob.glob(src + '/th-*.png')):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGB').resize((72, 128), Image.BOX); a = np.asarray(im, float); pad = np.pad(a, ((40, 40), (40, 40), (0, 0)), 'edge'); b = np.asarray(Image.fromarray(pad.astype('uint8')).filter(ImageFilter.GaussianBlur(17)), float)[40:-40, 40:-40]
    row = b.mean(1, keepdims=True); b = row * .55 + b * .45  # почти вертикальный переход, чуть живой по ширине
    big = np.asarray(Image.fromarray(np.clip(b, 0, 255).astype('uint8')).resize((432, 768), Image.BICUBIC).filter(ImageFilter.GaussianBlur(9)), float) + rng.normal(0, 1.1, (768, 432, 1))
    Image.fromarray(np.clip(big, 0, 255).astype('uint8')).save(out + n + '.webp', quality=82, method=6); print(n, os.path.getsize(out + n + '.webp') // 1024, 'КБ', end='; ')
