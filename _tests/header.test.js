// The header: Log in and Book a demo, at the right, that fit every width (Ryan, Nov 18, 2026: "remove the request access
// button and replace it with login and a sign up button at the top"; before, one button, Request access since Oct 24;
// Nov 26: "remove sign up and like have book a demo", the button now the demo booking page, sign-up the hero's Start
// training; Dec 2: the "Meet corantic" redesign's header, a row with no capsule).
// And no prices on the public pages (Ryan, Oct 19, 20:47: "remove the pricing thing on the main page, only have it on
// the actual product page after the login"): the plans are on the Plan page in Corantic.
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, launch } = require('./helpers');

let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser.close(); await server.close(); });

async function open(path, options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce', ...options });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(server.url + path);
  return { page, errors, close: () => ctx.close() };
}

test('no prices on the public pages: the plans are in Corantic, after logging in', async () => {
  for (const path of ['/', '/tools/', '/datasets/', '/privacy/', '/terms/', '/waitlist/']) {
    const { page, errors, close } = await open(path);
    assert.equal(await page.locator('#pricing, .ov-plans').count(), 0, path);
    assert.equal(await page.locator('a[href$="#pricing"]').count(), 0, path);
    assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /\$[\d,]+( a month|\/mo)|US\$|\bPro\b.*\bMax\b|\bStudio plan\b/, path);
    assert.deepEqual(errors, [], path);
    await close();
  }
});

// The header: the logo, the sections, then Log in (the app's) and Book a demo (the booking page, since Nov 26), at the
// right. Datasets since Nov 18 (Ryan: "have it as a seperate tab at the top"), between Tools and Blog; Asteria waitlist
// since Nov 24. Since Dec 2 (the "Meet corantic" redesign) the sections show from 861px, as in the design, and the
// logo, Log in and Book a demo share one row down to 320px.
const APP = 'https://app.heurastudios.com';
const DEMO = 'https://cal.com/ryan-tian-12q9bf/heura-studios-demo';
// (not '/': since Dec 13, 2026 the home page is a page of its own, without the site's header and footer; home.test.js)
// (not the legal pages: since Dec 18, 2026 they wear the home page's look, with its nav and footer; legal.test.js)
for (const path of ['/tools/', '/datasets/', '/blog/', '/waitlist/']) {
  test(`${path}: the header fits from 320px to 1440px, on one row, Log in and then Book a demo at the right`, async () => {
    for (const width of [320, 359, 360, 375, 390, 414, 479, 480, 549, 550, 600, 760, 834, 860, 861, 880, 960, 1024, 1280, 1440]) {
      const { page, close } = await open(path, { viewport: { width, height: 700 } });
      const row = await page.evaluate(() => {
        const r = document.querySelector('.ov-top-row');
        const cs = getComputedStyle(r);
        const inner = [r.getBoundingClientRect().left + parseFloat(cs.paddingLeft), r.getBoundingClientRect().right - parseFloat(cs.paddingRight)];
        const shown = [...r.children].filter(e => getComputedStyle(e).display !== 'none').map(e => {
          const b = e.getBoundingClientRect();
          return { what: e.className, left: b.left, right: b.right, top: b.top, bottom: b.bottom };
        });
        return { inner, shown, height: r.getBoundingClientRect().height };
      });
      const where = `${path} at ${width}px`;
      for (const k of row.shown) assert.ok(k.left >= row.inner[0] - 0.5 && k.right <= row.inner[1] + 0.5, `${where}: ${k.what} spills out of the header`);
      for (let i = 1; i < row.shown.length; i++) assert.ok(row.shown[i].left >= row.shown[i - 1].right, `${where}: ${row.shown[i].what} overlaps ${row.shown[i - 1].what}`);
      assert.equal(row.height, 76, `${where}: one row, 76px tall`);
      const header = page.locator('header');
      const login = header.getByRole('link', { name: 'Log in', exact: true });
      const demo = header.getByRole('link', { name: 'Book a demo', exact: true });
      assert.equal(await login.count(), 1, where);
      assert.equal(await demo.count(), 1, where);
      assert.equal(await login.getAttribute('href'), `${APP}/login`, where);
      assert.equal(await demo.getAttribute('href'), DEMO, where);
      assert.equal(await header.getByText('Request access').count(), 0, `${where}: no Request access`);
      assert.equal(await header.getByText('Sign up').count(), 0, `${where}: no Sign up`);
      const last = row.shown[row.shown.length - 1];
      assert.ok(last.what.includes('ov-top-acts') && Math.abs(last.right - row.inner[1]) <= 1, `${where}: they sit at the right`);
      const [l, u] = [await login.boundingBox(), await demo.boundingBox()];
      assert.ok(l.x + l.width <= u.x + 0.5, `${where}: Log in comes before Book a demo`);
      assert.ok(Math.abs(u.x + u.width - row.inner[1]) <= 1, `${where}: Book a demo is the last thing in the header`);
      assert.ok(l.height >= 44 && (await demo.evaluate(a => a.className)).includes('ov-btn-primary'), `${where}: Log in is a tap target; Book a demo the button`);
      assert.ok(u.height >= 36, `${where}: Book a demo is ${u.height}px tall`);
      assert.ok(await demo.evaluate(a => a.scrollWidth <= a.clientWidth), `${where}: Book a demo's words fit in it`);
      for (const b of [l, u]) assert.ok(b.x >= row.inner[0] - 0.5 && b.x + b.width <= row.inner[1] + 0.5, `${where}: in the header`);
      const nav = await header.locator('nav a').evaluateAll(as => as.filter(a => a.getBoundingClientRect().width > 0).map(a => a.textContent.trim()));
      assert.deepEqual(nav, width >= 861 ? ['Tools', 'Datasets', 'Blog', 'Asteria waitlist'] : [], where);
      await close();
    }
  });
}

// Dec 2, 2026 (the "Meet corantic" redesign): no capsule any more. The header is a row on the page, with no outline, no
// fill and no shadow of its own, and it scrolls away with the page; its words are the ink, the section you're on
// underlined.
test('the header is a row on the page: no capsule, no fill of its own, scrolling away; the section you are on underlined', async () => {
  for (const [width, path] of [[390, '/waitlist/'], [1024, '/tools/'], [1280, '/datasets/'], [1600, '/blog/']]) {
    const { page, close } = await open(path, { viewport: { width, height: 800 } });
    const where = `${path} at ${width}px`;
    const look = await page.evaluate(() => {
      const top = document.querySelector('.ov-top'), row = document.querySelector('.ov-top-row');
      const ink = getComputedStyle(document.body).color;
      return {
        position: getComputedStyle(top).position,
        fills: [top, row].map(e => getComputedStyle(e).backgroundColor),
        borders: [top, row].map(e => getComputedStyle(e).borderTopWidth),
        shadows: [top, row].map(e => getComputedStyle(e).boxShadow),
        links: [...document.querySelectorAll('.ov-nav a, .ov-top-login')].filter(a => a.getBoundingClientRect().width > 0)
          .map(a => [a.textContent.trim(), a.getAttribute('aria-current'), getComputedStyle(a).color, getComputedStyle(a).textDecorationLine]), ink,
      };
    });
    assert.ok(['relative', 'absolute'].includes(look.position), `${where}: it scrolls with the page (${look.position})`);
    assert.deepEqual(look.fills, ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)'], `${where}: no fill`);
    assert.deepEqual(look.borders, ['0px', '0px'], `${where}: no outline`);
    assert.deepEqual(look.shadows, ['none', 'none'], `${where}: no shadow`);
    for (const [name, current, color, line] of look.links) {
      assert.equal(color, look.ink, `${where}: ${name} in the ink`);
      assert.equal(line, current === 'page' ? 'underline' : 'none', `${where}: ${name}`);
    }
    await page.evaluate(() => scrollTo(0, 600));
    await page.waitForTimeout(100);
    assert.ok((await page.locator('header').boundingBox()).y < -500, `${where}: scrolled away`);
    await close();
  }
});
