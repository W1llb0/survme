# Генерация PNG-иконок приложения (костёр на тёмном фоне).
import math, sys
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]
def make(size):
    S = size * 4
    img = Image.new('RGB', (S, S), (7, 8, 11))
    glow = Image.new('RGB', (S, S), (0, 0, 0))
    g = ImageDraw.Draw(glow)
    for i in range(60, 0, -1):
        r = S * 0.42 * i / 60
        c = int(120 * (1 - i / 60) ** 1.5)
        g.ellipse([S/2 - r, S*0.58 - r, S/2 + r, S*0.58 + r], fill=(min(255, c*2), c, c//4))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.04))
    img = Image.blend(img, glow, 0.9)
    d = ImageDraw.Draw(img)
    def flame(cx, base, w, h, col):
        pts = []
        for k in range(41):
            t = k / 40
            a = t * math.pi
            x = cx - math.cos(a) * w * (1 - t * 0.15) * (math.sin(t * math.pi) ** 0.6)
            y = base - math.sin(a) ** 0.5 * h * t if t > 0.5 else base - h * t ** 1.2
            pts.append((x, y))
        pts = [(cx - w * math.sin(math.pi * t) ** 0.8 * (1 - t) ** 0.3, base - h * t) for t in [k / 40 for k in range(41)]]
        pts += [(cx + w * math.sin(math.pi * t) ** 0.8 * (1 - t) ** 0.3, base - h * t) for t in [k / 40 for k in range(40, -1, -1)]]
        d.polygon(pts, fill=col)
    flame(S/2, S*0.72, S*0.17, S*0.5, (255, 122, 42))
    flame(S/2, S*0.72, S*0.1, S*0.32, (255, 200, 110))
    lw = int(S * 0.035)
    d.line([(S*0.3, S*0.78), (S*0.7, S*0.7)], fill=(70, 50, 40), width=lw)
    d.line([(S*0.3, S*0.7), (S*0.7, S*0.78)], fill=(90, 62, 48), width=lw)
    return img.resize((size, size), Image.LANCZOS)
for s, name in [(192, 'icon-192.png'), (512, 'icon-512.png'), (180, 'apple-touch-icon.png')]:
    make(s).save(f'{out}/{name}')
print('ok')
