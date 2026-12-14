"""Films the home page's demo (README: Media and icons): python3 capture.py <work folder> [scale], with CORANTIC_INVITE
set. The window is 1280 x 800 at <scale> (2 by default; 2.7 films the 3456 x 2160 take).
The short take: a clean run that passes, then a silent CNC fault armed from the Faults page, the run that misses it,
and line 12 in the agent's code. No camera moves; every cursor move is stored with its start and end."""
import json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import labclient as L
from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/corantic-demo'
SCALE = float(sys.argv[2]) if len(sys.argv) > 2 else 2.0
os.makedirs(OUT, exist_ok=True)
# the lab links' tokens: if one ever shows on screen outside the masked #agent-url, stop before keeping that picture
SECRETS = [u.rstrip('/').rsplit('/', 1)[-1] for u in (L.LAB['agent'], L.LAB['console'])]
assert all(len(s) >= 8 for s in SECRETS), 'unexpected lab link shape'
LEAKS = '''secrets => {
  const hits = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const el = n.parentElement;
    if (!el || el.closest('#agent-url') || !secrets.some(s => n.nodeValue.includes(s))) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && parseFloat(cs.fontSize) > 0) hits.push(el.tagName + '#' + el.id);
  }
  for (const f of document.querySelectorAll('input, textarea'))
    if (secrets.some(s => (f.value || '').includes(s))) hits.push(f.tagName + '#' + f.id);
  return hits;
}'''
PROTOCOL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'machine_tending.py')
URL = L.LAB['console']
SCEN = [x for x in L.http(f'{L.CONSOLE}/scenarios') if x['name'] == 'cobot_machine_tending'][0]
CLEAN = dict(SCEN, faults=[])
PREFS = {'cw': 'yacht', 'mode': 'light', 'font': 'roboto', 'size': 'm', 'weight': 'regular', 'corners': 'square',
         'density': 'comfortable', 'motion': 'off', 'layout': 'timeline'}
MASK = '''#agent-url{font-size:0!important}#agent-url::after{content:"app.corantic.com";font-size:13px}'''
ev = {'scenes': []}
n = 0

class Scene:
    def __init__(self, name, page, xy):
        self.name, self.p, self.t, self.xy = name, page, 0.0, xy
        self.stills, self.moves, self.clicks = [], [], []
        self.d = {'name': name, 'stills': self.stills, 'moves': self.moves, 'clicks': self.clicks, 'start': list(xy)}
        ev['scenes'].append(self.d)
    def shot(self, at=None):
        global n
        hits = self.p.evaluate(LEAKS, SECRETS)
        if hits:
            raise SystemExit(f'a lab link shows on screen ({", ".join(hits)}): nothing kept past this point')
        n += 1
        path = f'{OUT}/s{n:04d}.jpg'
        self.p.screenshot(path=path, type='jpeg', quality=92)
        self.stills.append((self.t if at is None else at, path))
    def hold(self, d):
        self.t += d
    def move(self, x, y):
        x0, y0 = self.xy
        d = min(0.68, max(0.36, 0.26 + math.hypot(x - x0, y - y0) / 1800))
        self.moves.append((self.t, self.t + d, x0, y0, x, y))
        self.xy, self.t = (x, y), self.t + d
        self.p.mouse.move(x, y)
        self.p.wait_for_timeout(160)
        self.shot()
    def click(self, loc, then=None, settle=500):
        b = loc.bounding_box()
        self.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
        self.t += 0.07
        self.clicks.append(self.t)
        self.p.mouse.down(); self.p.mouse.up()
        if then: then()
        self.p.wait_for_timeout(settle)
        self.t += 0.08
        self.shot()

def calls_shown(p):
    try:
        return int((p.locator('#n-calls').text_content() or '0').strip() or 0)
    except Exception:
        return -1

def agent_run(sc, per=0.12, slow=None):
    count = [0]
    def after(dev, cmd, params, res):
        count[0] += 1
        deadline = time.time() + 6
        while calls_shown(sc.p) < count[0] and time.time() < deadline:
            sc.p.wait_for_timeout(80)
        sc.p.wait_for_timeout(120)
        sc.shot()
        sc.t += (slow or {}).get(count[0], per)
    return L.run(PROTOCOL, after_call=after)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={'width': 1280, 'height': 800}, device_scale_factor=SCALE, color_scheme='light', reduced_motion='reduce')
    ctx.add_init_script(f"localStorage.setItem('corantic-console', JSON.stringify({json.dumps(PREFS)}))")
    p = ctx.new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)[:200]))
    p.goto(URL + '#/live', wait_until='load')
    p.add_style_tag(content=MASK)
    side = lambda href: p.locator(f'nav a[href="#/{href}"], aside a[href="#/{href}"]').first

    # ---- A: the straightforward run
    L.control('scenario', CLEAN)
    p.wait_for_timeout(1600)
    p.mouse.move(1000, 560)
    A = Scene('clean', p, (1000, 560))
    A.shot()
    A.hold(0.35)
    agent_run(A, per=0.12)
    A.hold(1.3)
    A.d['length'] = A.t

    # ---- B: arm a silent fault on the CNC's third cycle and run again
    L.control('scenario', CLEAN)
    p.evaluate("location.hash = '#/faults'")
    p.wait_for_timeout(1500)
    p.mouse.move(900, 640)
    B = Scene('fault', p, (900, 640))
    B.shot()
    B.hold(0.25)
    B.click(p.locator('#f-device'), then=lambda: p.select_option('#f-device', 'cnc'), settle=500)
    B.hold(0.1)
    B.click(p.locator('#f-command'), then=lambda: p.select_option('#f-command', 'run_cycle'), settle=500)
    B.hold(0.1)
    def type3():
        p.locator('#f-nth').fill('')
        p.keyboard.type('3')
    B.click(p.locator('#f-nth'), then=type3, settle=400)
    B.hold(0.1)
    B.click(p.locator('#arm button[type="submit"]'), settle=700)
    B.hold(0.7)
    B.click(side('live'), settle=1200)
    B.hold(0.25)
    agent_run(B, per=0.12, slow={21: 0.25, 22: 1.1})
    B.hold(0.9)
    B.click(side('code'), settle=1000)
    B.hold(0.15)
    line12 = p.locator('#code-view').get_by_text('cnc.run_cycle()').locator('visible=true').first
    line12.wait_for(state='visible', timeout=8000)
    B.click(line12, settle=800)
    B.hold(2.0)
    B.d['length'] = B.t
    ev['errors'] = errors
    json.dump(ev, open(f'{OUT}/events.json', 'w'), indent=1)
    print('stills', n, 'lengths', [round(s.t, 2) for s in (A, B)], 'errors', errors)
    b.close()
