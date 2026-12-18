"""corantic.com/terms/ and /privacy/: the legal text in _tools/legal/<name>.html, in the home page's look.

The words live in terms.html and privacy.html beside this file; edit them there, then run this from the repo root:

    python3 _tools/legal/build.py

It reads /index.html for the home page's styles (only the rules these pages use), its logo, nav and footer, so the
legal pages read as part of the same site: the ocean, the glass nav, light first with the moon button (corantic-mode,
shared with the home page), pure black in dark. On top: a contents list that marks the section you are reading, a
Terms / Privacy switch, the effective date (taken from the text) and print styles. Each page is static on purpose,
with front matter only so the sitemap lists it (like /vision/). Run it again after the home page's styles change.
"""
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
HOME = (ROOT / 'index.html').read_text(encoding='utf-8')
ACCESS = 'mailto:ryan@corantic.com?subject=Corantic%20access%20request'
PAGES = [('terms', 'Terms of Service'), ('privacy', 'Privacy Policy')]


# ---- the home page's parts ----
def home_css():
    return re.search(r'<style>(.*?)</style>', HOME, re.S).group(1)


def mark(size):
    m = re.search(r'<svg class="ov-mark" aria-hidden="true" width="%d" .*?</svg>' % size, HOME, re.S)
    assert m, size
    return m.group(0)


def home_svg(cls):
    m = re.search(r'<svg class="%s".*?</svg>' % cls, HOME, re.S)
    assert m, cls
    return m.group(0)


def menu_icon():
    i = HOME.index('class="icon-btn menu-btn"')
    return re.search(r'<svg.*?</svg>', HOME[i:], re.S).group(0)


# ---- styles: the home page's rules that these pages use, then their own ----
def blocks(css):
    """Top-level items: ('comment', text) or ('block', prelude, body), braces matched."""
    out, i, n = [], 0, len(css)
    while i < n:
        if css.startswith('/*', i):
            j = css.index('*/', i) + 2
            out.append(('comment', css[i:j]))
            i = j
        elif css[i].isspace():
            i += 1
        else:
            j = css.index('{', i)
            depth, k = 0, j
            while True:
                if css[k] == '{':
                    depth += 1
                elif css[k] == '}':
                    depth -= 1
                    if depth == 0:
                        break
                k += 1
            out.append(('block', css[i:j].strip(), css[j + 1:k]))
            i = k + 1
    return out


def selectors(prelude):
    out, depth, cur = [], 0, ''
    for ch in prelude:
        if ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
        if ch == ',' and depth == 0:
            out.append(cur)
            cur = ''
        else:
            cur += ch
    return out + [cur]


def purge(css, classes):
    kept, frames = [], {}
    for item in blocks(css):
        if item[0] == 'comment':
            if 'Hallmark' in item[1]:
                kept.append(item[1])
            continue
        _, prelude, body = item
        if prelude.startswith('@keyframes'):
            frames[prelude.split()[1]] = f'{prelude}{{{body}}}'
        elif prelude.startswith('@'):
            inner = purge(body, classes)
            if inner.strip():
                kept.append(f'{prelude}{{\n{inner}\n}}')
        elif any(set(re.findall(r'\.([A-Za-z][\w-]*)', sel)) <= classes for sel in selectors(prelude)):
            kept.append(f'{prelude}{{{body}}}')
    text = '\n'.join(kept)
    used = [f for name, f in frames.items() if re.search(r'\b%s\b' % re.escape(name), text)]
    return '\n'.join(kept + used)


OWN_CSS = '''/* legal pages: the home page's look around a long text */
.lhero{position:relative;margin-top:-68px;padding:calc(68px + clamp(56px,8vw,104px)) 0 clamp(72px,9vw,120px);background:var(--sea-base) url(/img/home/ocean-cta-light-d.webp) 50% 100%/cover no-repeat;--ink-2:var(--sea-ink-2);--muted:var(--sea-muted)}
.cx[data-mode="dark"] .lhero{background-image:url(/img/home/ocean-cta-dark-d.webp)}
.lhero-in{max-width:1200px;margin:0 auto;padding-inline:clamp(20px,4.5vw,56px);box-sizing:border-box}
.lhero .chip{margin:0}
.lh1{margin:20px 0 0;max-width:18ch;font:300 clamp(34px,4.6vw,60px)/1.04 var(--f-head);letter-spacing:-.065em;text-wrap:balance}
.lhero-date{margin:16px 0 0;font-size:16.5px;line-height:1.5;color:var(--ink-2)}
.lswitch{display:inline-flex;gap:2px;margin-top:28px;padding:3px;border-radius:11px;background:var(--glass);box-shadow:inset 0 0 0 1px var(--glass-ring);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.lswitch a{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 16px;border-radius:8px;font:500 14.5px/1 var(--f-body);color:var(--ink-2);text-decoration:none;transition:background-color .2s,color .2s}
.lswitch a[aria-current="page"]{background:var(--panel);color:var(--ink);box-shadow:0 1px 2px rgb(13 22 27 / .08)}
@media (hover:hover){.lswitch a:not([aria-current]):hover{color:var(--ink)}}
.ldoc{display:grid;grid-template-columns:200px minmax(0,1fr);gap:clamp(32px,6vw,88px);max-width:1200px;margin:0 auto;padding:clamp(48px,6vw,80px) clamp(20px,4.5vw,56px) clamp(72px,9vw,120px);box-sizing:border-box}
.ltoc{position:sticky;top:96px;align-self:start;max-height:calc(100vh - 120px);overflow:auto}
.ltoc-h{margin:0 0 12px;font:500 13px/1.3 var(--f-body);color:var(--muted)}
.ltoc ol,.ltoc-m ol{list-style:none;margin:0;padding:0}
.ltoc ol{display:flex;flex-direction:column;border-left:1px solid var(--rule)}
.ltoc a,.ltoc-m a{display:grid;grid-template-columns:26px minmax(0,1fr);align-items:baseline;font-size:14px;line-height:1.35;color:var(--ink-2);text-decoration:none;transition:color .2s,border-color .2s}
.ltoc a{margin-left:-1px;padding:7px 8px 7px 14px;border-left:2px solid transparent}
.ltoc a .n,.ltoc-m a .n{font:400 12px/1.35 var(--f-mono);color:var(--muted)}
.ltoc a[aria-current="true"]{border-left-color:var(--signal);color:var(--ink)}
@media (hover:hover){.ltoc a:hover,.ltoc-m a:hover{color:var(--ink)}}
.ltoc-m{display:none}
.lart{min-width:0;max-width:72ch}
.lart section{padding:0 0 clamp(32px,4vw,44px)}
.lart section+section{padding-top:clamp(32px,4vw,44px);border-top:1px solid var(--rule)}
.lart h2{display:flex;align-items:baseline;gap:12px;margin:0 0 16px;scroll-margin-top:100px;font:300 clamp(22px,2.2vw,26px)/1.2 var(--f-head);letter-spacing:-.045em;text-wrap:balance}
.lart h2 .n{flex:none;min-width:30px;font:400 13px/1 var(--f-mono);letter-spacing:0;color:var(--muted)}
.lart p,.lart li{font-size:16.5px;line-height:1.7;color:var(--ink-2);text-wrap:pretty}
.lart p{margin:0 0 14px}
.lart p:last-child,.lart ul:last-child{margin-bottom:0}
.lart ul{margin:0 0 14px;padding-left:20px}
.lart ul ul{margin:6px 0 0}
.lart li{margin:6px 0;padding-left:4px}
.lart li::marker{color:var(--muted)}
.lart strong{color:var(--ink);font-weight:600}
.lart a{color:var(--ink);text-decoration:underline;text-decoration-color:var(--rule-2);text-decoration-thickness:1px;text-underline-offset:3px;transition:text-decoration-color .2s}
@media (hover:hover){.lart a:hover{text-decoration-color:currentColor}}
.lart section[aria-labelledby="contact"]{margin-top:8px;padding:24px;border-top:0;border-radius:14px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--rule)}
.ltable{margin:8px 0 18px;border-radius:12px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--rule);overflow:hidden}
.legal-table{width:100%;border-collapse:collapse;font-size:14.5px;line-height:1.55}
.legal-table th{padding:12px 16px;text-align:left;vertical-align:bottom;font:500 12.5px/1.3 var(--f-body);color:var(--muted);background:var(--panel-2)}
.legal-table td{padding:14px 16px;vertical-align:top;color:var(--ink-2);border-top:1px solid var(--rule)}
.legal-table td:first-child{width:24%;color:var(--ink);font-weight:500}
@media (max-width:900px){
  .ldoc{grid-template-columns:minmax(0,1fr)}
  .ltoc{display:none}
  .ltoc-m{display:block;margin:0 0 32px;border-radius:12px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--rule)}
  .ltoc-m summary{display:flex;align-items:center;justify-content:space-between;min-height:48px;padding:0 16px;font:500 15px/1 var(--f-body);color:var(--ink);cursor:pointer;list-style:none}
  .ltoc-m summary::-webkit-details-marker{display:none}
  .ltoc-m summary::after{content:"";width:7px;height:7px;margin-top:-4px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg);transition:transform .2s}
  .ltoc-m[open] summary::after{margin-top:4px;transform:rotate(-135deg)}
  .ltoc-m ol{padding:0 8px 8px}
  .ltoc-m a{align-items:center;min-height:44px;padding:0 8px;border-radius:8px}
  .ltoc-m a[aria-current="true"]{background:var(--panel-2);color:var(--ink)}
  .lart{max-width:none}
}
@media (max-width:720px){
  .ltable{background:none;box-shadow:none;border-radius:0;overflow:visible}
  .legal-table,.legal-table tbody,.legal-table tr,.legal-table td{display:block;width:auto}
  .legal-table thead{display:none}
  .legal-table tr{margin:0 0 8px;padding:14px 16px;border-radius:12px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--rule)}
  .legal-table td{padding:0;border:0}
  .legal-table td:first-child{width:auto}
  .legal-table td+td{margin-top:10px}
  .legal-table td+td::before{content:attr(data-label);display:block;margin-bottom:2px;font-size:12.5px;font-weight:500;color:var(--muted)}
}
@media (max-width:640px){
  .lhero{background-image:url(/img/home/ocean-cta-light-m.webp);padding-top:calc(68px + 48px);padding-bottom:64px}
  .cx[data-mode="dark"] .lhero{background-image:url(/img/home/ocean-cta-dark-m.webp)}
  .lh1{font-size:32px}
  .lswitch{display:flex}
  .lswitch a{flex:1;padding:0 8px;font-size:14px}
  .lart p,.lart li{font-size:15.5px}
  .lart section[aria-labelledby="contact"]{padding:20px}
}
@media (prefers-reduced-motion:reduce){
  .lswitch a,.ltoc a,.ltoc-m a,.lart a,.ltoc-m summary::after{transition:none}
}
@media print{
  .top-bar,.menu,.skip,.ltoc,.ltoc-m,.lswitch,.foot{display:none!important}
  .cx,.lhero{background:#fff!important;color:#000}
  .lhero{margin:0;padding:0 0 12px}
  .lhero-in,.ldoc{max-width:none;padding:0}
  .ldoc{display:block}
  .lart{max-width:none}
  .lart p,.lart li,.legal-table td,.lhero-date{color:#000}
  .lart section{break-inside:avoid-page}
}'''


# ---- the page ----
def toc_items(sections):
    out = []
    for sid, num, title in sections:
        out.append(f'<li><a href="#{sid}"><span class="n">{num}</span>{title}</a></li>')
    return '\n'.join(out)


def build(name, label):
    src = (HERE / f'{name}.html').read_text(encoding='utf-8')
    meta = dict(re.findall(r'^(\w+): (.*)$', src[:src.index('-->')], re.M))
    body = src[src.index('-->') + 3:].strip()
    assert '{{' not in body and '{%' not in body, 'Liquid would read these'
    date = re.search(r'take[s]? effect on ([A-Z][a-z]+ \d{1,2}, \d{4})', body).group(1)
    sections = []

    def head2(m):
        sid, num, title = m.group(1), m.group(2), m.group(3)
        sections.append((sid, num, title))
        return f'<h2 id="{sid}"><span class="n">{num}.</span> {title}</h2>'
    body = re.sub(r'<h2 id="([\w-]+)">(\d+)\. (.*?)</h2>', head2, body)
    body = re.sub(r'(<table class="legal-table">.*?</table>)', r'<div class="ltable">\1</div>', body, flags=re.S)
    other = [(n, l) for n, l in PAGES if n != name][0]
    switch = ''.join(f'<a href="/{n}/"' + (' aria-current="page"' if n == name else '') + f'>{l}</a>' for n, l in PAGES)
    legal = ''.join(f'<li><a href="/{n}/"' + (' aria-current="page"' if n == name else '') + f'>{l}</a></li>' for n, l in PAGES)
    toc = toc_items(sections)
    title, heading, desc = meta['title'], meta['heading'], meta['description']
    e = html.escape
    markup = f'''<div class="cx" data-mode="light" data-switching="false">
<script>try{{if(localStorage.getItem('corantic-mode')==='dark')document.currentScript.parentNode.setAttribute('data-mode','dark')}}catch(e){{}}</script>
<a class="skip" href="#doc">Skip to the text</a>
<header class="top-bar">
<nav class="nav" aria-label="Main">
<a class="logo ov-logo" href="/" aria-label="corantic home">{mark(24)}corantic</a>
<ul class="nav-links">
<li><a href="/#how">How it works</a></li>
<li><a href="/#instruments">Instruments</a></li>
<li><a href="/#results">Results</a></li>
<li><a href="/#developers">Developers</a></li>
</ul>
<div class="nav-right">
<button type="button" class="icon-btn theme-btn" aria-label="Dark mode" aria-pressed="false">
{home_svg("i-moon")}
{home_svg("i-sun")}
</button>
<button type="button" class="icon-btn menu-btn" aria-label="Menu" aria-expanded="false">
{menu_icon()}
</button>
<a class="btn btn-ink nav-cta" href="{ACCESS}">Request access</a>
</div>
</nav>
</header>

<div hidden class="menu">
<a href="/#how">How it works</a>
<a href="/#instruments">Instruments</a>
<a href="/#results">Results</a>
<a href="/#developers">Developers</a>
<a class="btn btn-ink" href="{ACCESS}">Request access</a>
</div>

<main>
<header class="lhero">
<div class="lhero-in">
<p class="chip chip-glass">Legal</p>
<h1 class="lh1">{heading}</h1>
<p class="lhero-date">Takes effect {date}.</p>
<nav class="lswitch" aria-label="Legal pages">{switch}</nav>
</div>
</header>

<div class="ldoc">
<nav class="ltoc" aria-label="On this page">
<p class="ltoc-h">On this page</p>
<ol>
{toc}
</ol>
</nav>
<article class="lart" id="doc">
<details class="ltoc-m">
<summary>On this page</summary>
<ol>
{toc}
</ol>
</details>

{body}
</article>
</div>
</main>

<footer class="foot">
<div class="foot-in">
<div>
<a class="logo ov-logo" href="/" aria-label="corantic home">{mark(22)}corantic</a>
<p class="foot-tag">Fault testing for AI lab agents. Simulated instruments, real failures, the exact line.</p>
</div>
<div><h2 class="foot-h">Product</h2><ul class="foot-list"><li><a href="/#how">How it works</a></li><li><a href="/#instruments">Instruments</a></li><li><a href="/#results">Results</a></li></ul></div>
<div><h2 class="foot-h">Developers</h2><ul class="foot-list"><li><a href="https://docs.corantic.com">Docs</a></li><li><a href="https://docs.corantic.com/api/mcp/">MCP endpoint</a></li><li><a href="https://docs.corantic.com/api/program/">Run a program</a></li><li><a href="https://integrations.corantic.com">Integrations</a></li></ul></div>
<div><h2 class="foot-h">Company</h2><ul class="foot-list"><li><a href="mailto:ryan@corantic.com">Contact</a></li><li><a href="https://app.corantic.com">Console</a></li></ul></div>
<div><h2 class="foot-h">Legal</h2><ul class="foot-list">{legal}</ul></div>
</div>
<div class="foot-bottom ov-foot-bottom">
<p>© 2026 corantic</p>
<a class="link" href="https://app.corantic.com">app.corantic.com</a>
</div>
</footer>
</div>'''
    classes = set(c for attr in re.findall(r'class="([^"]*)"', markup) for c in attr.split())
    css = purge(home_css(), classes)
    fonts = re.search(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/[^"]*">', HOME).group(0)
    page = f'''---
layout: null
---
<!doctype html>
<!-- corantic.com/{name}/: Corantic's {title}, in the home page's look. Built by _tools/legal/build.py from
_tools/legal/{name}.html (the words) and /index.html (the styles, logo, nav and footer); edit those and run it again.
Static on purpose (front matter only so the sitemap lists it). -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} – Corantic</title>
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="#F5F7F7">
<meta name="color-scheme" content="light dark">
<script>try{{if(localStorage.getItem('corantic-mode')==='dark'){{document.documentElement.setAttribute('data-mode','dark');document.documentElement.style.colorScheme='dark';document.querySelector('meta[name="theme-color"]').content='#000000'}}}}catch(e){{}}</script>
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="/icon-512.png" type="image/png" sizes="512x512">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" href="https://corantic.com/{name}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Corantic">
<meta property="og:url" content="https://corantic.com/{name}/">
<meta property="og:title" content="{e(heading)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="https://corantic.com/img/home/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Corantic. Real-world fault testing for lab agents.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(heading)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="https://corantic.com/img/home/og.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{fonts}
<style>
{css}
{OWN_CSS}
</style>
<style>
html{{background:#F5F7F7;scroll-behavior:smooth}}
html[data-mode="dark"]{{background:#000000}}
@media (prefers-reduced-motion:reduce){{html{{scroll-behavior:auto}}}}
[hidden]{{display:none!important}}
</style>
</head>
<body>
{markup}
<script>
// Light first; the moon button turns the page black and remembers it (localStorage corantic-mode, as on the home page).
// The contents list marks the section you are reading; on a phone it closes once you pick one.
(function () {{
  'use strict';
  var root = document.querySelector('.cx'), doc = document.documentElement;
  var meta = document.querySelector('meta[name="theme-color"]');
  var themeBtn = document.querySelector('.theme-btn'), menuBtn = document.querySelector('.menu-btn'), menu = document.querySelector('.menu');
  function setMode(m, save) {{
    root.setAttribute('data-switching', 'true');
    root.setAttribute('data-mode', m);
    if (m === 'dark') doc.setAttribute('data-mode', 'dark'); else doc.removeAttribute('data-mode');
    doc.style.colorScheme = m;
    document.body.style.background = m === 'dark' ? '#000000' : '#F5F7F7';
    if (meta) meta.content = m === 'dark' ? '#000000' : '#F5F7F7';
    themeBtn.setAttribute('aria-pressed', m === 'dark' ? 'true' : 'false');
    if (save) {{ try {{ localStorage.setItem('corantic-mode', m); }} catch (e) {{ /* private mode */ }} }}
    requestAnimationFrame(function () {{ requestAnimationFrame(function () {{ root.setAttribute('data-switching', 'false'); }}); }});
  }}
  var saved = null;
  try {{ saved = localStorage.getItem('corantic-mode'); }} catch (e) {{ /* private mode */ }}
  setMode(saved === 'dark' ? 'dark' : 'light', false);
  themeBtn.addEventListener('click', function () {{ setMode(root.getAttribute('data-mode') === 'dark' ? 'light' : 'dark', true); }});
  function setMenu(open) {{ menu.hidden = !open; menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); }}
  menuBtn.addEventListener('click', function () {{ setMenu(menu.hidden); }});
  menu.querySelectorAll('a').forEach(function (a) {{ a.addEventListener('click', function () {{ setMenu(false); }}); }});
  document.addEventListener('keydown', function (e) {{ if (e.key === 'Escape' && !menu.hidden) {{ setMenu(false); menuBtn.focus(); }} }});

  var links = [].slice.call(document.querySelectorAll('.ltoc a, .ltoc-m a'));
  var heads = [].slice.call(document.querySelectorAll('.lart h2[id]'));
  function spy() {{
    var cur = heads[0];
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cur = heads[heads.length - 1];
    else heads.forEach(function (h) {{ if (h.getBoundingClientRect().top <= 140) cur = h; }});
    links.forEach(function (a) {{
      if (a.getAttribute('href') === '#' + cur.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }});
  }}
  var ticking = false;
  window.addEventListener('scroll', function () {{
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {{ ticking = false; spy(); }});
  }}, {{ passive: true }});
  window.addEventListener('resize', spy);
  spy();
  var fold = document.querySelector('.ltoc-m');
  fold.querySelectorAll('a').forEach(function (a) {{ a.addEventListener('click', function () {{ fold.open = false; }}); }});
}})();
</script>
</body>
</html>
'''
    (ROOT / name / 'index.html').write_text(page, encoding='utf-8')
    print(f'{name}/index.html', len(page.encode()), 'bytes;', len(sections), 'sections; effective', date, ';', len(css), 'bytes of the home styles')


for n, l in PAGES:
    build(n, l)
