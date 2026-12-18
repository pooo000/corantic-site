// The vision page (Dec 18, 2026): corantic vision, the glass cell, fault testing for robot vision on glass. Ryan asked
// for a public page on corantic.com that shows the simulator next to real reference photos, the good results and the bad
// ones. It wears the home page's look (its styles, logo, nav and footer are copied from /index.html) with its own
// sections; front matter only so that Jekyll lists it in the sitemap. Later that day Ryan asked for real-world examples
// only, no renders: every picture is an openly licensed photo from Wikimedia Commons, resized and otherwise unchanged
// and credited next to it, and the sim's side is the numbers measured on corantic-vision 0.4.0.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startServer, launch, buildSite } = require('./helpers');

const EMAIL = 'ryan@corantic.com';
// the two agents' campaigns on corantic-vision 0.4.0 (46 runs each, seed 7), as the page states them
const RESULTS = ['54%', '17%', '20%', '681 s', '292 s', '54, in 11 runs', '168, in 9 runs', '4,180 spots', '34 spots', '48%', '26%'];
const ACCESS = `mailto:${EMAIL}?subject=Corantic%20vision%20access%20request`;
let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser.close(); await server.close(); });

async function open(options = {}, mode = null) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  if (mode) await ctx.addInitScript(m => { try { localStorage.setItem('corantic-mode', m); } catch (e) { /* none */ } }, mode);
  const page = await ctx.newPage();
  const errors = [];
  const failed = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(server.url)) failed.push(`${r.status()} ${r.url()}`); });
  await page.goto(server.url + '/vision/', { waitUntil: 'load' });
  return { page, ctx, errors, failed, close: () => ctx.close() };
}

// lazy pictures load as they come into view: scroll the whole page first
async function loadAll(page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= h; y += 600) { await page.evaluate(v => window.scrollTo(0, v), y); await page.waitForTimeout(40); }
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    for (const img of document.images) if (img.offsetParent !== null && !img.complete) await new Promise(r => { img.onload = img.onerror = r; });
  });
}

test('the hero: the headline, the line under it, Request access and See the photo test', async () => {
  const { page, errors, close } = await open();
  assert.equal(await page.title(), 'Fault testing for robot vision on glass – Corantic');
  assert.equal((await page.locator('h1').innerText()).replace(/\s+/g, ' '), 'Fault testing for robot vision on glass.');
  assert.equal(await page.locator('h1').count(), 1);
  assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /^A simulated glass panel with the cameras, lidars and brush/);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://corantic.com/vision/');
  const hero = page.locator('#top');
  assert.match(await hero.locator('.lede').innerText(), /^A simulated glass panel in real photographed streets\..*checked against real photos\.$/);
  assert.equal(await hero.getByRole('link', { name: 'Request access' }).getAttribute('href'), ACCESS);
  assert.equal(await hero.getByRole('link', { name: 'See the photo test' }).getAttribute('href'), '#photos');
  assert.equal(await hero.locator('.strip figure.is-real img').count(), 4, 'four real photos, no renders');
  assert.ok(!(await page.content()).includes('{{'), 'every value is filled in');
  assert.deepEqual(errors, []);
  await close();
});

test('every button goes somewhere real: email for access and contact, the home page, Terms and Privacy', async () => {
  const { page, close } = await open();
  const links = await page.locator('a').evaluateAll(as => as.map(a => [a.textContent.trim(), a.getAttribute('href')]));
  const access = links.filter(([text]) => text === 'Request access');
  assert.ok(access.length >= 3, `${access.length} Request access buttons`);
  for (const [text, href] of access) assert.equal(href, ACCESS, text);
  const map = Object.fromEntries(links);
  assert.equal(map['Contact us'], `mailto:${EMAIL}`);
  assert.equal(map['Lab agents'], '/');
  assert.equal(map['Terms of Service'], '/terms/');
  assert.equal(map['Privacy Policy'], '/privacy/');
  assert.equal(await page.locator('nav[aria-label="Main"] a[aria-label="corantic home"]').getAttribute('href'), '/');
  assert.ok(!links.some(([, href]) => href === '#'), 'no button left pointing at nothing');
  const mail = links.map(([, h]) => h).filter(h => h && h.startsWith('mailto:'));
  for (const h of mail) assert.ok(h.startsWith(`mailto:${EMAIL}`), h);
  await close();
});

test('every link inside the page lands on a section that exists', async () => {
  const { page, close } = await open();
  const targets = await page.locator('a[href^="#"]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href').slice(1)))]);
  assert.ok(targets.length >= 4, targets.join(', '));
  for (const id of targets) assert.equal(await page.locator(`[id="${id}"]`).count(), 1, `#${id}`);
  await close();
});

test('every picture loads from the site, with its size set and words for what it shows', async () => {
  const { page, failed, close } = await open();
  await loadAll(page);
  const imgs = await page.locator('img').evaluateAll(list => list.map(i => ({
    src: i.getAttribute('src'), shown: i.offsetParent !== null, ok: i.naturalWidth > 0,
    w: i.getAttribute('width'), h: i.getAttribute('height'), alt: i.getAttribute('alt'),
  })));
  assert.ok(imgs.length >= 19, `${imgs.length} pictures`);
  for (const i of imgs) {
    assert.ok(i.src.startsWith('/img/vision/') && i.src.endsWith('.webp'), i.src);
    assert.ok(Number(i.w) > 0 && Number(i.h) > 0, `${i.src}: width and height set`);
    if (i.shown) assert.ok(i.ok, `${i.src} loads`);
    assert.ok(i.alt !== null, `${i.src}: has alt`);
  }
  // real photos only (Ryan: "use real world examples, don't use your rendered stuff")
  for (const i of imgs) assert.match(i.src, /^\/img\/vision\/real-\d\d\.webp$/);
  assert.deepEqual(imgs.filter(i => !i.alt).map(i => i.src), []);
  const files = fs.readdirSync(path.join(__dirname, '..', 'img', 'vision'));
  assert.deepEqual(files.filter(f => !/^real-\d\d\.webp$/.test(f)), [], 'no renders left in img/vision');
  for (const i of imgs) assert.ok(fs.existsSync(path.join(__dirname, '..', i.src)), i.src);
  assert.deepEqual(failed, []);
  await close();
});

test('every real photo is credited next to it: the author, the licence and its Commons page; the list has all 15', async () => {
  const { page, close } = await open();
  const reals = await page.locator('figure.is-real').evaluateAll(fs => fs.map(f => ({
    src: f.querySelector('img').getAttribute('src'),
    links: [...f.querySelectorAll('figcaption a')].map(a => [a.textContent.trim(), a.getAttribute('href')]),
  })));
  assert.equal(new Set(reals.map(r => r.src)).size, 15);
  for (const r of reals) {
    assert.match(r.src, /^\/img\/vision\/real-\d\d\.webp$/);
    assert.equal(r.links.length, 2, r.src);
    assert.match(r.links[0][0], /^Photo: .+/, r.src);
    assert.match(r.links[0][1], /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, r.src);
    assert.ok(r.links[1][0].length > 2 && r.links[1][1].startsWith('https://'), `${r.src}: licence ${r.links[1]}`);
  }
  const listed = await page.locator('#credits li').evaluateAll(ls => ls.map(l => l.querySelector('a').getAttribute('href')));
  assert.equal(listed.length, 15);
  for (const href of listed) assert.match(href, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  assert.deepEqual(new Set(listed), new Set(reals.map(r => r.links[0][1])), 'the list and the pictures name the same photos');
  await close();
});

test('the photo test shows what matches, what was fixed and what is still wrong, with the measured numbers', async () => {
  const { page, close } = await open();
  const groups = await page.locator('#photos .grp').allInnerTexts();
  assert.deepEqual(groups.map(g => g.trim()), ['Matches', 'Was wrong, fixed in 0.3.0', 'Was wrong, fixed in 0.4.0', 'Still wrong']);
  const chips = await page.locator('#photos .card-b .chip').allInnerTexts();
  assert.deepEqual([chips.filter(c => c === 'Matches').length, chips.filter(c => c === 'Fixed').length,
    chips.filter(c => c === 'Still wrong').length], [4, 8, 1]);
  // every picture in the photo test is a real photo: the sim's side is its numbers
  const labels = await page.locator('#photos figcaption b').allInnerTexts();
  assert.ok(labels.length >= 15);
  assert.deepEqual([...new Set(labels)], ['Real']);
  const text = await page.locator('#photos').innerText();
  for (const n of ['29', '16–26', '0.71', '~150,000', '8%', '16%', '39%', '264 px → 1', '0.5%', '2.6%', '13 real streets',
    'Poly Haven, CC0', '11–16×', '1.3 mm', 'annealed 1 px', 'tempered 199 px']) {
    assert.ok(text.includes(n), n);
  }
  const results = await page.locator('#results').innerText();
  for (const n of RESULTS) assert.ok(results.includes(n), n);
  await close();
});

test('light first, the moon button turns the page black, and the choice holds on the next visit', async () => {
  const { page, errors, close } = await open();
  const look = () => page.evaluate(() => ({
    mode: document.querySelector('.cx').dataset.mode, html: getComputedStyle(document.documentElement).backgroundColor,
    page: getComputedStyle(document.querySelector('.cx')).backgroundColor,
    theme: document.querySelector('meta[name="theme-color"]').content,
    pressed: document.querySelector('.theme-btn').getAttribute('aria-pressed'),
  }));
  assert.deepEqual(await look(), { mode: 'light', html: 'rgb(245, 247, 247)', page: 'rgb(245, 247, 247)', theme: '#F5F7F7',
    pressed: 'false' });
  await page.locator('.theme-btn').click();
  await page.waitForFunction(() => document.querySelector('.cx').dataset.switching === 'false');
  assert.deepEqual(await look(), { mode: 'dark', html: 'rgb(0, 0, 0)', page: 'rgb(0, 0, 0)', theme: '#000000',
    pressed: 'true' });
  assert.equal(await page.evaluate(() => localStorage.getItem('corantic-mode')), 'dark');
  await page.reload({ waitUntil: 'load' });
  assert.equal((await look()).mode, 'dark', 'kept after a reload');
  await page.locator('.theme-btn').click();
  assert.equal((await look()).html, 'rgb(245, 247, 247)', 'and back to light');
  assert.deepEqual(errors, []);
  await close();
});

for (const [width, height] of [[375, 812], [390, 844], [768, 1024], [1280, 860], [1440, 900]]) {
  test(`at ${width}px nothing scrolls sideways, and every button is at least 44px tall`, async () => {
    const { page, close } = await open({ viewport: { width, height } });
    await loadAll(page);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(over <= 0, `${over}px too wide`);
    const short = await page.locator('a.btn, button').evaluateAll(els => els
      .filter(e => e.offsetParent !== null).map(e => [e.textContent.trim(), e.getBoundingClientRect().height]).filter(([, h]) => h < 43.5));
    assert.deepEqual(short, []);
    await close();
  });
}

test('on a phone the menu opens with the sections and Request access, and picking one closes it', async () => {
  const { page, close } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  assert.ok(!(await page.locator('.nav-links').isVisible()));
  const menuBtn = page.locator('.menu-btn');
  assert.equal(await menuBtn.getAttribute('aria-expanded'), 'false');
  await menuBtn.click();
  assert.equal(await menuBtn.getAttribute('aria-expanded'), 'true');
  assert.deepEqual((await page.locator('.menu a').allInnerTexts()).map(t => t.trim()), ['Photo test', 'Sensors', 'Results', 'Request access']);
  assert.equal(await page.locator('.menu').getByRole('link', { name: 'Request access' }).getAttribute('href'), ACCESS);
  await page.locator('.menu a', { hasText: 'Sensors' }).click();
  assert.ok(!(await page.locator('.menu').isVisible()), 'picking a section closes the menu');
  await menuBtn.click();
  await page.keyboard.press('Escape');
  assert.ok(!(await page.locator('.menu').isVisible()), 'Escape closes it too');
  await close();
});

test('Jekyll passes the page through as written (front matter only, for the sitemap)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'vision', 'index.html'), 'utf8');
  assert.ok(src.startsWith('---\nlayout: null\n---\n<!doctype html>'));
  assert.equal(fs.readFileSync(path.join(buildSite(), 'vision', 'index.html'), 'utf8'), src.replace('---\nlayout: null\n---\n', ''));
});

test('search engines find it: the sitemap lists the vision page once', async () => {
  const sitemap = await (await fetch(server.url + '/sitemap.xml')).text();
  assert.equal(sitemap.match(/<loc>https:\/\/corantic\.com\/vision\/<\/loc>/g)?.length, 1);
});
