import { chromium } from 'playwright-core';
import fs from 'node:fs';
const base = 'http://localhost:4173';
const b = await chromium.launch({ channel: 'chrome' });
console.log('Chrome', b.version());
const phone = { viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' };
let bad = 0;
const say = (name, ok, extra = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'MISS'} ${name} ${extra}`); };
const shot = (p, n) => p.screenshot({ path: `shots/${n}.jpg`, type: 'jpeg', quality: 55 });
fs.mkdirSync('shots', { recursive: true });
async function open(which, opts = phone) {
  const c = await b.newContext(opts); const p = await c.newPage();
  p.on('pageerror', (e) => say('no page error', false, e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
  await p.goto(`${base}/lab/${which}`); await p.getByLabel('Take photo').waitFor(); return p;
}
const chooser = (p, act, ms = 1500) => Promise.all([p.waitForEvent('filechooser', { timeout: ms }).catch(() => null), act()]).then((r) => r[0]);
const tapAt = async (p, loc, fx = 0.5, fy = 0.5) => { const r = await loc.boundingBox(); await p.touchscreen.tap(r.x + r.width * fx, r.y + r.height * fy); };
const cap = async (f) => (await f.element().getAttribute('capture'));

{ const p = await open('before');
  const btn = p.getByLabel('Take photo');
  let opened = 0;
  for (const [x, y] of [[.5, .4], [.2, .4], [.8, .4], [.5, .95]]) if (await chooser(p, () => tapAt(p, btn, x, y), 800)) opened++;
  say('BEFORE: Take photo ignores taps (bug reproduced)', opened === 0, `opened ${opened} of 4`);
  console.log((await p.getByTestId('log').textContent()));
  const f = await chooser(p, () => tapAt(p, p.getByText('Choose from photos')));
  say('BEFORE: Choose from photos works', !!f); }

{ const p = await open('after');
  const btn = p.getByLabel('Take photo');
  await shot(p, 'after-360');
  let opened = 0;
  for (const [x, y] of [[.5, .4], [.2, .4], [.8, .4], [.5, .95]]) { const f = await chooser(p, () => tapAt(p, btn, x, y), 800); if (f && await cap(f) === 'environment') opened++; }
  say('AFTER: Take photo opens the camera input', opened === 4, `opened ${opened} of 4`);
  say('AFTER: no sideways overflow', await p.evaluate(() => document.documentElement.scrollWidth <= 360));
  const f = await chooser(p, () => tapAt(p, btn)); await f.setFiles('shots/after-360.jpg');
  await p.getByText('Retake').waitFor({ timeout: 3000 });
  say('AFTER: photo shows on the plate', await p.getByAltText('Your meal').isVisible());
  await shot(p, 'after-photo-360');
  const r = await chooser(p, () => tapAt(p, p.getByText('Retake')));
  say('AFTER: Retake opens the camera input', !!r && await cap(r) === 'environment');
  const l = await chooser(p, () => tapAt(p, p.getByText('Choose from photos')));
  say('AFTER: Choose from photos opens the library input', !!l && await cap(l) === null);
  await l.setFiles('shots/after-360.jpg');
  let sent; await p.route('**/api/analyze', (rt) => { sent = rt.request().postDataJSON(); return rt.fulfill({ json: { ok: true } }); });
  await p.getByLabel('Meal name').fill('Dal'); await p.getByText('Analyse meal').tap();
  await p.waitForFunction(() => document.querySelector('[data-testid=log]').textContent.includes('analysed'));
  say('AFTER: Analyse sends the photo', !!sent?.imageBase64 && sent.name === 'Dal');
  say('AFTER: no camera warning in the normal flow', await p.getByRole('alert').count() === 0); }

{ const p = await open('blocked');
  await tapAt(p, p.getByLabel('Take photo')); const a = p.getByRole('alert'); await a.waitFor({ timeout: 2000 });
  const r = await a.boundingBox(); await shot(p, 'blocked-360');
  say('BLOCKED: message shows on screen', r.y + r.height < 800, `bottom at ${Math.round(r.y + r.height)} of 800`);
  const l = await chooser(p, () => tapAt(p, p.getByText('Choose from photos'))); await l.setFiles('shots/after-360.jpg');
  await p.getByText('Retake').waitFor(); say('BLOCKED: message clears after choosing a photo', await a.count() === 0); }

{ const p = await open('after', { viewport: { width: 1280, height: 800 } });
  const f = await chooser(p, () => p.getByLabel('Take photo').click()); say('DESKTOP: Take photo opens', !!f); await shot(p, 'desktop'); }
await b.close();
for (const n of fs.readdirSync('shots')) console.log(`SHOT ${n} ${fs.readFileSync(`shots/${n}`).toString('base64')}`);
process.exit(bad ? 1 : 0);
