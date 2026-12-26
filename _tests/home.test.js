// The home page (Dec 15, 2026): the "Corantic monster landing page" canvas
// (https://claude.ai/artifact/CkNieSR9smQzPkZw3Dhrau), turned into a plain index.html by build_site_home.py. Ryan asked for a
// page that keeps the old home page's features, looks like the True Metrics landing page and combines ten design skills
// from an X post ("a monstrosity of a landing page"), light with a switch to black ("Light + dark toggle"), with the Heura
// Studios ocean render as the background, recoloured to his Figma gradient (#324A57, #456377, #25211F, #C2D7E2, #A3B2B5,
// #6B8EA3); then "ship". A page of its own: no Jekyll layout, its own header and footer. The page before it (Dec 13-14,
// all black) and the post-training home page before that are in git history.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startServer, launch, buildSite } = require('./helpers');

const EMAIL = 'ryan@corantic.com';
const ACCESS = `mailto:${EMAIL}?subject=Corantic%20access%20request`;
let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser.close(); await server.close(); });

async function open(urlPath, options = {}, mode = null) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  if (mode) await ctx.addInitScript(m => { try { localStorage.setItem('corantic-mode', m); } catch (e) { /* none */ } }, mode);
  const page = await ctx.newPage();
  const errors = [];
  const failed = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(server.url)) failed.push(`${r.status()} ${r.url()}`); });
  await page.goto(server.url + urlPath, { waitUntil: 'load' });
  return { page, ctx, errors, failed, close: () => ctx.close() };
}

test('the hero: the headline, the line under it, Request access and See how it works', async () => {
  const { page, errors, close } = await open('/');
  assert.equal(await page.title(), 'Real-world fault testing for lab agents – Corantic');
  assert.equal((await page.locator('h1').innerText()).replace(/\s+/g, ' '), 'Real-world fault testing for lab agents.');
  assert.equal(await page.locator('h1').count(), 1);
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  assert.match(description, /^Corantic simulates lab instruments that fail the way real hardware does\./);
  const hero = page.locator('#top');
  assert.equal(await hero.locator('.lede').first().innerText(), 'Simulated instruments that fail like real ones.');
  assert.equal(await page.locator('meta[property="og:description"]').getAttribute('content'), 'Simulated instruments that fail like real ones.');
  assert.equal(await hero.getByRole('link', { name: 'Request access' }).first().getAttribute('href'), ACCESS);
  assert.equal(await hero.getByRole('link', { name: 'See how it works' }).getAttribute('href'), '#how');
  assert.ok(!(await page.content()).includes('{{'), 'every value is filled in, scripts or not');
  assert.deepEqual(errors, []);
  await close();
});

test('every button goes somewhere real: email for access and contact, the app, the docs, Terms and Privacy', async () => {
  const { page, close } = await open('/');
  const links = await page.locator('a').evaluateAll(as => as.map(a => [a.textContent.trim(), a.getAttribute('href')]));
  const access = links.filter(([text]) => text === 'Request access');
  assert.ok(access.length >= 3, `${access.length} Request access buttons`);
  for (const [text, href] of access) assert.equal(href, ACCESS, text);
  const map = Object.fromEntries(links);
  assert.equal(map['Open the console'], 'https://app.corantic.com');
  assert.equal(map['Read the docs'], 'https://docs.corantic.com');
  assert.equal(map['Request the full report'], `mailto:${EMAIL}?subject=Corantic%20report%20request`);
  assert.equal(map['Contact us'], `mailto:${EMAIL}`);
  assert.equal(map['Terms of Service'], '/terms/');
  assert.equal(map['Privacy Policy'], '/privacy/');
  assert.equal(await page.locator('nav[aria-label="Main"] a[aria-label="corantic home"]').getAttribute('href'), '/');
  assert.ok(!links.some(([, href]) => href === '#start' || href === '#'), 'no button left pointing at nothing');
  await close();
});

test('every link inside the page lands on a section that exists', async () => {
  const { page, close } = await open('/');
  const targets = await page.locator('a[href^="#"]').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href').slice(1)))]);
  assert.ok(targets.length >= 5, targets.join(', '));
  for (const id of targets) assert.equal(await page.locator(`[id="${id}"]`).count(), 1, `#${id}`);
  await close();
});

// Dec 19, 2026 (Ryan: "render a cobot arm ... hyper realistic ... like on the landing page thing"), live Dec 21 as a
// version that moved with the scroll; then Dec 24: "just remove the cobot and keep the first version that doesnt move like
// the one thats on the side. The first version you made". So the first render stands still at the right of the hero, its
// base behind the demo. Later on Dec 24 ("optimize phone version more like try to get the phone version robot to be a bit
// smsller so the demo vid is locked"): phones get the same picture in one screen, a smaller arm at the right of the copy
// (it stood under it, 488px tall, with the demo 1074px down the page), the whole demo under them and the logos in a row
// below. The scrolling version is in git history (2269285), and since Dec 26 the render is the matte one (see its test).
const COBOT = path.join(__dirname, '..', 'img', 'home', 'cobot');
// the arm fades up once on load; measure after that
const settle = page => page.waitForFunction(() => document.querySelector('#top .bot').getAnimations().every(a => a.playState === 'finished'), null, { timeout: 5000 });

test('the cobot is two still pictures, one for computers and one for phones, and nothing else', () => {
  assert.deepEqual(fs.readdirSync(COBOT).sort(), ['arm-phone.webp', 'arm.webp']);
  const [desk, phone] = ['arm.webp', 'arm-phone.webp'].map(f => fs.statSync(path.join(COBOT, f)).size);
  assert.ok(desk > 50000 && phone > 20000 && phone < desk / 2, `the phone's is the lighter one (${desk}, ${phone})`);
});

// Dec 26 (Ryan: "can you make the robot less reflective bruh like its a bit too reflective"): the same robot from the same
// angle in a matte finish. In the first render the tubes mirrored the studio lights: 13% of the arm was blown out to white and
// the glare ran over the logo on it. Now only the two status rings are that bright.
test('the cobot is matte: nothing but its status rings is blown out to white, and the logo on the arm reads', async () => {
  const { page, close } = await open('/');
  for (const f of ['arm.webp', 'arm-phone.webp']) {
    const at = await page.evaluate(async src => {
      const img = new Image(); img.src = src; await img.decode();
      const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      const share = (x0, y0, x1, y1) => {   // of the solid pixels in this part of the picture, how many are near white
        const w = Math.round((x1 - x0) * cv.width), h = Math.round((y1 - y0) * cv.height);
        const d = g.getImageData(Math.round(x0 * cv.width), Math.round(y0 * cv.height), w, h).data;
        let solid = 0, white = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250) { solid++; if (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] > 230) white++; }
        return white / solid;
      };
      return { size: [cv.width, cv.height], all: share(0, 0, 1, 1), tube: share(0.5, 0.36, 0.72, 0.5) };
    }, '/img/home/cobot/' + f);
    assert.ok(Math.abs(at.size[0] / at.size[1] - 1254 / 1905) < 0.002, `${f} keeps the frame's shape (${at.size})`);
    assert.ok(at.all < 0.025, `${f}: ${(at.all * 100).toFixed(1)}% of the arm is near white`);
    assert.ok(at.tube < 0.005, `${f}: no glare on the upper arm, where the logo is (${(at.tube * 100).toFixed(1)}%)`);
  }
  await close();
});

test('the cobot stands still at the right of the hero, its base behind the demo', async () => {
  const { page, errors, failed, close } = await open('/');
  const bot = page.locator('#top .bot');
  assert.equal(await bot.getAttribute('role'), 'img');
  assert.match(await bot.getAttribute('aria-label'), /cobot/);
  assert.match(await bot.evaluate(el => getComputedStyle(el).backgroundImage), /\/img\/home\/cobot\/arm\.webp/);
  await settle(page);
  const [b, lede, demo] = await Promise.all([bot.boundingBox(), page.locator('#top .lede').first().boundingBox(), page.locator('.demo').first().boundingBox()]);
  assert.ok(b.x + b.width / 2 > 720 && b.x + b.width <= 1440, `right half, on the screen (${b.x}, ${b.width})`);
  assert.ok(lede.x + lede.width < b.x + b.width * 0.25, 'the copy stays clear of the arm');
  assert.ok(b.y + b.height > demo.y, 'its base runs behind the demo');
  assert.equal(await page.locator('#top canvas').count(), 0, 'no moving version');
  await page.evaluate(() => window.scrollTo(0, 200));
  await page.waitForTimeout(300);
  assert.ok(Math.abs((await bot.boundingBox()).y - (b.y - 200)) < 1, 'it scrolls away with the page, no hold');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, 'no sideways scroll');
  assert.deepEqual(errors, []);
  assert.deepEqual(failed, []);
  await close();
});

// Where the arm itself is inside its picture: the head starts 7% in from the left, the shoulder 6%, the elbow ends at 96.5%.
const spots = page => page.evaluate(() => {
  const q = s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const words = document.createRange(); words.selectNodeContents(document.querySelector('#top .lede'));
  return { nav: q('.nav'), h1: q('h1'), lede: { r: Math.max(...[...words.getClientRects()].map(r => r.right)) }, actions: q('#top .actions .btn:last-child'),
    bot: q('#top .bot'), demo: q('.demo-frame'), works: q('#top .works'), frame: q('main.frame'),
    logos: [...document.querySelectorAll('#top .works > :not(p)')].map(e => { const r = e.getBoundingClientRect(); return { x: r.left, r: r.right, mid: r.top + r.height / 2, h: r.height }; }),
    side: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});

// iPhones as Safari shows them, its bars out: 13/14, 15/16, 16 Pro, Pro Max; a small Android; then the same phone with the bars away
for (const [width, height] of [[390, 664], [393, 659], [402, 714], [440, 763], [360, 640], [390, 745], [390, 844]]) {
  test(`on a ${width} x ${height} phone the first screen holds the copy, the cobot beside it and the whole demo`, async () => {
    const { page, errors, failed, close } = await open('/', { viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    assert.match(await page.locator('#top .bot').evaluate(el => getComputedStyle(el).backgroundImage), /\/img\/home\/cobot\/arm-phone\.webp/);
    await settle(page);
    const at = await spots(page);
    assert.ok(at.demo.b <= height, `the whole demo is on the first screen (it ends at ${at.demo.b})`);
    assert.ok(at.nav.b < at.h1.y && at.h1.b < at.actions.y && at.actions.b < at.demo.y, 'top bar, headline, buttons, demo, one under another');
    const head = at.bot.x + at.bot.w * 0.07, shoulder = at.bot.x + at.bot.w * 0.06, elbow = at.bot.x + at.bot.w * 0.965;
    assert.ok(at.lede.r + 8 <= head && at.actions.r + 8 <= shoulder, `the copy stays clear of the arm (${at.lede.r}, ${at.actions.r}, arm from ${shoulder})`);
    assert.ok(at.bot.y >= at.h1.b - 2, 'the arm starts under the headline');
    assert.ok(Math.abs(elbow - at.demo.r) < 2, `its elbow lines up with the demo's right edge (${elbow}, ${at.demo.r})`);
    assert.ok(at.bot.h >= 200 && at.bot.b > at.demo.y + 50, 'its base runs behind the demo');
    assert.equal(at.side, 0, 'no sideways scroll');
    assert.deepEqual(errors, []);
    assert.deepEqual(failed, []);
    await close();
  });
}

test('on a phone the logos are one row under the demo, all five on the screen, with "MCP" for short', async () => {
  for (const width of [320, 360, 390, 440, 600]) {
    const { page, close } = await open('/', { viewport: { width, height: 700 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const at = await spots(page);
    assert.equal(at.logos.length, 5);
    assert.ok(at.logos.every(l => Math.abs(l.mid - at.logos[0].mid) < 2.5), `one row at ${width}px (${at.logos.map(l => Math.round(l.mid))})`);
    at.logos.forEach((l, i) => assert.ok(l.x >= 19 && l.r <= width - 19 && (!i || l.x - at.logos[i - 1].r >= 6), `logo ${i + 1} fits at ${width}px`));
    assert.ok(at.works.y >= at.demo.b + 12 && at.works.b <= at.frame.y - 12, 'between the demo and the next section');
    assert.ok(await page.locator('#top .mcp-short').isVisible() && !(await page.locator('#top .mcp-long').isVisible()));
    await close();
  }
  const { page, close } = await open('/');
  assert.ok(await page.locator('#top .mcp-long').isVisible() && !(await page.locator('#top .mcp-short').isVisible()), 'computers keep the full name');
  await close();
});

test('on the smallest phones, a sideways phone and a tablet the cobot stands beside the copy too, clear of it', async () => {
  for (const [width, height] of [[320, 568], [375, 553], [600, 900], [667, 375], [768, 1024], [844, 390], [880, 1100]]) {
    const { page, close } = await open('/', { viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await settle(page);
    const at = await spots(page), size = `${width} x ${height}`;
    assert.ok(at.bot.y < at.actions.b + 40 && at.bot.b > at.demo.y, `beside the copy, base behind the demo, at ${size}`);
    assert.ok(at.actions.r + 4 <= at.bot.x + at.bot.w * 0.06, `clear of the buttons at ${size} (${at.actions.r}, ${at.bot.x})`);
    assert.ok(at.bot.r <= width + 0.5 && at.side === 0, `on the screen at ${size}`);
    await close();
  }
});

test('with Reduce Motion the cobot skips its fade-up', async () => {
  const { page, close } = await open('/', { reducedMotion: 'reduce' });
  assert.equal(await page.locator('#top .bot').evaluate(el => getComputedStyle(el).animationName), 'none');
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
    assert.match(i.src, /^\/img\/(home|landing)\//, i.src);
    assert.ok(i.w && i.h, `${i.src} has width and height`);
  }
  assert.deepEqual(failed, []);
  await close();
});

// Dec 15 (Ryan: "look at the ocean waves art that you generated and put that as background", then "colorize it and make
// it the blue silver gray color thing of figma i sent earlier"): the hero, the results picture and the closing panel are
// the open-water render mapped onto his gradient; phones get the portrait render; night is a near-black version, so the
// page stays black.
test('the ocean: the hero, the results picture and the closing panel, light and night, computer and phone', async () => {
  const want = {
    'light 1440': ['ocean-hero-light-d', 'ocean-art-light', 'ocean-cta-light-d'], 'dark 1440': ['ocean-hero-dark-d', 'ocean-art-dark', 'ocean-cta-dark-d'],
    'light 390': ['ocean-hero-light-m', 'ocean-art-light', 'ocean-cta-light-m'], 'dark 390': ['ocean-hero-dark-m', 'ocean-art-dark', 'ocean-cta-dark-m'],
  };
  for (const [key, files] of Object.entries(want)) {
    const [mode, width] = key.split(' ');
    const { page, close } = await open('/', { viewport: { width: +width, height: 844 } }, mode);
    const got = await page.evaluate(() => ['#top', '.case-art', '.cta'].map(sel => {
      const m = getComputedStyle(document.querySelector(sel)).backgroundImage.match(/url\("?([^")]+)"?\)/);
      return m ? new URL(m[1]).pathname : null;
    }));
    assert.deepEqual(got, files.map(f => `/img/home/${f}.webp`), key);
    for (const p of got) {
      const res = await page.evaluate(async u => { const r = await fetch(u); return [r.status, r.headers.get('content-type'), (await r.arrayBuffer()).byteLength]; }, p);
      assert.equal(res[0], 200, p);
      assert.equal(res[1], 'image/webp', p);
      assert.ok(res[2] > 10000, p);
    }
    await close();
  }
});

// Ryan: "Light + dark toggle". Light first; the moon button switches to pure black (#000000, as the home page was on Dec 14),
// and the choice is kept per browser, applied before the page first paints.
test('light first, the moon button turns the page black, and the choice holds on the next visit', async () => {
  const { page, errors, close } = await open('/');
  const look = () => page.evaluate(() => ({
    mode: document.querySelector('.cx').dataset.mode, html: getComputedStyle(document.documentElement).backgroundColor,
    body: getComputedStyle(document.body).backgroundColor, page: getComputedStyle(document.querySelector('.cx')).backgroundColor,
    scheme: getComputedStyle(document.documentElement).colorScheme, theme: document.querySelector('meta[name="theme-color"]').content,
    pressed: document.querySelector('.theme-btn').getAttribute('aria-pressed'), h1: getComputedStyle(document.querySelector('h1')).color,
  }));
  assert.deepEqual(await look(), { mode: 'light', html: 'rgb(245, 247, 247)', body: 'rgb(245, 247, 247)', page: 'rgb(245, 247, 247)',
    scheme: 'light', theme: '#F5F7F7', pressed: 'false', h1: 'rgb(13, 22, 27)' });
  await page.locator('.theme-btn').click();
  await page.waitForFunction(() => document.querySelector('.cx').dataset.switching === 'false');
  assert.deepEqual(await look(), { mode: 'dark', html: 'rgb(0, 0, 0)', body: 'rgb(0, 0, 0)', page: 'rgb(0, 0, 0)',
    scheme: 'dark', theme: '#000000', pressed: 'true', h1: 'rgb(245, 245, 245)' });
  assert.equal(await page.evaluate(() => localStorage.getItem('corantic-mode')), 'dark');
  await page.reload({ waitUntil: 'load' });
  assert.equal((await look()).mode, 'dark', 'kept after a reload');
  await page.locator('.theme-btn').click();
  assert.equal((await look()).html, 'rgb(245, 247, 247)', 'and back to light');
  assert.deepEqual(errors, []);
  await close();
  // the saved choice is on the page before its script runs: no white flash for someone who picked black
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('corantic-mode', 'dark'); } catch (e) { /* none */ } });
  const early = await ctx.newPage();
  await early.route('**/*', route => route.request().resourceType() === 'document' ? route.continue() : route.abort());
  await early.goto(server.url + '/', { waitUntil: 'domcontentloaded' });
  assert.equal(await early.evaluate(() => getComputedStyle(document.documentElement).backgroundColor), 'rgb(0, 0, 0)');
  await ctx.close();
});

test('the results: No checks and Liquid-sensor checks swap the case study, and say which one is showing', async () => {
  const { page, close } = await open('/');
  const tabs = page.locator('#results [role="tab"]');
  const shown = () => page.locator('#results .case-h').evaluateAll(els => els.filter(e => e.offsetParent !== null).map(e => e.textContent.trim().slice(0, 17)));
  assert.deepEqual(await shown(), ['40% wrong plates.']);
  assert.equal(await tabs.nth(0).getAttribute('aria-selected'), 'true');
  await tabs.nth(1).click();
  assert.deepEqual(await shown(), ['20% wrong plates.']);
  assert.deepEqual([await tabs.nth(0).getAttribute('aria-selected'), await tabs.nth(1).getAttribute('aria-selected')], ['false', 'true']);
  await close();
});

test('the campaign numbers are the real ones: 48 and 24 wrong plates of 120, lines 56, 40 and 50 first', async () => {
  const { page, close } = await open('/');
  const text = await page.locator('#results').evaluate(e => e.textContent.replace(/\s+/g, ' '));
  for (const s of ['40%', '20%', '48', '24', '13 of 53 became wrong plates', '9 of 18 became wrong plates', '2 of 2 became wrong plates']) {
    assert.ok(text.includes(s), s);
  }
  await close();
});

test('the developer window: Program, Campaign and Runner swap what it shows, and say which one is showing', async () => {
  const { page, close } = await open('/');
  const tabs = page.locator('#developers [role="tablist"][aria-label="Examples"] [role="tab"]');
  const term = page.locator('#developers .term');
  assert.equal(await tabs.count(), 3);
  assert.ok((await term.innerText()).includes('POST /program'), 'Program first: the real POST /program');
  for (const [i, name] of [[1, 'Campaign'], [2, 'Runner'], [0, 'Program']]) {
    await tabs.nth(i).click();
    assert.equal(await tabs.nth(i).innerText(), name);
    assert.deepEqual(await tabs.evaluateAll(ts => ts.map(t => t.getAttribute('aria-selected'))), [0, 1, 2].map(j => String(j === i)));
  }
  await tabs.nth(1).click();
  assert.ok(!(await term.innerText()).includes('POST /program'), 'the Program panel is gone once Campaign is picked');
  await close();
});

test('the diagram: each box says what it does when picked', async () => {
  const { page, close } = await open('/');
  const note = () => page.locator('.node-note').innerText();
  assert.match(await note(), /^Two workcells of simulated instruments/);
  await page.locator('.node', { hasText: 'Report' }).click();
  assert.match(await note(), /^Every call is tagged to its line/);
  assert.equal(await page.locator('.node[data-on="true"]').count(), 1);
  await close();
});

// How it works is four numbered cards (Dec 15, Ryan: "replace the 3d part thing with just text ... the boxes and like the
// 1,2,3 etc and like still keep the scrolling", then "keep the scroll and split them apart"): each card sticks over the
// last as the page scrolls, leaving the earlier cards' headers stacked above it; the card on top fills its number, and
// each header jumps to its step. Screens 600px tall or less get the cards one under another, without sticking.
test('how it works: four cards stack as the page scrolls, the top one is the step, and each header jumps to it', async () => {
  const { page, errors, failed, close } = await open('/');
  const how = page.locator('#how');
  assert.equal(await how.getAttribute('data-steps'), 'live');
  assert.deepEqual(await how.locator('.step-n').allInnerTexts(), ['1', '2', '3', '4']);
  assert.deepEqual(await how.locator('.step-t').allInnerTexts(),
    ['Connect your agent', 'Hide a failure', 'See what really happened', 'Fix the line']);
  assert.deepEqual(await how.locator('.step').evaluateAll(l => l.map(e => getComputedStyle(e).position)),
    ['sticky', 'sticky', 'sticky', 'sticky']);
  assert.equal(await how.locator('video, img').count(), 0, 'no flight and no stills any more');
  const on = () => how.locator('.step').evaluateAll(l => l.map(e => [e.dataset.on, e.dataset.done]));
  await how.locator('.step-top').nth(2).click();
  await page.waitForFunction(() => document.querySelectorAll('#how .step')[2].dataset.on === 'true', null, { timeout: 8000 });
  await page.waitForTimeout(900);   // let the smooth scroll settle
  assert.deepEqual(await on(), [['false', 'true'], ['false', 'true'], ['true', 'false'], ['false', 'false']]);
  assert.equal(await how.locator('.step-top').nth(2).getAttribute('aria-current'), 'step');
  // the card on top is where it sticks, with the two before it reduced to their headers above it
  const tops = await how.locator('.step').evaluateAll(l => l.map(e => Math.round(e.getBoundingClientRect().top)));
  assert.deepEqual(tops.slice(0, 3), [88, 152, 216]);
  // scrolling on brings up the last card; scrolling back up to the start makes the first one current again
  await how.locator('.step-top').nth(3).click();
  await page.waitForFunction(() => document.querySelectorAll('#how .step')[3].dataset.on === 'true', null, { timeout: 8000 });
  await page.evaluate(() => window.scrollTo(0, document.getElementById('how').offsetTop - 200));
  await page.waitForFunction(() => document.querySelectorAll('#how .step')[0].dataset.on === 'true', null, { timeout: 8000 });
  assert.deepEqual(errors, []);
  assert.deepEqual(failed, []);
  await close();

  const short = await open('/', { viewport: { width: 1280, height: 560 } });
  assert.equal(await short.page.locator('#how').getAttribute('data-steps'), 'static');
  assert.equal(await short.page.locator('#how .step').first().evaluate(e => getComputedStyle(e).position), 'relative');
  await short.close();

  const still = await open('/', { reducedMotion: 'reduce' });
  await still.page.locator('#how .step-top').nth(1).click();
  await still.page.waitForFunction(() => document.querySelectorAll('#how .step')[1].dataset.on === 'true', null, { timeout: 8000 });
  assert.equal(await still.page.locator('#how .step-n').first().evaluate(e => getComputedStyle(e).transitionDuration), '0s');
  await still.close();
});

for (const [width, height] of [[375, 812], [390, 844], [430, 932], [768, 1024], [1280, 860], [1440, 900]]) {
  test(`at ${width}px nothing scrolls sideways, and every button is at least 44px tall`, async () => {
    const { page, close } = await open('/', { viewport: { width, height } });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(over <= 0, `${over}px too wide`);
    const short = [];
    for (const y of ['0', "document.getElementById('how').offsetTop + innerHeight", "document.getElementById('developers').offsetTop", 'document.body.scrollHeight']) {
      await page.evaluate(`window.scrollTo(0, ${y})`);
      await page.waitForTimeout(250);
      short.push(...await page.locator('a.btn, button').evaluateAll(els => els
        .filter(e => e.offsetParent !== null).map(e => [e.textContent.trim(), e.getBoundingClientRect().height]).filter(([, h]) => h < 43.5)));
    }
    assert.deepEqual(short, []);
    await close();
  });
}

// Ryan (Dec 18): "put it into like a new tab bar for like the actual home landing page"
test('the top bar has a Vision tab for the glass cell page, on computers, in the phone menu and in the footer', async () => {
  const desk = await open('/');
  assert.equal(await desk.page.locator('.nav-links a', { hasText: 'Vision' }).getAttribute('href'), '/vision/');
  assert.equal(await desk.page.locator('.foot a', { hasText: 'Vision' }).getAttribute('href'), '/vision/');
  await desk.close();
  const phone = await open('/', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await phone.page.locator('.menu-btn').click();
  assert.equal(await phone.page.locator('.menu a', { hasText: 'Vision' }).getAttribute('href'), '/vision/');
  await phone.close();
});

test('on an iPhone the header keeps the logo, the menu opens with Request access, and the demo fits with its pause button', async () => {
  const { page, close } = await open('/', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  assert.ok(!(await page.locator('.nav-links').isVisible()));
  assert.ok(await page.locator('nav[aria-label="Main"] a[aria-label="corantic home"]').isVisible());
  const menuBtn = page.locator('.menu-btn');
  assert.equal(await menuBtn.getAttribute('aria-expanded'), 'false');
  await menuBtn.click();
  assert.equal(await menuBtn.getAttribute('aria-expanded'), 'true');
  assert.equal(await page.locator('.menu').getByRole('link', { name: 'Request access' }).getAttribute('href'), ACCESS);
  await page.locator('.menu a', { hasText: 'Results' }).click();
  assert.ok(!(await page.locator('.menu').isVisible()), 'picking a section closes the menu');
  await page.evaluate(() => window.scrollTo(0, 0));
  const box = await page.locator('.demo-video').boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 390, `inside the screen (${box.x}, ${box.width})`);
  assert.ok(Math.abs(box.width / box.height - 1.6) < 0.02, `16:10 (${box.width} x ${box.height})`);
  assert.ok(await page.locator('.demo-ctl').isVisible());
  // a phone plays the 1920 x 1200 copy, not the 3456 x 2160 one computers get
  await page.waitForFunction(() => document.querySelector('.demo-video').readyState >= 1, null, { timeout: 8000 });
  assert.deepEqual(await page.locator('.demo-video').evaluate(v => [new URL(v.currentSrc).pathname, v.videoWidth, v.videoHeight]),
    ['/img/landing/demo.mp4', 1920, 1200]);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, 'no sideways scroll');
  await close();
});

// Dec 13, 2026 (Ryan: "record the process on the app ... have a cursor do the stuff", "dont zoom it", "shorten it"): the
// hero's example is a 17-second recording of the real console at app.corantic.com. MP4 first, WebM for browsers without
// H.264, a poster, and a pause button; with Reduce Motion it waits to be played. Dec 14 ("make it a lot higher in res"):
// computers (641px and up) get a 3456 x 2160 copy and phones keep a 1920 x 1200 one; the poster is 2400 x 1500 (WebP since
// Dec 24: the same picture at 90 KB instead of 196, now that phones show it on the first screen).
test('the demo: the console recording plays muted on a loop, from the site, and the button pauses and plays it', async () => {
  const { page, errors, failed, close } = await open('/');
  const video = page.locator('.demo-video');
  const at = await video.evaluate(v => ({ sources: [...v.querySelectorAll('source')].map(s => [s.getAttribute('src'), s.type, s.getAttribute('media')]),
    poster: v.getAttribute('poster'), muted: v.muted, loop: v.loop, inline: v.playsInline, auto: v.autoplay, label: v.getAttribute('aria-label') }));
  assert.deepEqual(at.sources, [['/img/landing/demo-2160p.mp4', 'video/mp4; codecs=avc1.640033', '(min-width: 641px)'],
    ['/img/landing/demo.mp4', 'video/mp4', null], ['/img/landing/demo.webm', 'video/webm', null]]);
  assert.equal(at.poster, '/img/landing/demo-poster.webp');
  assert.deepEqual([at.muted, at.loop, at.inline, at.auto], [true, true, true, true]);
  assert.match(at.label, /^Corantic console demo: /);
  await page.waitForFunction(() => document.querySelector('.demo-video').currentTime > 0.3, null, { timeout: 8000 });
  assert.deepEqual(await video.evaluate(v => [new URL(v.currentSrc).pathname, v.videoWidth, v.videoHeight]),
    ['/img/landing/demo-2160p.mp4', 3456, 2160]);
  const toggle = page.locator('.demo-ctl');
  assert.equal(await toggle.getAttribute('aria-label'), 'Pause the demo');
  await toggle.click();
  assert.equal(await video.evaluate(v => v.paused), true);
  assert.equal(await toggle.getAttribute('aria-label'), 'Play the demo');
  await toggle.click();
  await page.waitForFunction(() => !document.querySelector('.demo-video').paused);
  assert.equal(await toggle.getAttribute('aria-label'), 'Pause the demo');
  for (const f of ['demo-2160p.mp4', 'demo.mp4', 'demo.webm', 'demo-poster.webp']) {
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
  assert.equal(await page.locator('.demo-ctl').getAttribute('aria-label'), 'Play the demo');
  await close();
});

// Ryan (Dec 24, by voice): "when I send a link in Instagram or like in WeChat ... the small image ... not corantic.com, just
// the logo and corantic, the regular thing". It was a picture of the hero (og.jpg, still served for previews apps have saved).
test('the link preview is the logo and the name on the ocean: 1200 by 630, served from the site', async () => {
  const { page, close } = await open('/');
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  assert.equal(og, 'https://corantic.com/img/home/og-logo.jpg');
  assert.equal(await page.locator('meta[name="twitter:image"]').getAttribute('content'), og);
  const file = path.join(buildSite(), 'img', 'home', 'og-logo.jpg');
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
