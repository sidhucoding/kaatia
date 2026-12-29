/* Opens the finished site in a real browser before it is published. Accounts use a stand-in, so nothing real is touched.
   node --test tests/site.test.mjs   (SITE = the folder to test, CHROME = the browser) */
import {test, before, after} from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import {chromium} from 'playwright-core'; import {serve} from './serve.mjs';
const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'), PAGES = ['', 'games', 'game?g=grand-theft-auto-vi', 'arenas', 'news', 'community', 'profile', 'quiz', 'feedback', 'changelog', 'terms', 'privacy', 'credits', 'login', 'signup', 'admin'];
let site, chrome;
before(async () => { site = await serve(process.env.SITE || 'dist'); chrome = await chromium.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome'}) });
after(async () => { await chrome?.close(); site?.close() });
async function visit({cookies = 'yes', width = 1280, height = 860} = {}) {
  const c = await chrome.newContext({viewport: {width, height}}), wrong = [];
  await c.route(u => u.hostname !== 'localhost', r => r.request().resourceType() === 'image' ? r.fulfill({body: DOT, contentType: 'image/png'}) : r.fulfill({status: 200, body: '{}', contentType: 'application/json', headers: {'access-control-allow-origin': '*'}}));
  await c.route(/\/config\.js/, r => r.fulfill({contentType: 'text/javascript', body: "window.CONFIG={supabaseUrl:'https://x.supabase.co',supabaseKey:'sb_publishable_x'}"}));
  await c.route(/\/vendor\/supabase\.js/, r => r.fulfill({contentType: 'text/javascript', body: fs.readFileSync(new URL('./fake-supabase.js', import.meta.url), 'utf8')}));
  await c.route('https://x.supabase.co/**', r => r.fulfill({json: {external: {email: true}, mailer_autoconfirm: true}, headers: {'access-control-allow-origin': '*'}}));
  await c.addInitScript(ck => { try { sessionStorage.setItem('kaatia-intro', 1); if (ck && !localStorage.getItem('kaatia-cookies')) localStorage.setItem('kaatia-cookies', ck) } catch {} }, cookies);
  const p = await c.newPage(); p.on('pageerror', e => wrong.push(e.message)); return {p, wrong, go: async u => { await p.goto(site.url + u); await p.waitForFunction(() => window.ACC && window.COOKIES); await p.evaluate(() => ACC.ready) }, close: () => c.close()};
}
const join = p => p.evaluate(async () => { const s = supabase.createClient(); await s.auth.signUp({email: 'a@b.co', password: 'long enough 1', options: {data: {username: 'Tester'}}}) });
for (const [name, width] of [['computer', 1280], ['phone', 390]]) test(`every page opens on a ${name}, without errors or sideways scrolling`, async () => {
  const v = await visit({width}); for (const u of PAGES) { await v.go(u); await v.p.waitForTimeout(350); assert.deepEqual(v.wrong, [], u); assert.ok(await v.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), u + ' scrolls sideways'); assert.ok((await v.p.locator('main:visible').first().innerText()).length > 20, u + ' is empty') } await v.close() });
test('a page that doesn’t exist says so', async () => { const v = await visit(); const r = await v.p.goto(site.url + 'nothing-here'); assert.equal(r.status(), 404); await v.close() });
test('moving around never loads the site again, and Back returns to the same place', async () => {
  const v = await visit(); let loads = 0; v.p.on('request', r => { if (r.isNavigationRequest() && r.frame() === v.p.mainFrame()) loads++ }); await v.go('games'); await v.p.waitForSelector('.gc');
  await v.p.evaluate(() => scrollTo({top: 900, behavior: 'instant'})); await v.p.waitForTimeout(200); for (const p of ['news', 'arenas', 'changelog', 'community']) { await v.p.evaluate(u => { NAV.href = u }, p); await v.p.waitForFunction(u => location.pathname === '/' + u && document.querySelectorAll('main').length, p); await v.p.waitForTimeout(400) }
  for (let i = 0; i < 4; i++) { await v.p.goBack(); await v.p.waitForTimeout(500) } assert.match(v.p.url(), /games$/); assert.ok(Math.abs(await v.p.evaluate(() => scrollY) - 900) < 40); assert.equal(loads, 1); assert.deepEqual(v.wrong, []); await v.close() });
test('the news card on the front page fills itself in', async () => { const v = await visit(); await v.go(''); await v.p.waitForSelector('#today .kt button'); for (const b of await v.p.locator('#today .kt button').all()) { await b.click(); assert.ok(await v.p.locator('#kv a').count() > 0) } assert.equal(await v.p.locator('text=/loadout/i').count(), 0); await v.close() });
test('a short name finds the game', async () => { const v = await visit(); await v.go('games?q=gta'); await v.p.waitForTimeout(900); assert.match(await v.p.locator('main').innerText(), /Grand Theft Auto/); await v.close() });
test('the cookie box: shown once, remembered, and back from the footer', async () => {
  const v = await visit({cookies: ''}); await v.go('games'); assert.ok(await v.p.locator('.ckbar').isVisible()); await v.p.click('[data-ck=no]'); await v.go('news'); assert.equal(await v.p.locator('.ckbar').count(), 0);
  await v.p.locator('footer [data-cookies]').click(); assert.ok(await v.p.locator('.ckbar').isVisible()); assert.match(await v.p.evaluate(() => COOKIES.player('https://player.twitch.tv/', 'x')), /ckask/); await v.p.click('[data-ck=yes]'); assert.match(await v.p.evaluate(() => COOKIES.player('https://player.twitch.tv/', 'x')), /<iframe/); await v.close() });
test('the same list sent twice is saved once', async () => {
  const v = await visit(); await v.go('games'); await join(v.p); await v.go('games');
  const n = await v.p.evaluate(async () => { const l = {title: 'Twice', note: ''}; await Promise.all([ACC.saveList(l), ACC.saveList(l)]); const D = JSON.parse(sessionStorage.getItem('mockdb')); return D.lists.length });
  assert.equal(n, 1); await v.close() });
test('the admin page shows nothing to anyone else', async () => {
  const v = await visit(); await v.go('games'); await join(v.p); await v.go('admin'); await v.p.waitForTimeout(500); const t = await v.p.locator('main').innerText(); assert.match(t, /only for the site’s admin/); assert.doesNotMatch(t, /Backups|Reports/); await v.close() });
test('what people type is shown as text, never run', async () => { const v = await visit(); let ran = false; v.p.on('dialog', d => { ran = true; d.dismiss() }); await v.go('game?g=grand-theft-auto-vi'); await v.p.waitForTimeout(900); assert.equal(ran, false); assert.equal(await v.p.locator('main img[onerror]').count(), 0); await v.close() });
test('no secret key is in the published files', () => {
  const dir = process.env.SITE || 'dist'; for (const f of fs.readdirSync(dir, {recursive: true}).filter(f => /\.(js|html|css)$/.test(f))) assert.doesNotMatch(fs.readFileSync(`${dir}/${f}`, 'utf8'), /sb_secret_[A-Za-z0-9]{8}|GOCSPX-|PRIVATE KEY|\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{12}/, f) });
