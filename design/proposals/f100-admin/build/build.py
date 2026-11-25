"""Builds design/proposals/f100-admin/prototype-v1.html from prototype-v1.src.html, inlining the three real images of the app
(the tab icon, the home-screen icon, the fire wordmark) so the prototype is one self-contained file.
Usage: python3 -I build.py <repo root> [<output file>]."""
import base64, os, sys

REPO = sys.argv[1]
HERE = os.path.join(REPO, 'design/proposals/f100-admin/build')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(REPO, 'design/proposals/f100-admin/prototype-v1.html')
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prototype-v1.src.html')
if not os.path.exists(SRC):
    SRC = os.path.join(HERE, 'prototype-v1.src.html')

def data_uri(rel, mime):
    with open(os.path.join(REPO, rel), 'rb') as f:
        return f'data:{mime};base64,' + base64.b64encode(f.read()).decode()

html = open(SRC, encoding='utf-8').read()
for key, rel, mime in [('FAVICON', 'public/favicon.png', 'image/png'), ('ICON180', 'public/assets/images/app-icon-180.png', 'image/png'),
                       ('WORDMARK', 'public/splash/wordmark.jpg', 'image/jpeg')]:
    html = html.replace('{{' + key + '}}', data_uri(rel, mime))
assert '{{' not in html, 'a placeholder was left'
open(OUT, 'w', encoding='utf-8').write(html)
print(OUT, len(html.encode()), 'bytes')
