"""핏ON 앱 아이콘 생성 — 차콜 바탕 + 크림 'ON' + 테라코타 포인트."""
from PIL import Image, ImageDraw, ImageFont
import os

S = 1024
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'icons')
os.makedirs(OUT, exist_ok=True)
FONT = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
BG = (22, 22, 24, 255)        # #161618
CREAM = (248, 247, 244, 255)  # #F8F7F4
TERRA = (196, 92, 52, 255)    # #C45C34
NAVY = (29, 42, 68, 255)


def draw_icon(size=1024, maskable=False, round_square=True):
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable or not round_square:
        d.rectangle([0, 0, S, S], fill=BG)
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=228, fill=BG)

    # 은은한 웜 그라데이션 (아래쪽 테라코타 기운)
    grad = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for y in range(S):
        t = y / (S - 1)
        gd.line([(0, y), (S, y)], fill=(60, 40, 34, int(110 * t * t)))
    mask = Image.new('L', (S, S), 0)
    if maskable or not round_square:
        ImageDraw.Draw(mask).rectangle([0, 0, S, S], fill=255)
    else:
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=228, fill=255)
    img = Image.alpha_composite(img, Image.composite(grad, Image.new('RGBA', (S, S), (0, 0, 0, 0)), mask))
    d = ImageDraw.Draw(img)

    k = 0.76 if maskable else 1.0
    def P(x, y):
        return (S / 2 + (x - S / 2) * k, S / 2 + (y - S / 2) * k)

    # 'ON' 워드마크
    fsize = int(430 * k)
    font = ImageFont.truetype(FONT, fsize)
    txt = 'ON'
    bbox = d.textbbox((0, 0), txt, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = S / 2 - tw / 2 - bbox[0] - int(26 * k)
    ty = S / 2 - th / 2 - bbox[1] - int(22 * k)
    d.text((tx, ty), txt, font=font, fill=CREAM)

    # 테라코타 포인트 도트 (N 오른쪽 아래)
    cx, cy = P(S / 2 + 262, S / 2 + 128)
    r = int(46 * k)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=TERRA)

    # 밑줄 바 (짧은 크림 라인)
    x0, y0 = P(S / 2 - 250, S / 2 + 210)
    x1, y1 = P(S / 2 - 40, S / 2 + 210)
    d.rounded_rectangle([x0, y0 - int(10 * k), x1, y1 + int(10 * k)], radius=int(10 * k), fill=(248, 247, 244, 170))
    return img


def save(img, name, size):
    img.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), 'PNG', optimize=True)
    print('saved', name, size)


base = draw_icon()
maskable = draw_icon(maskable=True)
save(base, 'icon-16.png', 16)
save(base, 'icon-32.png', 32)
save(base, 'icon-192.png', 192)
save(base, 'icon-512.png', 512)
save(maskable, 'icon-192-maskable.png', 192)
save(maskable, 'icon-512-maskable.png', 512)
save(maskable, 'apple-touch-icon.png', 180)
