# материалы тем: python tools/mt.py <папка mt-*.png> → ae/mt/<тема>.webp (512, стыкуется по горизонтали и вертикали)
import sys, glob, os, numpy as np
from PIL import Image
out = os.path.dirname(os.path.abspath(__file__)) + '/../ae/mt/'; os.makedirs(out, exist_ok=True)
for f in sorted(glob.glob(sys.argv[1] + '/mt-*.png')):
    im = Image.open(f).convert('RGB'); im = im.crop((118, 120, 394, 396)).resize((512, 512), Image.LANCZOS) if 'xmas' in f else im; a = np.asarray(im, float); n = len(a); b = 64  # края наплывом: конец картинки переходит в её начало
    for ax in (0, 1):
        a = np.moveaxis(a, ax, 0); w = np.linspace(0, 1, b)[:, None, None]; a = np.concatenate([a[-b:] * (1 - w) + a[:b] * w, a[b:-b]]); a = np.moveaxis(a, 0, ax)
    k = os.path.basename(f)[3:-4]; Image.fromarray(a.astype('uint8')).resize((420, 420), Image.LANCZOS).save(out + k + '.webp', quality=72, method=6); print(k, os.path.getsize(out + k + '.webp') // 1024, 'КБ')
