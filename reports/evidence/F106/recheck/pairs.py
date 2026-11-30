# Composes the side-by-side pairs (prototype left, product right) from the captures judge.mjs writes.
#   python3 reports/evidence/F106/recheck/pairs.py <folder of the captures> <folder for the pairs> [scale-1280] [scale-390]
from PIL import Image, ImageDraw
import os
import sys

RAW, OUT = sys.argv[1], sys.argv[2]
S1280 = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
S390 = float(sys.argv[4]) if len(sys.argv) > 4 else 0.8
os.makedirs(OUT, exist_ok=True)
for name in sorted(os.listdir(RAW)):
    if not name.startswith('proto-') or not name.endswith('.jpg'):
        continue
    other = 'prod-' + name[len('proto-'):]
    if not os.path.exists(os.path.join(RAW, other)):
        continue
    scale = S390 if '-390-' in name else S1280
    A, B = Image.open(os.path.join(RAW, name)), Image.open(os.path.join(RAW, other))
    A = A.resize((int(A.width * scale), int(A.height * scale)), Image.LANCZOS)
    B = B.resize((int(B.width * scale), int(B.height * scale)), Image.LANCZOS)
    sheet = Image.new('RGB', (A.width + B.width + 8, max(A.height, B.height) + 14), (40, 40, 60))
    d = ImageDraw.Draw(sheet)
    d.text((4, 1), 'PROTOTIPO · ' + name[len('proto-'):-4], fill=(255, 255, 0))
    d.text((A.width + 12, 1), 'PRODUTO', fill=(255, 255, 0))
    sheet.paste(A, (0, 14))
    sheet.paste(B, (A.width + 8, 14))
    sheet.save(os.path.join(OUT, 'pair-' + name[len('proto-'):]), quality=60, optimize=True)
