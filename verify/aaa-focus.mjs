// aaa-focus.mjs SITE PAGE [KEY VALUE]: AAA (aaa-detail's measure) with each link and button in its keyboard-focus state (reached
// by Tab, as a keyboard user reaches it) and then in its hover state (the pointer over it), desk width. A style that lightens a
// control's ground on focus or hover is a state no sweep of the page as it opens, or after a press, ever measures. KEY VALUE sets a
// saved setting before the page loads (a theme). Prints the failing kinds and FOCUS FAILURES n. (14 December 2026: the tile pages'
// links went white on white-tinted blue when focused or hovered.)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [ROOT, PAGE, KEY, VALUE] = process.argv.slice(2).filter(a => !a.startsWith('--'));
process.argv[1] = 'aaa-focus-lib';
const { measure } = await import('./aaa-detail.mjs?lib');
const T = { '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; fs.readFile(path.join(ROOT, rel), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(rel)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox'] });
const ctx = await B.newContext({ viewport: { width: 1400, height: 900 }, reducedMotion: 'reduce' });
await ctx.addInitScript(([k, v]) => { try { if (k) localStorage.setItem(k, v); } catch (e) {} }, [KEY, VALUE]);
const p = await ctx.newPage(); p.on('dialog', d => d.dismiss().catch(() => {}));
const url = 'http://127.0.0.1:' + srv.address().port + '/' + PAGE.split('/').map(encodeURIComponent).join('/');
await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(500);
const seen = new Map(); let states = 0;
const take = async label => { states++; await p.evaluate(() => { for (const a of document.getAnimations()) { try { if (isFinite(a.effect.getComputedTiming().endTime)) a.finish(); } catch (e) {} } }).catch(() => {});
  await p.waitForTimeout(40); const m = await measure(p);
  for (const b of m.bad) { const k = `${b.sel} | ${b.fg} on ${b.bg} | ${b.size}px${b.bold ? ' bold' : ''}`; const e = seen.get(k); if (!e) seen.set(k, { n: 1, worst: b.ratio, ex: b.text, at: label }); else { e.n++; e.worst = Math.min(e.worst, b.ratio); } } };
// measure() scrolls to the top and captures the whole page, so a focused or hovered control is measured wherever it sits
const name = () => p.evaluate(() => { const e = document.activeElement; return e && e !== document.body ? (e.tagName.toLowerCase() + ' "' + (e.textContent || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '"') : ''; });
await p.focus('body').catch(() => {}); const visited = new Set();
for (let i = 0; i < 60; i++) { await p.keyboard.press('Tab'); const n = await name(); if (!n || visited.has(n)) { if (n && visited.has(n)) break; continue; } visited.add(n); await take('focus ' + n); }
await p.evaluate(() => document.activeElement && document.activeElement.blur());
const targets = await p.$$('a[href], button, [role="button"], summary');
let hovered = 0; for (const t of targets.slice(0, 60)) { if (!(await t.isVisible().catch(() => false))) continue; await t.hover({ timeout: 2000 }).catch(() => {}); hovered++; await take('hover ' + ((await t.textContent().catch(() => '')) || '').trim().slice(0, 30)); }
await p.mouse.move(0, 0);
console.log(`== ${PAGE}${KEY ? ' ' + KEY + '=' + VALUE : ''}: ${visited.size} focus stops, ${hovered} hovers; ${seen.size} failing kinds of run`);
for (const [k, e] of seen) console.log(`  ${String(e.n).padStart(3)} x ${e.worst.toFixed(2)}:1  ${k}  "${e.ex}"  [${e.at}]`);
console.log('FOCUS FAILURES ' + seen.size); await B.close(); srv.close(); process.exit(seen.size ? 1 : 0);
