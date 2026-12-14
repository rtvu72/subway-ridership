"""설치형 웹앱(PWA)용 아이콘을 만든다. 사용법: python -I tools/make_icons.py 프로젝트폴더
make_images.py의 탭 아이콘(어두운 바탕 + 흰 역명판 + 초록 띠)과 같은 그림을 192·512·마스크용 크기로 만든다.
마스크용은 안드로이드가 모서리를 원이나 둥근 네모로 깎아도 그림이 잘리지 않게 역명판을 가운데에 작게 둔다."""
import sys, os
from PIL import Image, ImageDraw

root = sys.argv[1]
out = os.path.join(root, 'img')
PAPER, INK, GREEN = '#ffffff', '#1e2a30', '#00a84d'   # 초록은 make_images.py의 surface('#00a84d')와 같은 값이어야 한다

def icon(px, rounded, k_card=1.0):
    k = 8; n = px * k
    ic = Image.new('RGBA', (n, n), (0, 0, 0, 0)); g = ImageDraw.Draw(ic)
    g.rounded_rectangle((0, 0, n - 1, n - 1), radius=n * 0.22 if rounded else 0, fill=INK)
    cx, cy = n * .5, n * .5
    hw, hh = n * .33 * k_card, n * .23 * k_card
    x0, x1, y0, y1 = cx - hw, cx + hw, cy - hh, cy + hh
    card = Image.new('RGBA', (n, n), (0, 0, 0, 0)); cd = ImageDraw.Draw(card)
    cd.rounded_rectangle((x0, y0, x1, y1), radius=n * .06 * k_card, fill=PAPER)
    cd.rectangle((x0, y1 - n * .17 * k_card, x1, y1), fill=GREEN)
    m = Image.new('L', (n, n), 0); ImageDraw.Draw(m).rounded_rectangle((x0, y0, x1, y1), radius=n * .06 * k_card, fill=255)
    ic.paste(card, (0, 0), m)
    return ic.resize((px, px), Image.LANCZOS)

icon(192, True).save(os.path.join(out, 'icon-192.png'), optimize=True)
icon(512, True).save(os.path.join(out, 'icon-512.png'), optimize=True)
icon(512, False, 0.8).save(os.path.join(out, 'icon-maskable-512.png'), optimize=True)
print('ok')
