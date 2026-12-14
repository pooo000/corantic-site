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
  assert.equal(await page.title(), 'Fault testing for AI lab agents – Corantic');
  assert.equal((await page.locator('h1').innerText()).replace(/\s+/g, ' '), 'Fault-test your lab agents before they touch real hardware.');
  assert.equal(await page.locator('h1').count(), 1);
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  assert.match(description, /^Corantic simulates lab instruments that fail the way real hardware does\./);
  const hero = page.locator('#top');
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

test('on an iPhone the header keeps the logo and Request access, and the run rows stack: the instrument over what it said', async () => {
  const { page, close } = await open('/', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  assert.ok(!(await page.locator('.navlinks').isVisible()));
  assert.ok(await page.locator('nav[aria-label="Main"]').getByRole('link', { name: 'Request access' }).isVisible());
  const row = page.locator('.row').first();
  const [device, said] = await row.locator(':scope > *').evaluateAll(els => [els[1], els[2]].map(e => e.getBoundingClientRect().top));
  assert.ok(said > device + 8, `the message sits under the instrument (${device} → ${said})`);
  const cols = await page.locator('.tiles').evaluate(g => getComputedStyle(g).gridTemplateColumns.split(' ').length);
  assert.equal(cols, 3);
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
