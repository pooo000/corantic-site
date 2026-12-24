"""Draw the link-preview card, img/home/og-logo.jpg (1200 x 630): the header's logo and name on the home page's ocean.
Ryan, Dec 24, 2026: "just the logo and corantic, the regular thing". The lockup is the header's own (24px mark, 8px gap,
19px Roboto Mono Light at -0.04em) scaled up, and it fits the middle 630px square, which is all some chat apps show.
Needs Playwright's Chromium and Pillow:  python3 _tools/brand/make-link-card.py"""
import io, pathlib, re
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
K = 572 / 117.14    # the header's lockup is 117.14px wide
home = (ROOT / 'index.html').read_text()
mark = re.search(r'aria-label="corantic home">(<svg.*?</svg>)', home, re.S).group(1)
mark = re.sub(r'\s(width|height)="24"', '', mark)
html = f'''<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@300&display=block">
<style>html,body{{margin:0}}
body{{width:1200px;height:630px;position:relative;overflow:hidden;background:url({(ROOT / "img/home/ocean-hero-light-d.webp").as_uri()}) 50% -8px/2048px auto}}
div{{position:absolute;left:0;right:0;top:286px;transform:translateY(-50%);display:flex;align-items:center;justify-content:center;gap:{8 * K:.2f}px;color:#0D161B;font:300 {19 * K:.2f}px/1 "Roboto Mono";letter-spacing:-.04em}}
svg{{width:{24 * K:.2f}px;height:{24 * K:.2f}px;flex:none}}</style><div>{mark}<span>corantic</span></div>'''
page_file = ROOT / '_tools/brand/.link-card.html'
page_file.write_text(html)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={'width': 1200, 'height': 630}, device_scale_factor=2)
        page.goto(page_file.as_uri(), wait_until='load')
        page.evaluate('document.fonts.ready')
        page.wait_for_timeout(500)
        shot = page.screenshot()
        b.close()
finally:
    page_file.unlink()
im = Image.open(io.BytesIO(shot)).convert('RGB').resize((1200, 630), Image.LANCZOS)
im.save(ROOT / 'img/home/og-logo.jpg', quality=90, subsampling=0, optimize=True)
print('img/home/og-logo.jpg', im.size)
