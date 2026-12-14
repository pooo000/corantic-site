// corantic.com: the Privacy Policy (/privacy/) and the Terms of Service (/terms/), linked from every page's footer and
// from the waitlist form's fine print. Since Dec 14, 2026 they are Corantic's own (Ryan: "change the privacy policy and
// terms ... like now its the heurastudios one just redo it"): for the simulated lab at app.corantic.com and the three
// websites, naming Corantic, Vancouver BC, with ryan@heurastudios.com to write to. The Heura Studios versions, dated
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
    'These Terms take effect on December 14, 2026.',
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
    'Corantic, Vancouver, British Columbia, Canada. Email: ryan@heurastudios.com.']) {
    assert.ok(all.includes(said), said);
  }
  assert.equal(await page.locator('section[aria-labelledby="contact"] a').getAttribute('href'), 'mailto:ryan@heurastudios.com');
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
    'It takes effect on December 14, 2026.',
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
    'Privacy officer: Ryan Tian, ryan@heurastudios.com.']) {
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
