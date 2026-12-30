// Runs the real app in an emulated iPhone. PLAYWRIGHT and CHROME_PATH may point at local installs.
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import assert from 'node:assert/strict'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const root = path.resolve(import.meta.dirname, '..'), out = process.env.SHOTS ?? '/tmp/shots';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = createServer(async (q, r) => { const p = decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html'); try { const b = await readFile(path.join(root, p.replace(/^\/cw/, ''))); r.writeHead(200, { 'content-type': T[path.extname(p)] ?? 'text/plain' }).end(b); } catch { r.writeHead(404).end(); } }).listen(4179);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH }), errors = [];
const ctx = async (w = 390, h = 844, opt = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'Europe/Amsterdam', ...opt }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); return [c, p]; };
const url = 'http://localhost:4179/cw/', shot = (p, n, full) => p.screenshot({ path: `${out}/${n}.png`, fullPage: !!full });
const fits = async (p, n) => { const r = await p.evaluate(() => ({ w: document.documentElement.scrollWidth, v: innerWidth, small: [...document.querySelectorAll('button:not([disabled]),a,input:not([hidden])')].filter((e) => e.offsetParent && (e.offsetHeight < 44)).map((e) => e.textContent || e.id) })); assert.ok(r.w <= r.v, `${n} is ${r.w} wide`); assert.deepEqual(r.small, [], `${n}: small targets`); };
const tab = (p, n) => p.locator('#nav button', { hasText: n }).click();

let [c, p] = await ctx();
await p.goto(url); await p.evaluate(() => document.fonts.ready); await shot(p, '01-log'); await fits(p, 'log');
await tab(p, 'Score'); await shot(p, '02-empty'); await fits(p, 'empty'); await tab(p, 'Links'); await shot(p, '03-links-empty', 1); await tab(p, 'Wrapped'); await shot(p, '04-wrapped-empty');
await tab(p, 'Log'); await p.getByRole('button', { name: 'Hard', exact: true }).click(); await p.getByRole('button', { name: /^Strained/ }).click();
await p.setInputFiles('#photo', path.join(root, 'icons/icon-192.png')); await p.locator('.cocoa .thumb').waitFor(); await shot(p, '05-log-filled', 1);
await p.getByRole('button', { name: 'Lift the lid' }).click(); await p.waitForTimeout(1100); await shot(p, '06-rising'); await p.waitForTimeout(3500);
assert.equal(await p.locator('.num').textContent(), '73'); await shot(p, '07-score', 1); await fits(p, 'score');
await p.getByRole('button', { name: /food and training/ }).click(); await p.getByRole('button', { name: 'Little fibre' }).click(); await p.getByRole('button', { name: 'The rest was normal' }).click(); await shot(p, '08-habits'); await fits(p, 'habits');
const f = (n, x) => ({ name: n, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(x)) });
await p.setInputFiles('#file', f('t.json', { app: 'fynn-fit', exportedAt: '2026-12-30T10:00:00Z', data: { sessions: [{ date: '2026-12-20', intensity: 'hard' }] } })); await p.getByText(/Updated \d+ days/).waitFor();
await p.waitForTimeout(300); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(500);
await c.setOffline(true); await p.reload(); await tab(p, 'Score'); assert.equal(await p.locator('.num').textContent(), '73', 'kept after an offline reload'); assert.equal(await p.locator('.entry .thumb').count(), 1);
await c.setOffline(false);
await p.getByRole('button', { name: /^Change/ }).click(); await fits(p, 'edit'); await p.getByRole('button', { name: /^Blood/ }).click(); await p.getByRole('button', { name: 'Save changes' }).click(); await p.getByText('Contact your doctor').waitFor(); assert.equal(await p.locator('.num').count(), 0); await shot(p, '09-warning', 1); await fits(p, 'warning');
await p.getByRole('button', { name: /^Change/ }).click(); await p.getByRole('button', { name: 'Delete it' }).click(); await p.getByRole('button', { name: 'Undo' }).click(); await p.getByText('Contact your doctor').waitFor();
await p.locator('#nav button', { hasText: 'Log' }).click(); await p.getByRole('button', { name: 'Settings and backup' }).click(); await shot(p, '10-settings', 1); await fits(p, 'settings');
const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Save a backup' }).click()]); const file = await dl.path();
await p.getByRole('button', { name: 'Delete everything' }).click(); await p.getByRole('button', { name: 'Delete it all' }).click(); await tab(p, 'Score'); await p.getByText('Nothing yet today').waitFor();
await p.setInputFiles('#file', { name: 'b.json', mimeType: 'application/json', buffer: await readFile(file) }); await p.getByText('Contact your doctor').waitFor(); await c.close();
for (const [w, h] of [[390, 844], [320, 568]]) {
  [c, p] = await ctx(w, h, { reducedMotion: 'reduce' }); await p.goto(url + '#demo'); await p.evaluate(() => document.fonts.ready);
  await tab(p, 'Links'); await shot(p, `d${w}-links`, 1); await fits(p, 'links'); await tab(p, 'Wrapped'); await fits(p, 'wrapped');
  const n = await p.locator('#story section').count(); for (let i = 0; i < n; i++) { await p.waitForTimeout(150); await shot(p, `d${w}-wrap${i}`); if (i < n - 1) await p.getByRole('button', { name: 'Next' }).click(); }
  await tab(p, 'Score'); await p.locator('.days button').nth(12).click(); await shot(p, `d${w}-score`, 1); await fits(p, 'demo score'); await tab(p, 'Log'); await shot(p, `d${w}-log`, 1); await fits(p, 'small log'); await c.close();
}
assert.deepEqual(errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(e)), []); console.log('e2e passed'); await b.close(); srv.close();
