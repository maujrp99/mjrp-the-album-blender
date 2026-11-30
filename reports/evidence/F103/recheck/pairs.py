# Composes the side-by-side pairs (prototype left, product right) and the close-ups of the tabs from the captures judge.mjs writes.
#   cd reports/evidence/F103/recheck && python3 pairs.py     (needs Pillow; run it before the single captures are put away)
from PIL import Image, ImageDraw
import os


def pair(eng, w, st, scale):
    a, b = f'proto-{eng}-{w}-{st}.jpg', f'prod-{eng}-{w}-{st}.jpg'
    if not (os.path.exists(a) and os.path.exists(b)):
        return
    A, B = Image.open(a), Image.open(b)
    A = A.resize((int(A.width * scale), int(A.height * scale)))
    B = B.resize((int(B.width * scale), int(B.height * scale)))
    s = Image.new('RGB', (A.width + B.width + 8, max(A.height, B.height) + 14), (40, 40, 60))
    d = ImageDraw.Draw(s)
    d.text((4, 1), f'PROTOTIPO · {st} · {w}', fill=(255, 255, 0))
    d.text((A.width + 12, 1), 'PRODUTO', fill=(255, 255, 0))
    s.paste(A, (0, 14))
    s.paste(B, (A.width + 8, 14))
    s.save(f'pair-{eng}-{w}-{st}.jpg', quality=72)


def tabs(eng, w):
    rows = []
    for st in ['unsaved-ing', 'invalid-txt', 'invalid-ing', 'builder-blank-ing', 'builder-noname-after-keep', 'builder-over-ing']:
        for side in ['proto', 'prod']:
            f = f'{side}-{eng}-{w}-{st}-tabs.jpg'
            if os.path.exists(f):
                im = Image.open(f)
                rows.append((f'{side} · {st}', im.crop((0, 0, 520, im.height)) if w == '1280' else im.copy()))
    if not rows:
        return
    sheet = Image.new('RGB', (max(i.width for _, i in rows) + 10, sum(i.height + 16 for _, i in rows)), (40, 40, 60))
    d = ImageDraw.Draw(sheet)
    y = 0
    for label, im in rows:
        d.text((4, y + 2), label, fill=(255, 255, 0))
        sheet.paste(im, (0, y + 14))
        y += im.height + 16
    sheet.save(f'pairs-{eng}-{w}-tabs.jpg', quality=82)


KEEP = ['code-ing', 'code-txt', 'invalid-txt', 'invalid-closed', 'ze', 'blocks', 'builder-edit-ing', 'builder-noname-after-keep', 'builder-noname-ing-keys', 'builder-over-ing', 'saved-top', 'code-txt-look']
for st in KEEP:
    pair('chromium', '1280', st, 0.62)
    pair('chromium', '390', st, 1.0)
pair('webkit', '390', 'builder-blank-ing', 1.0)
for eng in ['chromium', 'webkit']:
    for w in ['390', '1280']:
        tabs(eng, w)
