// The home page (Dec 13, 2026: fault testing for AI lab agents, from the "Corantic landing page" canvas,
// https://claude.ai/artifact/53MQP51yM9mD3xSoRJaHQR, turned into a plain index.html). A page of its
// own: no Jekyll layout, its own header and footer, Roboto Mono, and the colorway Ryan picked (#324A57, #456377,
// #25211F, #C2D7E2, #A3B2B5, #6B8EA3). The old post-training home page is in git history (before this date).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startServer, launch, buildSite } = require('./helpers');

const EMAIL = 'ryan@heurastudios.com';
let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser.close(); await server.close(); });

async function open(urlPath, options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await ctx.newPage();
  const errors = [];
  const failed = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(server.url)) failed.push(`${r.status()} ${r.url()}`); });
  await page.goto(server.url + urlPath, { waitUntil: 'load' });
  return { page, errors, failed, close: () => ctx.close() };
}

test('the hero: the headline, the lead, Request access and See how it works', async () => {
  const { page, errors, close } = await open('/');
  assert.equal(await page.title(), 'Real-world fault testing for lab agents – Corantic');
  assert.equal((await page.locator('h1').innerText()).replace(/\s+/g, ' '), 'Real-world fault testing for lab agents.');
  assert.equal(await page.locator('h1').count(), 1);
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  assert.match(description, /^Corantic simulates lab instruments that fail the way real hardware does\./);
  const hero = page.locator('#top');
  // Dec 14: the line under the headline is one sentence now (the canvas's "subhero fix"), and the link preview says the same
  assert.equal(await hero.locator('.lede').first().innerText(), 'Simulated instruments that fail like real ones.');
  assert.equal(await page.locator('meta[property="og:description"]').getAttribute('content'), 'Simulated instruments that fail like real ones.');
  assert.equal(await hero.getByRole('link', { name: 'Request access' }).first().getAttribute('href'),
    `mailto:${EMAIL}?subject=Corantic%20access%20request`);
  assert.equal(await hero.getByRole('link', { name: 'See how it works' }).getAttribute('href'), '#how');
  assert.deepEqual(errors, []);
  await close();
});

test('every button goes somewhere real: email for access and contact, the app for the console, Terms and Privacy', async () => {
  const { page, close } = await open('/');
  const links = await page.locator('a').evaluateAll(as => as.map(a => [a.textContent.trim(), a.getAttribute('href')]));
  for (const [text, href] of links) {
    if (text === 'Request access') assert.equal(href, `mailto:${EMAIL}?subject=Corantic%20access%20request`, text);
  }
  const map = Object.fromEntries(links);
  assert.equal(map['Open the console'], 'https://app.corantic.com');
  assert.equal(map['Request the full report'], `mailto:${EMAIL}?subject=Corantic%20report%20request`);
  assert.equal(map['Contact us'], `mailto:${EMAIL}`);
  assert.equal(map['Terms of Service'], '/terms/');
  assert.equal(map['Privacy Policy'], '/privacy/');
  assert.ok(!links.some(([, href]) => href === '#start' || href === '#'), 'no button left pointing at nothing');
  await close();
});

test('every link inside the page lands on a section that exists', async () => {
  const { page, close } = await open('/');
  const targets = await page.locator('a[href^="#"]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href').slice(1)))]);
  assert.ok(targets.length >= 6, targets.join(', '));
  for (const id of targets) assert.equal(await page.locator(`[id="${id}"]`).count(), 1, `#${id}`);
  await close();
});

test('every logo and picture loads, from the site itself, with its own size set', async () => {
  const { page, failed, close } = await open('/');
  await page.evaluate(async () => {
    for (const img of document.images) { img.loading = 'eager'; if (!img.complete) await new Promise(r => { img.onload = img.onerror = r; }); }
  });
  const imgs = await page.locator('img').evaluateAll(list => list.map(i => ({ src: i.getAttribute('src'), ok: i.naturalWidth > 0, w: i.getAttribute('width'), h: i.getAttribute('height') })));
  assert.ok(imgs.length >= 20, `${imgs.length} images`);
  for (const i of imgs) {
    assert.ok(i.ok, `${i.src} loads`);
    assert.match(i.src, /^\/img\/landing\//, i.src);
    assert.ok(i.w && i.h, `${i.src} has width and height`);
  }
  assert.deepEqual(failed, []);
  await close();
});

test('the code window: Campaign and Runner swap the output and the title, and say which one is showing', async () => {
  const { page, close } = await open('/');
  const campaign = page.locator('[data-tab="campaign"]');
  const runner = page.locator('[data-tab="runner"]');
  assert.equal(await campaign.getAttribute('aria-pressed'), 'true');
  assert.ok(await page.locator('[data-panel="campaign"]').isVisible());
  assert.ok(!(await page.locator('[data-panel="runner"]').isVisible()));
  assert.equal(await page.locator('#win-title').innerText(), 'corantic — campaign.py');
  await runner.click();
  assert.equal(await runner.getAttribute('aria-pressed'), 'true');
  assert.equal(await campaign.getAttribute('aria-pressed'), 'false');
  assert.ok(await page.locator('[data-panel="runner"]').isVisible());
  assert.ok(!(await page.locator('[data-panel="campaign"]').isVisible()));
  assert.equal(await page.locator('#win-title').innerText(), 'corantic — flex_live.py');
  await campaign.click();
  assert.ok(await page.locator('[data-panel="campaign"]').isVisible());
  await close();
});

test('the campaign numbers are the real ones: 48 and 24 wrong plates of 120, lines 56, 40 and 50 first', async () => {
  const { page, close } = await open('/');
  const text = await page.locator('#results').innerText();
  for (const s of ['40%', '20%', '48', '24', '13 of 53 became wrong plates', '9 of 18 became wrong plates', '2 of 2 became wrong plates']) {
    assert.ok(text.includes(s), s);
  }
  await close();
});

for (const [width, height] of [[375, 812], [390, 844], [430, 932], [768, 1024], [1280, 860], [1440, 900]]) {
  test(`at ${width}px nothing scrolls sideways, and every button is at least 44px tall`, async () => {
    const { page, close } = await open('/', { viewport: { width, height } });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(over <= 0, `${over}px too wide`);
    const short = await page.locator('a.btn, button').evaluateAll(els => els
      .filter(e => e.offsetParent !== null).map(e => [e.textContent.trim(), e.getBoundingClientRect().height]).filter(([, h]) => h < 43.5));
    assert.deepEqual(short, []);
    await close();
  });
}

test('on an iPhone the header keeps the logo and Request access, and the demo fits the screen with its pause button', async () => {
  const { page, close } = await open('/', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  assert.ok(!(await page.locator('.navlinks').isVisible()));
  assert.ok(await page.locator('nav[aria-label="Main"]').getByRole('link', { name: 'Request access' }).isVisible());
  const box = await page.locator('.demo-video').boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 390, `inside the screen (${box.x}, ${box.width})`);
  assert.ok(Math.abs(box.width / box.height - 1.6) < 0.02, `16:10 (${box.width} x ${box.height})`);
  assert.ok(await page.locator('[data-demo-toggle]').isVisible());
  // a phone plays the 1920 x 1200 copy, not the 3456 x 2160 one computers get
  await page.waitForFunction(() => document.querySelector('.demo-video').readyState >= 1, null, { timeout: 8000 });
  assert.deepEqual(await page.locator('.demo-video').evaluate(v => [new URL(v.currentSrc).pathname, v.videoWidth, v.videoHeight]),
    ['/img/landing/demo.mp4', 1920, 1200]);
  // Dec 14 (Ryan: "optimize the phone version ... it looks like its hella oversized", then "its still a bit big ... scale
  // everything down a bit like the text"): two sizes down on phones, and the
  // agents' 16 tiles four to a row, in four even rows
  const cols = await page.locator('.tiles').evaluate(g => getComputedStyle(g).gridTemplateColumns.split(' ').length);
  assert.equal(cols, 4);
  const px = async (sel) => page.locator(sel).first().evaluate(e => parseFloat(getComputedStyle(e).fontSize));
  assert.equal(await px('h1'), 27, 'the headline');
  assert.equal(await px('.h2'), 21, 'a section title');
  assert.equal(await px('.stat-num'), 38, 'a result number');
  assert.equal(await px('.lede'), 14, 'body text');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, 'no sideways scroll');
  await close();
});

// Dec 13, 2026 (Ryan: "record the process on the app ... have a cursor do the stuff", "dont zoom it", "shorten it"):
// the hero's example is a 17-second recording of the real console at app.corantic.com, a clean run and then a silent
// CNC fault the agent misses, with a custom cursor. MP4 first, WebM for browsers without H.264, a poster, and a pause
// button; with Reduce Motion it waits to be played. Dec 14 (Ryan: "enhance the recording ... make it a lot higher in
// res"): filmed again at 2.7x, computers (641px and up) get a 3456 x 2160 copy (H.264 High 5.1, a level desktop
// browsers decode) and phones keep a 1920 x 1200 one; the poster is 2400 x 1500, a 2x screen's size for the demo.
test('the demo: the console recording plays muted on a loop, from the site, and the button pauses and plays it', async () => {
  const { page, errors, failed, close } = await open('/');
  const video = page.locator('.demo-video');
  const at = await video.evaluate(v => ({ sources: [...v.querySelectorAll('source')].map(s => [s.getAttribute('src'), s.type, s.getAttribute('media')]),
    poster: v.getAttribute('poster'), muted: v.muted, loop: v.loop, inline: v.playsInline, auto: v.autoplay, label: v.getAttribute('aria-label') }));
  assert.deepEqual(at.sources, [['/img/landing/demo-2160p.mp4', 'video/mp4; codecs=avc1.640033', '(min-width: 641px)'],
    ['/img/landing/demo.mp4', 'video/mp4', null], ['/img/landing/demo.webm', 'video/webm', null]]);
  assert.equal(at.poster, '/img/landing/demo-poster.jpg');
  assert.deepEqual([at.muted, at.loop, at.inline, at.auto], [true, true, true, true]);
  assert.match(at.label, /^Demo of the corantic console\./);
  await page.waitForFunction(() => document.querySelector('.demo-video').currentTime > 0.3, null, { timeout: 8000 });
  assert.deepEqual(await video.evaluate(v => [new URL(v.currentSrc).pathname, v.videoWidth, v.videoHeight]),
    ['/img/landing/demo-2160p.mp4', 3456, 2160]);
  assert.deepEqual(await page.evaluate(() => new Promise(done => {
    const im = new Image(); im.onload = () => done([im.naturalWidth, im.naturalHeight]); im.src = '/img/landing/demo-poster.jpg';
  })), [2400, 1500]);
  const toggle = page.locator('[data-demo-toggle]');
  assert.equal(await toggle.getAttribute('aria-label'), 'Pause the demo');
  await toggle.click();
  assert.equal(await video.evaluate(v => v.paused), true);
  assert.equal(await toggle.getAttribute('aria-label'), 'Play the demo');
  await toggle.click();
  await page.waitForFunction(() => !document.querySelector('.demo-video').paused);
  assert.equal(await toggle.getAttribute('aria-label'), 'Pause the demo');
  for (const f of ['demo-2160p.mp4', 'demo.mp4', 'demo.webm', 'demo-poster.jpg']) {
    assert.ok(fs.statSync(path.join(__dirname, '..', 'img', 'landing', f)).size > 50000, f);
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(failed, []);
  await close();
});

test('with Reduce Motion the demo waits on its poster until it is played', async () => {
  const { page, close } = await open('/', { reducedMotion: 'reduce' });
  await page.waitForTimeout(800);
  assert.equal(await page.locator('.demo-video').evaluate(v => v.paused), true);
  assert.equal(await page.locator('[data-demo-toggle]').getAttribute('aria-label'), 'Play the demo');
  await close();
});

test('the link preview is the new card: 1200 by 630, served from the site', async () => {
  const { page, close } = await open('/');
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  assert.equal(og, 'https://corantic.com/img/landing/og.jpg');
  assert.equal(await page.locator('meta[name="twitter:image"]').getAttribute('content'), og);
  const file = path.join(buildSite(), 'img', 'landing', 'og.jpg');
  const buf = fs.readFileSync(file);
  // JPEG: find the SOF0/SOF2 marker for the size
  let i = 2, size = null;
  while (i < buf.length) {
    const marker = buf.readUInt16BE(i);
    const len = buf.readUInt16BE(i + 2);
    if (marker === 0xffc0 || marker === 0xffc2) { size = [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]; break; }
    i += 2 + len;
  }
  assert.deepEqual(size, [1200, 630]);
  await close();
});

test('the page is copied as it is: no front matter, so Jekyll leaves it alone', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(src.startsWith('<!doctype html>'), 'no front matter');
  assert.equal(fs.readFileSync(path.join(buildSite(), 'index.html'), 'utf8'), src);
});

test('search engines still find it: the sitemap lists the home page, once', async () => {
  // (a static file isn't one of Jekyll's pages, so sitemap.xml adds it itself)
  const sitemap = await (await fetch(server.url + '/sitemap.xml')).text();
  assert.equal(sitemap.match(/<loc>https:\/\/corantic\.com\/<\/loc>/g)?.length, 1, sitemap.slice(0, 400));
  assert.match(sitemap, /<loc>https:\/\/corantic\.com\/tools\/<\/loc>/);
});

// Dec 14, 2026 (Ryan: "flip the colors too like just have it default at dark mode on the landing page", then "Dark
// only", then "make the background the entire thing dark mode the entire thing black"): the home page is black from the
// header to the footer. Cards are near-black with a hairline, text is light, the main buttons are white, and the logos
// are drawn white; the two gradient stages (the demo's and the last call to action) keep their colors.
test('the home page is dark: black from top to bottom, light words, white buttons, white logos', async () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const { page, errors, close } = await open('/', { viewport });
    const got = await page.evaluate(() => {
      const css = (sel, prop) => getComputedStyle(document.querySelector(sel))[prop];
      return {
        html: getComputedStyle(document.documentElement).backgroundColor, body: css('body', 'backgroundColor'),
        page: getComputedStyle(document.querySelector('#top').parentElement).backgroundColor,
        foot: css('.foot-panel', 'backgroundColor'), h1: css('h1', 'color'), lede: css('.lede', 'color'),
        btn: [css('.b-ink', 'backgroundColor'), css('.b-ink', 'color')], nav: css('nav[aria-label="Main"]', 'backgroundColor'),
        scheme: getComputedStyle(document.documentElement).colorScheme,
        theme: document.querySelector('meta[name="theme-color"]').content,
        logos: [...document.querySelectorAll('.works img')].map(i => getComputedStyle(i).filter),
        light: [...document.querySelectorAll('section, footer, .panel:not(.stage), .step, .tile, .stat, .fault, .inst')]
          .filter(e => { const m = getComputedStyle(e).backgroundColor.match(/\d+/g); return m && m.length >= 3 && (m.length < 4 || +m[3] > 0) && +m[0] + +m[1] + +m[2] > 120; })
          .map(e => e.className || e.tagName),
      };
    });
    assert.deepEqual([got.html, got.body, got.page, got.foot], Array(4).fill('rgb(0, 0, 0)'), `${viewport.width}: black`);
    assert.equal(got.h1, 'rgb(245, 245, 245)');
    assert.equal(got.lede, 'rgb(163, 178, 181)');
    assert.deepEqual(got.btn, ['rgb(255, 255, 255)', 'rgb(0, 0, 0)']);
    assert.equal(got.nav, 'rgb(10, 10, 10)');
    assert.equal(got.scheme, 'dark');
    assert.equal(got.theme, '#000000');
    assert.ok(got.logos.length === 5 && got.logos.every(f => f === 'brightness(0) invert(1)'), got.logos.join(' | '));
    assert.deepEqual(got.light, ['tile', 'inst'], 'only the Any MCP client tile and the CNC card (the fault being shown) are light');
    assert.deepEqual(errors, []);
    await close();
  }
});
