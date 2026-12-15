"""탭 아이콘과 공유 미리보기 그림(img/)을 만든다. 사용법: python -I tools/make_images.py 프로젝트폴더
사이트의 역명판 모양과 호선 색을 그대로 쓴다. 글꼴은 윈도우에 깔린 Noto Sans KR."""
import sys, os
from PIL import Image, ImageDraw, ImageFont

root = sys.argv[1]
out = os.path.join(root, 'img'); os.makedirs(out, exist_ok=True)
WALL, PAPER, INK, INK2 = '#e8eceb', '#ffffff', '#1e2a30', '#56636a'
FONT = 'C:/Windows/Fonts/NotoSansKR-VF.ttf'

def lum(h):
    c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    c = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
def contrast(a, b):
    x, y = lum(a), lum(b); return (max(x, y) + .05) / (min(x, y) + .05)
def surface(h):  # app.js의 surfaceOf와 같은 규칙: 흰 글자 대비 4.5:1이 될 때까지만 어둡게
    pick = lambda c: '#ffffff' if contrast(c, '#ffffff') >= contrast(c, INK) else INK
    if contrast(h, pick(h)) >= 4.5: return h
    rgb = [int(h[i:i+2], 16) for i in (1, 3, 5)]
    k = 0.99
    while k > 0:
        c = '#' + ''.join('%02x' % round(v * k) for v in rgb)
        if contrast(c, '#ffffff') >= 4.5: return c
        k -= 0.01
    return h
fg = lambda c: '#ffffff' if contrast(c, '#ffffff') >= contrast(c, INK) else INK

def font(size, weight='Bold'):
    # 윈도우가 아니면 환경 변수 NOTO_KR_DIR에 @expo-google-fonts/noto-sans-kr의 글꼴 폴더(500Medium·700Bold가 들어 있는 곳)를 준다
    d = os.environ.get('NOTO_KR_DIR')
    if d:
        n = {'Medium': '500Medium', 'Bold': '700Bold'}[weight]
        return ImageFont.truetype('%s/%s/NotoSansKR_%s.ttf' % (d, n, n), size)
    f = ImageFont.truetype(FONT, size); f.set_variation_by_name(weight); return f

S = 2  # 2배로 그려 줄여서 가장자리를 부드럽게
W, H = 1200 * S, 630 * S
im = Image.new('RGB', (W, H), WALL); d = ImageDraw.Draw(im)
def T(x, y, s, f, fill, anchor='la'): d.text((x * S, y * S), s, font=f, fill=fill, anchor=anchor)

T(70, 62, '어느 역에서 가장', font(78 * S), INK)
T(70, 156, '많이 타고 내렸을까', font(78 * S), INK)
T(70, 272, '수도권 758개 역과 부산 149개 역, 2025년 월별 승하차 인원', font(30 * S, 'Medium'), INK2)

def sign(x, line, num, name, en, total):
    y0, w, h = 330, 520, 276
    col = surface(line)
    d.rounded_rectangle((x * S, y0 * S, (x + w) * S, (y0 + h) * S), radius=20 * S, fill=PAPER)
    band = Image.new('RGB', (w * S, 64 * S), col)
    mask = Image.new('L', (w * S, h * S), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w * S, h * S), radius=20 * S, fill=255)
    layer = Image.new('RGB', (w * S, h * S), PAPER); layer.paste(band, (0, (h - 64) * S))
    im.paste(layer, (x * S, y0 * S), mask)
    d2 = ImageDraw.Draw(im)
    cx, cy = (x + 44) * S, (y0 + 44) * S
    d2.ellipse((cx - 17 * S, cy - 17 * S, cx + 17 * S, cy + 17 * S), fill=col)
    d2.text((cx, cy), num, font=font(22 * S), fill=fg(col), anchor='mm')
    d2.text(((x + 74) * S, cy), num + '호선', font=font(24 * S, 'Medium'), fill=INK2, anchor='lm')
    d2.text(((x + w / 2) * S, (y0 + 124) * S), name, font=font(82 * S), fill=INK, anchor='mm')
    d2.text(((x + w / 2) * S, (y0 + 178) * S), en, font=font(24 * S, 'Medium'), fill=INK2, anchor='mm')
    by = (y0 + h - 32) * S
    d2.text(((x + 24) * S, by), '2025년 승하차 인원', font=font(22 * S, 'Medium'), fill=fg(col), anchor='lm')
    d2.text(((x + w - 24) * S, by), total, font=font(30 * S), fill=fg(col), anchor='rm')

sign(70, '#00a84d', '2', '잠실', 'Jamsil', '5,738만 명')
sign(610, '#f06a00', '1', '서면', 'Seomyeon', '2,748만 명')
im.resize((1200, 630), Image.LANCZOS).save(os.path.join(out, 'og.png'), optimize=True)

# 탭 아이콘: 어두운 바탕에 역명판 한 장. iOS 홈 화면용은 모서리를 직접 깎지 않는다.
def icon(px, rounded):
    k = 8; n = px * k
    ic = Image.new('RGBA', (n, n), (0, 0, 0, 0)); g = ImageDraw.Draw(ic)
    r = n * 0.22 if rounded else 0
    g.rounded_rectangle((0, 0, n - 1, n - 1), radius=r, fill=INK)
    x0, x1, y0, y1 = n * .17, n * .83, n * .27, n * .73
    card = Image.new('RGBA', (n, n), (0, 0, 0, 0)); cd = ImageDraw.Draw(card)
    cd.rounded_rectangle((x0, y0, x1, y1), radius=n * .06, fill=PAPER)
    cd.rectangle((x0, y1 - n * .17, x1, y1), fill=surface('#00a84d'))
    m = Image.new('L', (n, n), 0); ImageDraw.Draw(m).rounded_rectangle((x0, y0, x1, y1), radius=n * .06, fill=255)
    ic.paste(card, (0, 0), m)
    return ic.resize((px, px), Image.LANCZOS)
icon(180, False).convert('RGB').save(os.path.join(out, 'apple-touch-icon.png'), optimize=True)
icon(32, True).save(os.path.join(out, 'favicon-32.png'), optimize=True)
open(os.path.join(out, 'favicon.svg'), 'w', encoding='utf-8', newline='\n').write(
'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="%s"/>'
'<clipPath id="c"><rect x="11" y="17" width="42" height="30" rx="4"/></clipPath>'
'<rect x="11" y="17" width="42" height="30" rx="4" fill="%s"/>'
'<rect x="11" y="36" width="42" height="11" fill="%s" clip-path="url(#c)"/></svg>\n' % (INK, PAPER, surface('#00a84d')))
print('ok')
