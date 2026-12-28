# фоны тем и профиля: python tools/bg.py <папка th-*.png, st-*.png> [имена] → ae/bg/<имя>.webp и <имя>-s.webp (образец)
import sys, os, glob
from PIL import Image, ImageFilter
CROP = {'th-lavender': (0, .28, 1, 1), 'th-alp': (0, .12, 1, 1), 'th-desert': (0, .2, 1, 1), 'th-dusk': (.175, .35, .825, 1)}  # кадрирование: солнце должно быть видно над карточками
src = sys.argv[1]; out = os.path.dirname(os.path.abspath(__file__)) + '/../ae/bg/'; os.makedirs(out, exist_ok=True); tot = 0
for f in sorted(glob.glob(src + '/th-*.png') + glob.glob(src + '/st-*.png')):
    n = os.path.basename(f)[:-4]
    if len(sys.argv) > 2 and n not in sys.argv[2:]: continue
    im = Image.open(f).convert('RGB'); c = CROP.get(n); im = im.crop((int(c[0] * im.width), int(c[1] * im.height), int(c[2] * im.width), int(c[3] * im.height))) if c else im; big = im.resize((720, 720 * im.height // im.width) if n[0] == 't' else (800, 800 * im.height // im.width), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 45, 2)); big.save(out + n + '.webp', quality=76, method=6)
    im.resize((200, 200 * im.height // im.width), Image.LANCZOS).save(out + n + '-s.webp', quality=74, method=6); tot += os.path.getsize(out + n + '.webp'); print(n, os.path.getsize(out + n + '.webp') // 1024, 'КБ')
print('всего', tot // 1024, 'КБ')

# превью Рассвета — кадр с солнцем (st-sunrise сам по себе ночной)
import shutil, os
_d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ae', 'bg')
if os.path.exists(f'{_d}/st-sunrise2-s.webp'): shutil.copy(f'{_d}/st-sunrise2-s.webp', f'{_d}/st-sunrise-s.webp')
