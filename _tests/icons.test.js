// Ryan, Oct 14, 2026: "change the website name into heura studios with an S and add the logo to the thing where you
// see the link". A browser tab, a bookmark and a search result show the site's icon; a shared link's preview shows
// the site's name and a picture. All of them are the Corantic logo and name. The logo since Dec 2, 2026: Shear (the
// logo kit, _tools/brand/: streamlines parted round two cores), black and white only; the icons are the kit's, drawn
// by _tools/brand/make-icons.py, the same as the docs'. favicon.svg is the bare four-line cut (white in dark mode); the
// other icons are the mark in white on a black tile, so they show on light and dark tab bars alike. (The link-preview
// card, og-image.png, still has the mark before it.)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startServer, launch, ROOT } = require('./helpers');

const PAGES = ['/', '/tools/', '/datasets/', '/waitlist/', '/privacy/', '/terms/'];
const CARD = 'https://corantic.com/og-image.png';

function pngSize(file) {
  const b = fs.readFileSync(path.join(ROOT, file));
  assert.equal(b.toString('latin1', 1, 4), 'PNG', `${file} is a PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser.close(); await server.close(); });

test('every page links the same icons: the ICO, the SVG, two PNGs and the Apple touch icon', async () => {
  for (const p of PAGES) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(server.url + p);
    const icons = await page.locator('link[rel="icon"]').evaluateAll(
      els => els.map(e => [e.getAttribute('href'), e.getAttribute('type'), e.getAttribute('sizes')]));
    assert.deepEqual(icons, [
      ['/favicon.ico', null, '48x48'],
      ['/favicon.svg', 'image/svg+xml', null],
      ['/favicon-32.png', 'image/png', '32x32'],
      ['/icon-512.png', 'image/png', '512x512'],
    ], p);
    assert.equal(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'), '/apple-touch-icon.png', p);
    await ctx.close();
  }
});

test('the icon files have the sizes their links promise, and the card is 1200 x 630', () => {
  const ico = fs.readFileSync(path.join(ROOT, 'favicon.ico'));
  assert.equal(ico.readUInt16LE(2), 1, 'an icon file');
  const sizes = [];
  for (let i = 0; i < ico.readUInt16LE(4); i++) sizes.push(ico[6 + 16 * i] || 256);
  assert.deepEqual(sizes.sort((a, b) => a - b), [16, 32, 48]);
  assert.deepEqual(pngSize('favicon-32.png'), [32, 32]);
  assert.deepEqual(pngSize('icon-512.png'), [512, 512]);
  assert.deepEqual(pngSize('apple-touch-icon.png'), [180, 180]);
  assert.deepEqual(pngSize('og-image.png'), [1200, 630]);
  assert.match(fs.readFileSync(path.join(ROOT, 'favicon.svg'), 'utf8'), /^<svg [^>]*viewBox="15\.8 15\.8 88\.4 88\.4"/);
});

// Each icon drawn at 96 x 96: how much of it is white, black and see-through, and its top edge's middle
async function draw(page, src) {
  return page.evaluate(async src => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, 96, 96);
    const d = g.getImageData(0, 0, 96, 96).data;
    let white = 0, black = 0, clear = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 30) clear++;
      else if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) white++;
      else if (d[i] < 40 && d[i + 1] < 40 && d[i + 2] < 40) black++;
    }
    const n = 96 * 96, at = (x, y) => Array.from(g.getImageData(x, y, 1, 1).data);
    return { white: white / n, black: black / n, clear: clear / n, edge: at(48, 2) };
  }, src);
}
const black = ([r, g, b, a]) => r < 40 && g < 40 && b < 40 && a > 200;

test('each icon is the logo: its lines in white on a black tile, and favicon.svg the bare mark', async () => {
  const ctx = await browser.newContext({ colorScheme: 'light' });
  const page = await ctx.newPage();
  await page.goto(server.url + '/');
  for (const file of ['favicon.ico', 'favicon-32.png', 'icon-512.png', 'apple-touch-icon.png']) {
    const px = await draw(page, `${server.url}/${file}`);
    assert.ok(px.white > 0.015 && px.white < 0.45, `${file}: white lines, ${(px.white * 100).toFixed(1)}% of it`);
    assert.ok(px.black > 0.4, `${file}: on a black tile, ${(px.black * 100).toFixed(1)}%`);
    assert.ok(black(px.edge), `${file}: the tile is black at its edge, got ${px.edge}`);
  }
  const svg = await draw(page, `${server.url}/favicon.svg`);
  assert.ok(svg.black > 0.06 && svg.white === 0, `favicon.svg: black lines (${svg.black}), nothing white`);
  assert.ok(svg.clear > 0.4, `favicon.svg: nothing between the lines (${svg.clear})`);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'favicon.svg'), 'utf8'), /<circle/, 'favicon.svg: lines only');
  await ctx.close();
  const dark = await browser.newContext({ colorScheme: 'dark' });
  const dpage = await dark.newPage();
  await dpage.goto(server.url + '/');
  const d = await draw(dpage, `${server.url}/favicon.svg`);
  assert.ok(d.white > 0.06 && d.black === 0, `favicon.svg in dark mode: white lines, got ${JSON.stringify(d)}`);
  await dark.close();
});

test('every page shares as Corantic: the site name, the card with its size and words, a large card on X', async () => {
  // (the home page has its own card since Dec 13, 2026: img/landing/og.jpg, in home.test.js)
  for (const p of PAGES.filter(p => p !== '/')) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(server.url + p);
    const tags = await page.evaluate(() => Object.fromEntries(
      [...document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"]')]
        .map(m => [m.getAttribute('property') || m.getAttribute('name'), m.getAttribute('content')])));
    assert.equal(tags['og:site_name'], 'Corantic', p);
    assert.equal(tags['og:image'], CARD, p);
    assert.equal(tags['og:image:width'], '1200', p);
    assert.equal(tags['og:image:height'], '630', p);
    assert.match(tags['og:image:alt'] || '', /^Corantic/, p);
    assert.equal(tags['twitter:card'], 'summary_large_image', p);
    assert.equal(tags['twitter:title'], tags['og:title'], p);
    assert.equal(tags['twitter:description'], tags['og:description'], p);
    assert.equal(tags['twitter:image'], CARD, p);
    await ctx.close();
  }
});

test('the home page names the site for search results: WebSite data called Corantic', async () => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(server.url + '/');
  const data = await page.locator('script[type="application/ld+json"]').evaluateAll(
    els => els.map(e => JSON.parse(e.textContent)));
  const site = data.find(d => d['@type'] === 'WebSite');
  assert.ok(site, 'a WebSite entry');
  assert.equal(site['@context'], 'https://schema.org');
  assert.equal(site.name, 'Corantic');
  assert.equal(site.url, 'https://corantic.com/');
  await ctx.close();
});
