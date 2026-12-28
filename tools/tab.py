# материал стола эпических тем: python tools/tab.py <папка mt-*.png> → ae/dc/m-<тема>-tray.webp (720×480) и ae/mt/<тема>.webp (панели, зеркальный стык)
import sys, os
from PIL import Image
src = sys.argv[1]; R = os.path.dirname(os.path.abspath(__file__)) + '/../ae/'
for t in sys.argv[2:]:
    f = f'{src}/mt-{t}5.png'; new = os.path.exists(f); im = Image.open(f if new else f'{src}/mt-{t}.png').convert('RGB'); w, h = im.size; k = int(w * 2 / 3)
    im.crop((0, (h - k) // 2, w, (h + k) // 2)).resize((720, 480), Image.LANCZOS).save(R + f'dc/m-{t}-tray.webp', quality=80, method=6)
    if new and t not in ('castle', 'nebula') or t in ('castle', 'nebula'):
        q = im.resize((320, 320), Image.LANCZOS); m = Image.new('RGB', (640, 640)); m.paste(q, (0, 0)); m.paste(q.transpose(0), (320, 0)); m.paste(q.transpose(1), (0, 320)); m.paste(q.transpose(0).transpose(1), (320, 320)); m.save(R + f'mt/{t}.webp', quality=74, method=6)
