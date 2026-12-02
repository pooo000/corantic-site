// The logo since Dec 2, 2026 (Ryan picked "Shear" from the logo canvas's fifth round: "shear looks nice"): streamlines
// of a flow parted round two cores, so the middle opens into an S-shaped channel, and the name in lowercase, "corantic",
// in Roboto Mono Light. The logo kit's SVGs are in _tools/brand/: the full mark, the six-line cut (for 24 to 63 px) and
// the four-line cut (16 to 23 px). The header and the footer draw the six-line cut inline in the ink's color, at 26 and
// 32 px, as the "Meet corantic" redesign does. Before it, from Oct 26, the five-wire mark (_tools/make-logo.py, gone).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startServer, launch, buildSite, ROOT } = require('./helpers');

const PAGES = ['/', '/tools/', '/datasets/', '/waitlist/', '/privacy/', '/terms/'];
const BLOG = ['/blog/', '/blog/heura-eval-004/'];
// the kit's six-line cut: its viewBox and its lines
const SIX = fs.readFileSync(path.join(ROOT, '_tools/brand/mark-six.svg'), 'utf8');
const VIEW = SIX.match(/viewBox="([^"]+)"/)[1];
const LINES = [...SIX.matchAll(/<path d="([^"]+)"/g)].map(m => m[1]);

let server, built, browser;
test.before(async () => {
  server = await startServer();
  built = await startServer(buildSite());
  browser = await launch();
});
test.after(async () => { await browser.close(); await server.close(); await built.close(); });

test('the kit: the full mark, the six-line and the four-line cuts, each a set of round-capped lines in black', () => {
  for (const [file, lines, view] of [['mark.svg', 10, null], ['mark-six.svg', 6, '11.2 11.2 97.6 97.6'], ['mark-four.svg', 4, '15.8 15.8 88.4 88.4']]) {
    const svg = fs.readFileSync(path.join(ROOT, '_tools/brand', file), 'utf8');
    assert.equal((svg.match(/<path /g) || []).length, lines, `${file}: ${lines} lines`);
    assert.match(svg, /stroke="#000"/, file);
    assert.match(svg, /stroke-linecap="round"/, file);
    if (view) assert.match(svg, new RegExp(`viewBox="${view}"`), file);
  }
  assert.equal(VIEW, '11.2 11.2 97.6 97.6');
  assert.equal(LINES.length, 6);
});

test('every page and the blog draw the kit’s six-line mark, in the header and the footer, beside “corantic”', async () => {
  for (const [srv, list] of [[server, PAGES], [built, BLOG]]) {
    for (const p of list) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto(srv.url + p);
      const logos = await page.locator('.ov-logo').evaluateAll(as => as.map(a => {
        const svg = a.querySelector('svg.ov-mark');
        return { href: a.getAttribute('href'), name: a.textContent.trim(), label: a.getAttribute('aria-label'),
          view: svg.getAttribute('viewBox'), hidden: svg.getAttribute('aria-hidden'),
          lines: [...svg.querySelectorAll('path')].map(e => e.getAttribute('d')),
          stroke: svg.querySelector('g').getAttribute('stroke'), width: svg.querySelector('g').getAttribute('stroke-width') };
      }));
      assert.equal(logos.length, 2, `${p}: one in the header, one in the footer`);
      assert.equal(await page.locator('header .ov-logo').count(), 1, p);
      assert.equal(await page.locator('footer .ov-logo').count(), 1, p);
      for (const l of logos) {
        assert.deepEqual([l.href, l.name, l.label, l.view, l.hidden, l.stroke, l.width],
          ['/', 'corantic', 'corantic home', VIEW, 'true', 'currentColor', '5.6'], p);
        assert.deepEqual(l.lines, LINES, `${p}: the kit's lines, as they are`);
      }
      await ctx.close();
    }
  }
});

test('the mark is the ink, light or dark, level with the name: 26px in the header, 32px in the footer', async () => {
  for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ colorScheme: theme, viewport: { width: 1280, height: 860 } });
    const page = await ctx.newPage();
    await page.goto(server.url + '/tools/');
    for (const [where, size, font, gap, ink] of [['.ov-top', 26, '19px', 12, theme === 'light' ? 'rgb(0, 0, 0)' : 'rgb(245, 245, 245)'],
      ['.ov-foot', 32, '23px', 15, 'rgb(245, 245, 245)']]) {
      const got = await page.locator(`${where} .ov-logo`).evaluate(a => {
        const svg = a.querySelector('svg');
        const r = svg.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(a.lastChild);
        const t = range.getBoundingClientRect();
        const s = getComputedStyle(a);
        return { color: getComputedStyle(svg).color, text: s.color, w: r.width, h: r.height, font: s.fontSize, weight: s.fontWeight,
          family: s.fontFamily, mid: r.top + r.height / 2, textMid: t.top + t.height / 2, gap: t.left - r.right };
      });
      const at = `${theme}, ${where}`;
      assert.equal(got.color, got.text, `${at}: the mark is the logo's ink`);
      assert.equal(got.color, ink, at);
      assert.deepEqual([got.w, got.h], [size, size], at);
      assert.deepEqual([got.font, got.weight], [font, '300'], `${at}: the name in Light`);
      assert.match(got.family, /^"?Roboto Mono"?, /, at);
      assert.ok(Math.abs(got.mid - got.textMid) < 2, `${at}: level with the name (${got.mid} vs ${got.textMid})`);
      assert.ok(Math.abs(got.gap - gap) < 1.5, `${at}: ${gap}px from the name, got ${got.gap}`);
    }
    await ctx.close();
  }
});

test('black and white only: no orange in any served page, style or script', () => {
  const files = ['index.html', 'waitlist/index.html', 'privacy/index.html', 'terms/index.html', '_layouts/default.html',
    '_layouts/blog.html', '_layouts/post.html', '_includes/head.html', '_includes/header.html',
    '_includes/footer.html', '_includes/logo.html', 'home.css', 'form.js', 'blog/index.html', 'site.css', 'blog.css', 'legal.css', 'waitlist/waitlist.css', 'site.js',
    'home.js', 'waitlist/waitlist.js', 'qol.js', 'favicon.svg'];
  for (const file of files) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.doesNotMatch(text, /#ff4f00|#ff6a26|--accent/i, `${file}: no Heura orange`);
    assert.doesNotMatch(text, /<span class="ov-mark"/, `${file}: no old square`);
  }
  assert.equal(fs.existsSync(path.join(ROOT, '_tools/make-logo.py')), false, 'the old mark’s drawing is gone');
});
