"""Draws the site's icons from the Corantic logo kit (Dec 2, 2026; the SVGs beside this file: the Shear mark's full,
six-line and four-line cuts, as the kit made them). The same icons as docs.corantic.com's (heurastudios-docs, branch
corantic, scripts/brand/make-icons.py), written at the repo's root:

    favicon.svg           the four-line cut (for 16 to 23 px), black, white in dark mode
    favicon.ico           16 (four-line), 32 and 48 (six-line): the mark in white on a black rounded tile
    favicon-32.png        the 32 tile
    icon-512.png          the full mark on the black rounded tile
    apple-touch-icon.png  180, full-bleed black (iOS rounds it), the full mark

The header and the footer draw the six-line cut inline (_includes/logo.html). og-image.png is not made here.

    python3 _tools/brand/make-icons.py      (needs Playwright for Python with Chromium, and Pillow)
"""
import io
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent


def svg(name, color):
    return (HERE / f"{name}.svg").read_text().strip().replace('stroke="#000"', f'stroke="{color}"')


def tile(cut, size, rounded=True, pad=0.2):
    """white mark on black; rounded like the old icons (22.5% corners), or full-bleed"""
    radius = f"{round(size * 0.225)}px" if rounded else "0"
    inset = round(size * pad)
    return f"""<div style="width:{size}px;height:{size}px;background:#000;border-radius:{radius};display:grid;place-items:center">
      <div style="width:{size - 2 * inset}px;height:{size - 2 * inset}px">{svg(cut, '#fff').replace('<svg ', '<svg width="100%" height="100%" ')}</div></div>"""


def shot(page, html, w, h, transparent=True):
    page.set_viewport_size({"width": w, "height": h})
    page.set_content(f"<!doctype html><html><body style='margin:0;background:transparent'>{html}</body></html>")
    page.wait_for_timeout(50)
    return Image.open(io.BytesIO(page.screenshot(omit_background=transparent, clip={"x": 0, "y": 0, "width": w, "height": h})))


def main():
    four = (HERE / "mark-four.svg").read_text().strip()
    (ROOT / "favicon.svg").write_text(
        four.replace('stroke="#000"', 'class="m"').replace(
            "><g ", "><style>.m{stroke:#000}@media (prefers-color-scheme:dark){.m{stroke:#fff}}</style><g ", 1) + "\n")
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        page = b.new_page(device_scale_factor=1)
        i16 = shot(page, tile("mark-four", 16, pad=0.14), 16, 16)
        i32 = shot(page, tile("mark-six", 32, pad=0.16), 32, 32)
        i48 = shot(page, tile("mark-six", 48, pad=0.17), 48, 48)
        i32.save(ROOT / "favicon-32.png")
        i48.save(ROOT / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=[i16, i32])
        shot(page, tile("mark", 512, pad=0.19), 512, 512).save(ROOT / "icon-512.png")
        shot(page, tile("mark", 180, rounded=False, pad=0.19), 180, 180, transparent=False).convert("RGB").save(ROOT / "apple-touch-icon.png")
        b.close()
    for f in ["favicon.svg", "favicon.ico", "favicon-32.png", "icon-512.png", "apple-touch-icon.png"]:
        print(f, (ROOT / f).stat().st_size)


if __name__ == "__main__":
    main()
