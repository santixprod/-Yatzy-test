# фоны тем и профиля: python tools/bg.py <папка th-*.png, st-*.png> [имена] → ae/bg/<имя>.webp и <имя>-s.webp (образец)
import sys, os, glob
from PIL import Image, ImageFilter
src = sys.argv[1]; out = os.path.dirname(os.path.abspath(__file__)) + '/../ae/bg/'; os.makedirs(out, exist_ok=True); tot = 0
for f in sorted(glob.glob(src + '/th-*.png') + glob.glob(src + '/st-*.png')):
    n = os.path.basename(f)[:-4]
    if len(sys.argv) > 2 and n not in sys.argv[2:]: continue
    im = Image.open(f).convert('RGB'); big = im.resize((720, 720 * im.height // im.width) if n[0] == 't' else (800, 800 * im.height // im.width), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 45, 2)); big.save(out + n + '.webp', quality=76, method=6)
    im.resize((200, 200 * im.height // im.width), Image.LANCZOS).save(out + n + '-s.webp', quality=74, method=6); tot += os.path.getsize(out + n + '.webp'); print(n, os.path.getsize(out + n + '.webp') // 1024, 'КБ')
print('всего', tot // 1024, 'КБ')
