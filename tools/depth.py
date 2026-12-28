# карта глубины сцены: python tools/depth.py <папка модели Depth-Anything-V2-Small> [имена] → ae/bg/<имя>-d.webp (светлее — ближе)
import sys, os, glob, numpy as np, torch
from PIL import Image, ImageFilter
from transformers import AutoImageProcessor, AutoModelForDepthEstimation
D = os.path.dirname(os.path.abspath(__file__)) + '/../ae/bg/'; m = sys.argv[1]; torch.set_num_threads(2)
P = AutoImageProcessor.from_pretrained(m); M = AutoModelForDepthEstimation.from_pretrained(m).eval()
for f in sorted(glob.glob(D + '*.webp')):
    n = os.path.basename(f)[:-5]
    if n.endswith(('-s', '-d')) or len(sys.argv) > 2 and n not in sys.argv[2:]: continue
    im = Image.open(f).convert('RGB')
    with torch.inference_mode(): d = M(**P(images=im, return_tensors='pt')).predicted_depth[0].float().numpy()
    a, b = np.percentile(d, 1), np.percentile(d, 99); d = np.clip((d - a) / (b - a), 0, 1)
    w = 256; Image.fromarray((d * 255).astype('uint8')).resize((w, w * im.height // im.width), Image.BICUBIC).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.6)).save(D + n + '-d.webp', quality=70, method=6)
    print(n, os.path.getsize(D + n + '-d.webp'), flush=True)
