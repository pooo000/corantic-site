// The margins and the pipeline's wires (Ryan, Oct 29, 2026):
// - "make the website background the canvas thingy ... but only have it on the border/right and left sides": the
//   Studio's canvas (its grey and its dot grid) fills the page's margins, left and right of the column, on every page
//   and in both appearances, from the top of the screen ("can you also remove these two sides": the header's white
//   beside the column) down to the footer, and only where a screen leaves room beside the column: not on a phone, not
//   on a 1280px laptop. Nothing of it is ever behind the column's words.
// - "make the canvas thing still and only have the center part scroll": it stays still while the page scrolls.
// - Nov 14: the margins are a photograph now, not the canvas: "a shuffle between the mountains, the ocean and the
//   clouds". One picture per visit (mountains, the ocean or clouds, a third of the time each; clouds are one of five),
//   the same on every page while the visit lasts, never the last visit's twice running; dimmed in dark. Nov 17: "just
//   ditch the ocean stuff and go for the mountain background only": the mountains, always.
// - "make the middle section stand out more": the column was a sheet on the canvas, the page's color with an edge.
// - Nov 16: "a new concept of just having floating islands for text and make everything else just the background ...
//   like cut the strip in the middle", then "ship the computer version". On a computer (1024px and wider) there's no
//   sheet: the picture is the whole page's background and each section is an island floating on it (a reading page's
//   one block is one, as narrow as its column was), the header's capsule floats over it with no strip, and the footer
//   is an island too. Phones and tablets keep the page as it was, with no picture.
// - "for the privacy policy ... add like the pipeline lines as deco", then "make the terms like that too": each legal
//   page's title is a node on a pipeline, wires running in from the left and out past the right, never over the words
//   (on a computer they run to its island's edges). And ("make the bottom privacy and terms and blog thing into the
//   pipelines themselves") the footer is a pipeline: its sections are nodes on the Studio's dark canvas, wired in order.
// - Dec 2 (the "Meet corantic" redesign, from the "Corantic redesign" canvas): the header is a row on the page with no
//   capsule, scrolling away with it; the footer is the screen's full width, near black over the mountains photograph,
//   at every size (so a phone fetches the photograph too); the home page's photograph is its hero's, so it has no
//   backdrop: on a computer its islands float on a light grey (dark: near black).
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, launch, readPng } = require('./helpers');

const PAGES = ['/', '/tools/', '/datasets/', '/waitlist/', '/privacy/', '/terms/'];
const OTHER = PAGES.filter(p => p !== '/');   // every page but the home page, whose picture is its hero's
const HOME = { light: 243, dark: 12 };     // the home page's own color on a computer, #f3f3f3 and #0c0c0c, a channel
const LEGAL = ['/privacy/', '/terms/'];
const COLUMN = 1184;   // what .ov-wrap leaves for the words and panels on a wide screen: 1280px less 48px each side
const ISLAND = 1280;   // an island at its widest (a reading page's: 880)
const PAGE = { light: 255, dark: 0 };     // the page's own color, a channel
const EDGE = { light: 228, dark: 38 };    // the page's rule (#e4e4e4, #262626): the capsule's outline; in dark, an island's

let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser.close(); await server.close(); });

// A page at a size, with what's in main hidden (or what `hide` names), so a screenshot shows only what's drawn behind
// it; its backdrop loaded before anything is measured
async function bare(path, width, scheme = 'light', height = 1000, hide = 'main *') {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(server.url + path);
  await page.addStyleTag({ content: `${hide} { visibility: hidden !important; }` });
  await loaded(page);
  return { page, close: () => ctx.close() };
}

// The margins' picture, if there is one: its address, once it has loaded and been drawn
async function loaded(page) {
  const url = await page.evaluate(async () => {
    const m = getComputedStyle(document.body, '::before').backgroundImage.match(/url\("?([^")]*)"?\)/);
    if (!m) return null;
    const img = new Image();
    img.src = m[1];
    await img.decode();
    return m[1];
  });
  await page.waitForTimeout(150);
  return url;
}

// A band of the screen: { x, y, width, height } -> its pixels
async function band(page, clip) {
  return readPng(await page.screenshot({ clip }));
}

// How far any pixel in columns x0 to x1 (both in) is from a color (a channel), at most
function farthest(shot, x0, x1, from, y0 = 0, y1 = shot.height - 1) {
  let most = 0;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      for (const v of shot.rgb(x, y)) most = Math.max(most, Math.abs(v - from));
    }
  }
  return most;
}

// How many different grey levels (a channel) columns x0 to x1 hold: a photograph has many, a flat color one
function levels(shot, x0, x1) {
  const seen = new Set();
  for (let y = 0; y < shot.height; y++) for (let x = x0; x <= x1; x++) seen.add(shot.rgb(x, y)[1]);
  return seen.size;
}

// The mean of a channel over columns x0 to x1
function mean(shot, x0, x1) {
  let sum = 0, n = 0;
  for (let y = 0; y < shot.height; y++) for (let x = x0; x <= x1; x++) { sum += shot.rgb(x, y)[1]; n++; }
  return sum / n;
}

// The share of pixels in column x that are a color (a channel, to within 2)
function share(shot, x, color) {
  let n = 0;
  for (let y = 0; y < shot.height; y++) if (shot.rgb(x, y).every(v => Math.abs(v - color) <= 2)) n++;
  return n / shot.height;
}

test('on a computer the backdrop photograph is the whole page’s background, from edge to edge, on every page but the home page', async () => {
  for (const width of [1024, 1600]) {
    const q = Math.round(width / 4);
    for (const scheme of ['light', 'dark']) {
      for (const path of OTHER) {
        const { page, close } = await bare(path, width, scheme, 1000, 'body > *');
        const shot = await band(page, { x: 0, y: 120, width, height: 360 });
        const at = `${path} at ${width}px (${scheme})`;
        for (const [x0, x1] of [[0, q - 1], [q, 3 * q - 1], [3 * q, width - 1]]) {
          assert.ok(share(shot, x0 + 30, PAGE[scheme]) < 0.05, `${at}: the picture, not the page, at x ${x0 + 30}`);
          assert.ok(levels(shot, x0, x1) > 12, `${at}: a photograph's tones at x ${x0} to ${x1} (${levels(shot, x0, x1)})`);
        }
        await close();
      }
    }
  }
});

test('on a computer the home page has no backdrop: its own grey (dark: near black), the photograph only in its hero', async () => {
  for (const width of [1024, 1600]) {
    for (const scheme of ['light', 'dark']) {
      const { page, close } = await bare('/', width, scheme, 1000, 'body > *');
      const at = `/ at ${width}px (${scheme})`;
      assert.equal(await page.evaluate(() => getComputedStyle(document.body, '::before').content), 'none', `${at}: no backdrop`);
      const shot = await band(page, { x: 0, y: 120, width, height: 360 });
      assert.equal(farthest(shot, 0, width - 1, HOME[scheme]), 0, `${at}: the page's own color`);
      await close();
    }
  }
});

// An island on the screen: main's n-th child
async function island(page, n = 0) {
  return page.evaluate((n) => {
    const r = document.querySelector('main').children[n].getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  }, n);
}

test('on a computer the words sit on islands: the page’s color, rounded, the picture beside and between them', async () => {
  const width = 1600, r = 32;   // (an island's corners at this width)
  for (const scheme of ['light', 'dark']) {
    const color = [PAGE[scheme], PAGE[scheme], PAGE[scheme]].join();
    for (const [path, wide] of [['/', ISLAND], ['/tools/', ISLAND], ['/datasets/', ISLAND], ['/privacy/', 880]]) {
      const home = path === '/';   // (the home page's first island is its second section, after the hero)
      const { page, close } = await bare(path, width, scheme, 1000, 'main > * *');
      if (home) await page.evaluate(() => scrollTo(0, document.querySelector('#specs').offsetTop - 100));
      const isle = await island(page, home ? 1 : 0);
      const at = `${path} (${scheme})`;
      assert.ok(Math.abs(isle.w - wide) < 1 && Math.abs(isle.x - (width - wide) / 2) < 1, `${at}: ${wide}px wide, in the middle (${isle.x}, ${isle.w})`);
      const left = Math.round(isle.x), right = Math.round(isle.x + isle.w) - 1;
      const shot = await band(page, { x: 0, y: Math.round(isle.y) + r, width, height: 200 });
      assert.equal(farthest(shot, left, right, PAGE[scheme]), 0, `${at}: the island is the page's color`);
      if (home) {
        assert.equal(farthest(shot, 0, left - 40, HOME[scheme]), 0, `${at}: the page's grey beside it`);
      } else {
        assert.ok(share(shot, 30, PAGE[scheme]) < 0.05 && share(shot, width - 31, PAGE[scheme]) < 0.05, `${at}: the picture beside it`);
        assert.ok(levels(shot, 0, left - 10) > 12, `${at}: a photograph's tones there`);
      }
      if (scheme === 'dark') assert.equal(share(shot, left - 1, EDGE.dark), 1, `${at}: its outline, the page's rule`);
      // its corners rounded: the picture at the very corner, the island a radius in
      const corner = await band(page, { x: left, y: Math.round(isle.y), width: r, height: r });
      assert.notEqual(corner.rgb(1, 1).join(), color, `${at}: a rounded corner`);
      assert.equal(corner.rgb(r - 1, r - 1).join(), color, `${at}: the island inside it`);
      if (home) {   // the grey between the first island and the next (scrolled to the middle of the screen)
        await page.evaluate((y) => scrollBy(0, y), Math.round(isle.y + isle.h) - 500);
        await page.waitForTimeout(100);
        const first = await island(page, 1), next = await island(page, 2);
        const top = Math.round(first.y + first.h) + 2, gap = Math.round(next.y) - 2 - top;
        assert.ok(gap >= 20, `${at}: a gap between them (${gap}px)`);
        const between = await band(page, { x: 0, y: top, width, height: gap });
        // (in light, the islands' shadow falls on it)
        assert.ok(farthest(between, 0, width - 1, HOME[scheme]) <= (scheme === 'light' ? 60 : 0), `${at}: the page's grey between two islands`);
        assert.ok(share(between, width / 2, PAGE[scheme]) < 0.05, `${at}: not an island's color`);
      }
      await close();
    }
  }
});

test('in dark the backdrop is dimmed: under half as bright as in light', async () => {
  const width = 1600, margin = (width - COLUMN) / 2;
  const bright = {};
  for (const scheme of ['light', 'dark']) {
    const { page, close } = await bare('/tools/', width, scheme);
    bright[scheme] = mean(await band(page, { x: 0, y: 120, width: margin - 60, height: 360 }), 0, margin - 61);
    await close();
  }
  assert.ok(bright.dark < bright.light * 0.5, `dark ${bright.dark.toFixed(0)}, light ${bright.light.toFixed(0)}`);
});

// Ryan, Nov 17: "just ditch the ocean stuff and go for the mountain background only". Since Nov 14 the backdrop was
// one of seven photographs per visit (the mountains, the ocean or one of five skies); now it's the mountains, always.
test('the backdrop is the mountains, on every page and every visit, the only picture fetched', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' });
  for (let visit = 0; visit < 2; visit++) {   // (a new tab is a new visit)
    const page = await ctx.newPage();
    const fetched = [];
    page.on('request', (r) => { if (r.url().includes('/img/backdrops/')) fetched.push(new URL(r.url()).pathname); });
    for (const path of PAGES) {
      await page.goto(server.url + path);
      const shown = await page.evaluate((home) => getComputedStyle(home ? document.querySelector('.hm-photo') : document.body,
        home ? null : '::before').backgroundImage, path === '/');
      assert.ok(shown.endsWith('/img/backdrops/mountains.webp")'), `${path}: ${shown}`);
      assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-backdrop')), false, `${path}: nothing picked`);
    }
    assert.deepEqual([...new Set(fetched)], ['/img/backdrops/mountains.webp'], `visit ${visit}: only the mountains fetched`);
    await page.close();
  }
  // a 2560 x 1440 photograph, asked for by the head on a computer, before the styles do (the home page's at every size:
  // it's the hero's)
  const page = await ctx.newPage();
  for (const [path, media] of [['/tools/', '(min-width: 1024px)'], ['/', null]]) {
    await page.goto(server.url + path);
    const preload = page.locator('link[rel="preload"][as="image"]');
    assert.equal(await preload.getAttribute('href'), '/img/backdrops/mountains.webp', path);
    assert.equal(await preload.getAttribute('media'), media, path);
  }
  const size = await page.evaluate(async () => {
    const img = new Image(); img.src = '/img/backdrops/mountains.webp'; await img.decode(); return [img.naturalWidth, img.naturalHeight];
  });
  assert.deepEqual(size, [2560, 1440]);
  await ctx.close();
});

test('a phone or a tablet (under 1024px) gets no backdrop and no islands; it fetches the photograph for the footer (and the home page’s hero), nothing else', async () => {
  for (const [width, height] of [[390, 844], [768, 1024], [1000, 800]]) {
    for (const path of PAGES) {
      const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      const fetched = [];
      page.on('request', (r) => { if (r.url().includes('/img/backdrops/')) fetched.push(new URL(r.url()).pathname); });
      await page.goto(server.url + path);
      await page.addStyleTag({ content: 'main * { visibility: hidden !important; }' });
      await page.waitForTimeout(150);
      if (path !== '/') {   // (the home page's hero is the photograph: hm-hero, in home.test.js)
        const shot = await band(page, { x: 0, y: 120, width, height: 360 });
        assert.equal(farthest(shot, 0, width - 1, PAGE.light), 0, `${path} at ${width}px`);
      }
      assert.equal(await page.evaluate(() => getComputedStyle(document.body, '::before').content), 'none', `${path} at ${width}px: no backdrop`);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(150);
      assert.deepEqual([...new Set(fetched)], ['/img/backdrops/mountains.webp'], `${path} at ${width}px: only the mountains`);
      const corners = await page.evaluate(() => [...document.querySelector('main').children, document.querySelector('.ov-foot')]
        .map(e => getComputedStyle(e).borderTopLeftRadius));
      assert.ok(corners.every(c => c === '0px'), `${path} at ${width}px: no islands (${corners})`);
      await ctx.close();
    }
  }
});

// Ryan, 22:29 (the header's white over both margins circled): "can you also remove these two sides". Nov 16, on a
// computer: no strip at all, the header floats on the picture. Dec 2 (the "Meet corantic" redesign): no capsule either,
// just the row, on the picture; it scrolls away with the page. The footer is the screen's full width, near black over
// the mountains photograph.
test('on a computer the header sits on the picture, no strip and no capsule; the footer is the screen’s full width, near black over the photograph', async () => {
  const width = 1600;
  for (const scheme of ['light', 'dark']) {
    const { page, close } = await bare('/tools/', width, scheme);
    const header = await page.locator('header.ov-top').boundingBox();
    const shot = await band(page, { x: 0, y: 0, width, height: Math.round(header.y + header.height) });
    const at = `${scheme}`;
    for (const x of [30, 600, 1000, width - 31]) {
      assert.ok(share(shot, x, PAGE[scheme]) < 0.05, `${at}: the picture behind the header, at x ${x}`);
    }
    assert.ok(levels(shot, 0, width - 1) > 8, `${at}: a photograph's tones there (${levels(shot, 0, width - 1)})`);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(100);
    const foot = await page.locator('.ov-foot').boundingBox();
    assert.ok(foot.x === 0 && foot.width === width, `${at}: the footer is the screen's full width (${foot.x}, ${foot.width})`);
    assert.match(await page.locator('.ov-foot').evaluate(f => getComputedStyle(f).backgroundImage),
      /^linear-gradient\(.*\), url\("?[^)]*\/img\/backdrops\/mountains\.webp"?\)$/, `${at}: near black over the mountains`);
    const row = await page.locator('.ov-foot-bottom').boundingBox();
    const dark = await band(page, { x: 0, y: Math.round(row.y + row.height) + 6, width, height: 16 });
    assert.ok(mean(dark, 0, width - 1) < 40, `${at}: near black under its last row (${mean(dark, 0, width - 1)})`);
    assert.ok(levels(dark, 0, width - 1) > 4, `${at}: the photograph through it`);
    await close();
  }
});

// Ryan, Nov 14 (dark, the page pulled down past its top, the picture showing above the sheet): "elongate the strip so
// like when i scroll up theres still the black part"; that sheet ran a screen's height above the page. Nov 16, on a
// computer, the picture is the background of it all: pulled down past its top the page shows more picture, with no
// strip to run out. (Pulled here by moving the page's own boxes down, as the browser's bounce does; the picture is
// fixed and stays. bounce.test.js pulls with Chromium's own bounce, phones and tablets too.)
test('on a computer, pulled down past its top, the page shows the picture above it, all the way across', async () => {
  for (const width of [1600, 1024]) {
    for (const scheme of ['light', 'dark']) {
      const { page, close } = await bare('/tools/', width, scheme);
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.ov-top'), '::before').content), 'none',
        `${width} ${scheme}: no strip above the header`);
      await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'SCRIPT') el.style.translate = '0 150px'; });
      await page.waitForTimeout(100);
      const shot = await band(page, { x: 0, y: 0, width, height: 140 });
      for (const x of [30, Math.round(width / 2), width - 31]) {
        assert.ok(share(shot, x, PAGE[scheme]) < 0.05, `${width} ${scheme}: the picture above the page at x ${x}`);
      }
      assert.ok(levels(shot, 0, width - 1) > 12, `${width} ${scheme}: a photograph's tones`);
      await close();
    }
  }
});

// Ryan, Nov 15: "The bottom is kina cooked too bro fix that gap too". Pulled up past its end, the page showed the
// picture under the dark footer (or, where there's no picture, the page's own color: white in light). The footer's
// color runs a screen's height on below the page now, as ink that doesn't scroll (a shadow), so a pull past the end
// shows more footer and the page still ends where the footer does: on a phone and a tablet since Nov 15, and on a
// computer too since Dec 2, when the footer became the screen's full width at the page's end. (Pulled as above,
// deeper than a bounce goes.)
test('pulled up past its end: more footer, not the page color, at every size', async () => {
  const FOOT = 10;   // the footer's color under it, #0a0a0a
  for (const path of ['/', '/tools/']) {
    for (const [width, height] of [[1600, 1000], [1280, 900], [1024, 768], [768, 1024], [390, 844]]) {
      for (const scheme of ['light', 'dark']) {
        const { page, close } = await bare(path, width, scheme, height);
        const end = await page.evaluate(() => {
          scrollTo(0, document.documentElement.scrollHeight);
          const root = document.documentElement, foot = document.querySelector('.ov-foot');
          return { foot: foot.getBoundingClientRect().bottom, after: parseFloat(getComputedStyle(foot).marginBottom),
            sideways: root.scrollWidth - root.clientWidth };
        });
        const at = `${path} ${width} ${scheme}`;
        assert.ok(Math.abs(end.foot - height) < 1, `${at}: the page ends at the footer (${end.foot})`);
        assert.equal(end.after, 0, `${at}: nothing below the footer`);
        assert.equal(end.sideways, 0, `${at}: and doesn't scroll sideways`);
        await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'SCRIPT') el.style.translate = '0 -150px'; });
        await page.waitForTimeout(100);
        const shot = await band(page, { x: 0, y: height - 140, width, height: 140 });
        for (const x of [2, 30, Math.round(width / 2), width - 31, width - 3]) {
          assert.equal(share(shot, x, FOOT), 1, `${at}: footer below the page at x ${x}`);
        }
        await close();
      }
    }
  }
});

test('the picture stays still while the page scrolls: only the column moves', async () => {
  const width = 1600, margin = (width - COLUMN) / 2;
  const { page, close } = await bare('/tools/', width);
  const clip = { x: 0, y: 120, width: margin - 60, height: 300 };
  const before = await band(page, clip);
  await page.evaluate(() => scrollTo(0, 310));
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => scrollY), 310, 'the page scrolled');
  const after = await band(page, clip);
  let moved = 0;
  for (let y = 0; y < before.height; y++) {
    for (let x = 0; x < before.width; x++) if (before.rgb(x, y).join() !== after.rgb(x, y).join()) moved++;
  }
  assert.equal(moved, 0, 'the margin looks the same after scrolling 310px');
  await close();
});

// pixels in columns x0 to x1 (both in) far from a color: a wire's, not the canvas's, its dots' or the sheet's edge
function wire(shot, x0, x1, from) {
  let n = 0;
  for (let y = 0; y < shot.height; y++) {
    for (let x = x0; x <= x1; x++) if (shot.rgb(x, y).some(v => Math.abs(v - from) > 100)) n++;
  }
  return n;
}

// A node's wires: in from the left edge x0 to ports left of box, out of one right of it to the right edge x1, nothing
// between (box: the node's words, hidden), and nothing past the edges
function wired(shot, box, x0, x1, from, at, top = null) {
  const left = Math.floor(box.x) - 9, right = Math.ceil(box.x + box.width) + 8;
  assert.ok(wire(shot, x0, left, from) > 0, `${at}: wires on the left`);
  assert.ok(wire(shot, right, x1, from) > 0, `${at}: wires on the right`);
  assert.ok(wire(shot, x0, x0 + 2, from) > 0, `${at}: in from the left edge (${x0})`);
  assert.ok(wire(shot, x1 - 2, x1, from) > 0, `${at}: out to the right edge (${x1})`);
  const rows = top === null ? [0, shot.height - 1]   // (top: the band's y on the page; the title's own rows, then)
    : [Math.max(0, Math.floor(box.y - top)), Math.min(shot.height - 1, Math.ceil(box.y + box.height - top))];
  assert.equal(farthest(shot, left + 9, right - 8, from, ...rows), 0, `${at}: nothing over the words`);
  if (x0 > 2) assert.equal(wire(shot, 0, x0 - 3, from) + wire(shot, x1 + 3, shot.width - 1, from), 0, `${at}: nothing past the edges`);
}

test('the Privacy Policy and the Terms: wires run in to the title and out, never over the words; on a computer from its island’s left edge to its right edge', async () => {
  for (const path of LEGAL) {
    for (const scheme of ['light', 'dark']) {
      for (const width of [1600, 1180]) {
        const ctx = await browser.newContext({ viewport: { width, height: 1000 }, colorScheme: scheme, reducedMotion: 'reduce' });
        const page = await ctx.newPage();
        await page.goto(server.url + path);
        await page.addStyleTag({ content: '.lg-title h1, .lg-main section { visibility: hidden !important; } body::before { background: none !important; }' });
        const title = await page.locator('.lg-title').boundingBox();
        const isle = await page.locator('main > .lg-wrap').boundingBox();
        const middle = Math.round(title.y + title.height / 2);
        const shot = await band(page, { x: 0, y: middle - 80, width, height: 160 });
        wired(shot, title, Math.round(isle.x), Math.round(isle.x + isle.width) - 1, PAGE[scheme], `${path} at ${width}px (${scheme})`, middle - 80);
        await ctx.close();
      }
    }
  }
});

// The footer (Dec 2, the "Meet corantic" redesign; it was a pipeline of nodes and wires from Nov 15): the logo and the
// tagline, then Product, Legal and Contact, each a heading and its links; QOL suggestions in a row under a rule
// (qol.test.js has its form); then the copyright and the Appearance setting.
test('the footer: the logo and the tagline, Product, Legal and Contact beside them, QOL suggestions under a rule, then the copyright and Appearance', async () => {
  for (const path of PAGES) {
    for (const width of [1600, 1100, 900]) {
      const ctx = await browser.newContext({ viewport: { width, height: 1000 } });
      const page = await ctx.newPage();
      await page.goto(server.url + path);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      const at = `${path} at ${width}px`;
      const f = await page.evaluate(() => {
        const box = (e) => e.getBoundingClientRect().toJSON();
        return {
          brand: box(document.querySelector('.ov-foot-brand')), tagline: document.querySelector('.ov-foot-tagline').textContent.trim(),
          cols: [...document.querySelectorAll('.ov-foot-col')].map((c) => ({ ...box(c), head: c.querySelector('.ov-foot-head').textContent.trim(),
            links: [...c.querySelectorAll('a')].map(a => a.textContent.trim()) })),
          qol: box(document.querySelector('.ov-qol')), rule: getComputedStyle(document.querySelector('.ov-qol')).borderTopWidth,
          bottom: box(document.querySelector('.ov-foot-bottom')), wrap: box(document.querySelector('.ov-foot > .ov-wrap')),
          pad: parseFloat(getComputedStyle(document.querySelector('.ov-foot > .ov-wrap')).paddingRight),
        };
      });
      assert.equal(f.tagline, 'A post-training platform for non-machine learning specialists.', at);
      assert.deepEqual(f.cols.map(c => [c.head, c.links]), [['Product', ['Tools', 'Datasets', 'Start training', 'Blog']],
        ['Legal', ['Privacy Policy', 'Terms of Service']], ['Contact', ['Email the founders']]], at);
      for (let i = 1; i < 3; i++) assert.ok(f.cols[i].left >= f.cols[i - 1].right + 30 && Math.abs(f.cols[i].top - f.cols[0].top) < 1, `${at}: ${f.cols[i].head} beside ${f.cols[i - 1].head}`);
      // the links beside the logo where there's room for both (as in the design), under it where there isn't
      if (width >= 1100) assert.ok(f.cols[0].left >= f.brand.right && Math.abs(f.cols[0].top - f.brand.top) < 1, `${at}: the links right of the logo`);
      else assert.ok(f.cols[0].top >= f.brand.bottom, `${at}: the links under the logo`);
      assert.ok(f.cols[2].right <= f.wrap.right - f.pad + 0.5, `${at}: Contact inside the page's right margin`);
      assert.ok(f.qol.top > Math.max(...f.cols.map(c => c.bottom)) && f.rule === '1px', `${at}: QOL suggestions under a rule`);
      assert.ok(f.bottom.top > f.qol.bottom, `${at}: then the copyright and Appearance`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `${at}: sideways`);
      await ctx.close();
    }
  }
});

test('the footer’s links are named for screen readers, and the page you are on says so', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const page = await ctx.newPage();
  await page.goto(server.url + '/terms/');
  const foot = page.locator('footer');
  assert.deepEqual(await foot.getByRole('navigation').evaluateAll(ns => ns.map(n => n.getAttribute('aria-label'))), ['Product', 'Legal']);
  assert.equal(await foot.getByRole('link', { name: 'Terms of Service' }).getAttribute('aria-current'), 'page');
  assert.equal(await foot.getByRole('link', { name: 'Privacy Policy' }).getAttribute('aria-current'), null);
  assert.equal(await foot.locator('.ov-logo svg').getAttribute('aria-hidden'), 'true', 'the mark is drawn, not read');
  await ctx.close();
});

test('on a phone the footer’s parts stack, its links wrap into rows, and nothing scrolls sideways', async () => {
  for (const width of [320, 390, 768]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(server.url + '/');
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const at = `${width}px`;
    const [brand, links, qol, bottom] = await page.evaluate(() => ['.ov-foot-brand', '.ov-foot-links', '.ov-qol', '.ov-foot-bottom']
      .map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
    assert.ok(links.top >= brand.bottom && qol.top >= links.bottom && bottom.top >= qol.bottom, `${at}: one under another`);
    for (const b of [brand, links, qol, bottom]) assert.ok(b.left >= 0 && b.right <= width, `${at}: inside the screen`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `${at}: sideways`);
    await ctx.close();
  }
});

test('no title wires where there is no room (under 1100px), none on the other pages; nothing scrolls sideways', async () => {
  // (the drawing itself: the box the wires meet is a line, 0px tall)
  const shown = async (page, sel) => page.locator(sel).first().isVisible();
  for (const width of [390, 1024, 1100, 1280, 1600, 2560]) {
    for (const path of [...PAGES, '/blog/']) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(server.url + path);
      const at = `${path} at ${width}px`;
      if (LEGAL.includes(path)) assert.equal(await shown(page, '.lg-title .ov-wires-in'), width >= 1100, `${at}: the title's`);
      else assert.equal(await page.locator('main .ov-wires').count(), 0, `${at}: no title wires`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `${at}: sideways`);
      await ctx.close();
    }
  }
});
