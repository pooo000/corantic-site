// corantic.com: the Privacy Policy (/privacy/) and the Terms of Service (/terms/), linked from every page's footer and
// from the waitlist form's fine print. Since Dec 14, 2026 they are Corantic's own (Ryan: "change the privacy policy and
// terms ... like now its the heurastudios one just redo it"): for the simulated lab at app.corantic.com and the three
// websites, naming Corantic, Vancouver BC, with ryan@corantic.com to write to. The Heura Studios versions, dated
// pages until then, were deleted (Ryan: "Delete them").
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, launch } = require('./helpers');

let server, browser;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser.close(); await server.close(); });

async function open(path, options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, ...options });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const res = await page.goto(server.url + path);
  return { page, errors, status: res.status(), close: () => ctx.close() };
}

const PAGES = [['/privacy/', 'Corantic Privacy Policy', 'Privacy Policy – Corantic'],
  ['/terms/', 'Corantic Terms of Service', 'Terms of Service – Corantic']];

test('the Privacy Policy and the Terms of Service are pages of their own', async () => {
  for (const [path, heading, title] of PAGES) {
    const { page, errors, status, close } = await open(path);
    assert.equal(status, 200, path);
    assert.equal(await page.getByRole('heading', { level: 1 }).textContent(), heading);
    assert.equal(await page.title(), title);
    assert.deepEqual(errors, [], path);
    await close();
  }
});

test('every page links to both from its footer, and each says which one you are on', async () => {
  for (const path of ['/', '/waitlist/', '/privacy/', '/terms/']) {
    const { page, close } = await open(path);
    const foot = page.locator('footer');
    assert.equal(await foot.getByRole('link', { name: 'Privacy Policy' }).getAttribute('href'), '/privacy/', path);
    assert.equal(await foot.getByRole('link', { name: 'Terms of Service' }).getAttribute('href'), '/terms/', path);
    await close();
  }
  const { page, close } = await open('/terms/');
  assert.equal(await page.locator('footer').getByRole('link', { name: 'Terms of Service' }).getAttribute('aria-current'), 'page');
  await close();
});

test('the two pages link to each other, and the waitlist form points at the Privacy Policy', async () => {
  let { page, close } = await open('/terms/');
  await page.locator('main').getByRole('link', { name: 'Privacy Policy' }).first().click();
  await page.waitForURL('**/privacy/');
  await close();
  ({ page, close } = await open('/waitlist/'));
  assert.equal(await page.locator('.wl-fine').getByRole('link', { name: 'Privacy Policy' }).getAttribute('href'), '/privacy/');
  await close();
});

test('the legal pages fit a phone, in light and dark', async () => {
  for (const [path] of PAGES) {
    for (const colorScheme of ['light', 'dark']) {
      const { page, close } = await open(path, { viewport: { width: 360, height: 740 }, colorScheme });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0, `${path} ${colorScheme}`);
      await close();
    }
  }
});

test('the Terms are Corantic’s, for a simulated lab in private beta, and say what a passing run does not mean', async () => {
  const { page, errors, close } = await open('/terms/');
  const all = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
  for (const said of [
    'These Terms are between you and Corantic (“we”, “us”), based in Vancouver, British Columbia, Canada.',
    'They cover our websites (corantic.com, docs.corantic.com and integrations.corantic.com), the hosted labs at app.corantic.com, and any Corantic software we give you',
    'These Terms take effect on December 16, 2026.',
    'A run that passes in Corantic does not mean a protocol, program or agent is safe, correct or ready for real equipment.',
    'The Services don’t connect to or control real instruments.',
    'Corantic is in private beta. You need an invite code from us',
    'Anyone who has a link can use what it allows, and you are responsible for what happens through your links.',
    'Labs are wiped whenever our server restarts',
    'We don’t sell Your Content or use it to train AI models.',
    'an agent that runs bad code against our simulated instruments isn’t breaking these Terms',
    'The private beta is free. If we start charging, we will tell you before anything costs money',
    'or for any harm to people, equipment, samples or property that comes from using real equipment',
    'the greater of the fees you paid us in the 12 months before the claim or CAD $100',
    'These Terms are governed by the laws of British Columbia',
    'Corantic, Vancouver, British Columbia, Canada. Email: ryan@corantic.com.']) {
    assert.ok(all.includes(said), said);
  }
  assert.equal(await page.locator('section[aria-labelledby="contact"] a').getAttribute('href'), 'mailto:ryan@corantic.com');
  assert.equal(await page.locator('meta[name="description"]').getAttribute('content'),
    'The terms between you and Corantic for corantic.com, its docs and the hosted labs at app.corantic.com.');
  assert.deepEqual(errors, []);
  await close();
});

test('the Privacy Policy says what Corantic collects, that labs don’t last, and who processes what', async () => {
  const { page, errors, close } = await open('/privacy/');
  const all = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
  const rows = await page.locator('.legal-table tbody tr td:first-child').allInnerTexts();
  assert.deepEqual(rows, ['Emails and access requests', 'Form submissions', 'Call bookings', 'Invite codes and lab links',
    'Lab content', 'Settings in your browser', 'Technical data']);
  for (const said of [
    'Corantic (“we”, “us”) is based in Vancouver, British Columbia, Canada.',
    'It takes effect on December 16, 2026.',
    'The Services have no accounts or passwords, and we don’t use analytics or advertising.',
    'we do not use your lab content to train AI models',
    'Labs are held in the server’s memory, not saved to disk. When the server restarts, every lab and everything in it is deleted for good',
    'We can open any lab from its invite code. We do so only to fix a problem, keep the Services secure, or when you ask us to.',
    'Console exports (the whole run, the agent’s calls, the report, the script or the lab’s state) are made in your browser',
    'Cloudflare, Inc. (United States) runs our domains’ DNS and carries all traffic to app.corantic.com.',
    'GitHub, Inc. (United States) hosts corantic.com, docs.corantic.com and integrations.corantic.com.',
    'Google LLC (United States) serves the fonts our websites use',
    'and runs our waitlist and suggestion forms (Google Sheets and Apps Script) and our email.',
    'Cal.com, Inc. (United States) runs our booking page.',
    'the labs run on hardware Corantic operates in Canada',
    'the Office of the Information and Privacy Commissioner for British Columbia',
    'Privacy officer: Ryan Tian, ryan@corantic.com.']) {
    assert.ok(all.includes(said), said);
  }
  assert.equal(await page.locator('meta[name="description"]').getAttribute('content'),
    'What personal information Corantic collects, how we use it, and the choices you have.');
  assert.deepEqual(errors, []);
  await close();
});

test('nothing from before is left: no Heura, Ostravanne, plans, credits or Stripe, and the dated versions are gone', async () => {
  for (const [path] of PAGES) {
    const source = await (await fetch(server.url + path)).text();
    const own = [...source.matchAll(/<meta [^>]*>/g)].map(m => m[0]).join('\n') + source.slice(source.indexOf('<main'), source.indexOf('</main>'));
    assert.doesNotMatch(own, /ostr[ae]vanne|ostervanne|\bheura\b|Heura Studios?/i, `${path}: the page's own words and meta tags (the shared header isn't the page's)`);
    const { page, close } = await open(path);
    const all = await page.locator('main').innerText();
    assert.doesNotMatch(all, /Stripe|\bcredits\b|Arche|Asteria|Aniketos|app\.heurastudios\.com|leo@/, path);
    await close();
  }
  for (const old of ['/terms/2026-10-15/', '/terms/2026-11-18/', '/privacy/2026-10-15/', '/privacy/2026-11-18/']) {
    assert.equal((await fetch(server.url + old)).status, 404, old);
  }
  const map = await (await fetch(server.url + '/sitemap.xml')).text();
  assert.match(map, /\/terms\/</);
  assert.match(map, /\/privacy\/</);
  assert.doesNotMatch(map, /\/(terms|privacy)\/20\d\d-/);
});

// Dec 18, 2026 (Ryan: "redo the privacy and policy and tos using your design skills and ship it. make it the same style
// as the normal landing page"): both pages wear the home page's look. The words are unchanged; they live in
// _tools/legal/terms.html and privacy.html, and _tools/legal/build.py puts them in the home page's styles, logo, nav and
// footer, with a contents list, a Terms / Privacy switch and the effective date taken from the text.
const HOME_NAV = [['How it works', '/#how'], ['Instruments', '/#instruments'], ['Results', '/#results'], ['Developers', '/#developers']];
const ACCESS = 'mailto:ryan@corantic.com?subject=Corantic%20access%20request';

test('they wear the home page’s look: its nav, the ocean behind the title, the effective date and its footer', async () => {
  for (const [path, heading] of PAGES) {
    for (const mode of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      if (mode === 'dark') await ctx.addInitScript(() => { try { localStorage.setItem('corantic-mode', 'dark'); } catch (e) { /* none */ } });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(server.url + path);
      const nav = page.locator('header.top-bar nav[aria-label="Main"]');
      assert.equal(await nav.locator('a.ov-logo').getAttribute('href'), '/', path);
      assert.deepEqual(await nav.locator('.nav-links a').evaluateAll(as => as.map(a => [a.textContent.trim(), a.getAttribute('href')])), HOME_NAV, path);
      assert.equal(await nav.getByRole('link', { name: 'Request access' }).getAttribute('href'), ACCESS, path);
      const bg = await page.locator('.lhero').evaluate(e => getComputedStyle(e).backgroundImage);
      assert.match(bg, new RegExp(`/img/home/ocean-cta-${mode}-d\\.webp`), `${path} ${mode}`);
      assert.equal((await page.locator('.lhero h1').textContent()), heading);
      assert.equal(await page.locator('.lhero-date').textContent(), 'Takes effect December 16, 2026.', path);
      assert.equal(await page.locator('.cx').getAttribute('data-mode'), mode, path);
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.cx')).backgroundColor), mode === 'dark' ? 'rgb(0, 0, 0)' : 'rgb(245, 247, 247)', path);
      assert.equal(await page.locator('footer.foot .foot-tag').textContent(), 'Fault testing for AI lab agents. Simulated instruments, real failures, the exact line.');
      const img = await page.evaluate(async u => (await fetch(u)).status, `/img/home/ocean-cta-${mode}-d.webp`);
      assert.equal(img, 200, path);
      assert.deepEqual(errors, [], `${path} ${mode}`);
      await ctx.close();
    }
  }
});

test('a switch at the top goes between the two, and says which one is showing', async () => {
  for (const [path] of PAGES) {
    const { page, close } = await open(path);
    const links = await page.locator('nav.lswitch a').evaluateAll(as => as.map(a => [a.textContent, a.getAttribute('href'), a.getAttribute('aria-current')]));
    assert.deepEqual(links, [['Terms of Service', '/terms/', path === '/terms/' ? 'page' : null], ['Privacy Policy', '/privacy/', path === '/privacy/' ? 'page' : null]]);
    await close();
  }
});

test('the contents list names every section in order, jumps to it, and marks the one being read', async () => {
  for (const [path] of PAGES) {
    const { page, close } = await open(path);
    const heads = await page.locator('.lart h2').evaluateAll(hs => hs.map(h => [h.id, h.textContent.replace(/\s+/g, ' ').trim()]));
    const toc = await page.locator('nav.ltoc a').evaluateAll(as => as.map(a => [a.getAttribute('href').slice(1), a.querySelector('.n').textContent + '. ' + a.textContent.slice(a.querySelector('.n').textContent.length)]));
    assert.deepEqual(toc, heads, path);
    assert.equal(await page.locator('nav.ltoc a[aria-current="true"]').getAttribute('href'), `#${heads[0][0]}`);
    const pick = heads[4][0];
    await page.locator(`nav.ltoc a[href="#${pick}"]`).click();
    await page.waitForFunction(id => document.querySelector(`nav.ltoc a[href="#${id}"]`).getAttribute('aria-current') === 'true', pick, { timeout: 5000 });
    const top = await page.locator(`#${pick}`).evaluate(h => h.getBoundingClientRect().top);
    assert.ok(top > 68 && top < 160, `${path}: #${pick} lands under the nav (${top})`);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForFunction(id => document.querySelector(`nav.ltoc a[href="#${id}"]`).getAttribute('aria-current') === 'true', heads[heads.length - 1][0], { timeout: 5000 });
    assert.equal(await page.locator('nav.ltoc a[aria-current="true"]').count(), 1, path);
    await close();
  }
});

test('light first; the moon button turns them black, and the choice is the same one the home page keeps', async () => {
  const { page, close } = await open('/privacy/');
  assert.equal(await page.locator('.cx').getAttribute('data-mode'), 'light');
  await page.locator('.theme-btn').click();
  assert.equal(await page.locator('.cx').getAttribute('data-mode'), 'dark');
  assert.equal(await page.locator('.theme-btn').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor), 'rgb(0, 0, 0)');
  await page.goto(server.url + '/');
  assert.equal(await page.locator('.cx').getAttribute('data-mode'), 'dark', 'the home page opens black too');
  await page.goto(server.url + '/terms/');
  assert.equal(await page.locator('.cx').getAttribute('data-mode'), 'dark');
  await page.locator('.theme-btn').click();
  assert.equal(await page.evaluate(() => localStorage.getItem('corantic-mode')), 'light');
  await close();
});

for (const [width, height] of [[360, 740], [390, 844], [768, 1024], [1280, 860], [1440, 900]]) {
  test(`at ${width}px nothing scrolls sideways and every button is at least 44px tall`, async () => {
    for (const [path] of PAGES) {
      const { page, close } = await open(path, { viewport: { width, height } });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `${path} at ${width}px`);
      const short = await page.locator('a.btn, button, nav.lswitch a').evaluateAll(els => els
        .filter(e => e.offsetParent !== null).map(e => [e.textContent.trim(), e.getBoundingClientRect().height]).filter(([, h]) => h < 43.5));
      assert.deepEqual(short, [], `${path} at ${width}px`);
      await close();
    }
  });
}

test('on a phone the contents fold away under the title, open on a tap and close once a section is picked', async () => {
  const { page, close } = await open('/privacy/', { viewport: { width: 390, height: 844 }, hasTouch: true });
  assert.ok(!(await page.locator('nav.ltoc').isVisible()), 'no side list');
  const fold = page.locator('details.ltoc-m');
  assert.ok(await fold.isVisible());
  assert.equal(await fold.evaluate(d => d.open), false);
  await fold.locator('summary').click();
  assert.equal(await fold.evaluate(d => d.open), true);
  await fold.locator('a[href="#retention"]').click();
  assert.equal(await fold.evaluate(d => d.open), false);
  await page.waitForFunction(() => Math.abs(document.querySelector('#retention').getBoundingClientRect().top) < 200, null, { timeout: 5000 });
  // the table's rows stack as cards, each value labelled
  const label = await page.locator('.legal-table tbody tr').first().locator('td').nth(1).evaluate(td => getComputedStyle(td, '::before').content);
  assert.equal(label, '"Examples"');
  await close();
});

test('printed, they are just the words: no nav, contents, switch or footer', async () => {
  const { page, close } = await open('/terms/');
  await page.emulateMedia({ media: 'print' });
  for (const sel of ['header.top-bar', 'nav.ltoc', 'nav.lswitch', 'footer.foot']) {
    assert.equal(await page.locator(sel).evaluate(e => getComputedStyle(e).display), 'none', sel);
  }
  assert.ok(await page.locator('.lart').isVisible());
  await close();
});

test('the pages are built from their sources: the same words, sections and date as _tools/legal/', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  for (const name of ['terms', 'privacy']) {
    const src = fs.readFileSync(path.join(__dirname, '..', '_tools', 'legal', `${name}.html`), 'utf8');
    const out = fs.readFileSync(path.join(__dirname, '..', name, 'index.html'), 'utf8');
    const words = s => s.replace(/<span class="n">(\d+)\.<\/span> /g, '$1. ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const srcText = words(src.slice(src.indexOf('-->') + 3));
    const outBody = out.slice(out.indexOf('</details>') + '</details>'.length, out.indexOf('</article>'));
    assert.equal(words(outBody), srcText, `${name}: run python3 _tools/legal/build.py after editing _tools/legal/${name}.html`);
  }
});
