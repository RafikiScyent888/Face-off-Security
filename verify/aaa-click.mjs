// aaa-click.mjs SITE PAGE [--json OUT]: the states a first-view sweep never sees. Loads the page at desk width, picks an answer in
// every select, then presses every button, tab, [onclick] element, radio and checkbox it can see, one at a time, measuring painted
// pixels (aaa-detail's measure) after each press. Alerts and confirms are dismissed; a press that leaves the page is undone.
// Prints each failing run once, with the press that first showed it.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [ROOT, PAGE, ...rest] = process.argv.slice(2); const JSONOUT = rest[0] === '--json' ? rest[1] : null;
process.argv[1] = 'aaa-click-lib';
const { measure } = await import('./aaa-detail.mjs?lib');
const T = { '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; fs.readFile(path.join(ROOT, rel), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(rel)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const url = 'http://127.0.0.1:' + srv.address().port + '/' + PAGE.split('/').map(encodeURIComponent).join('/');
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await B.newContext({ viewport: { width: 1400, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message.split('\n')[0])); p.on('dialog', d => d.dismiss().catch(() => {}));
await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(600);
const seen = new Map(); let presses = 0;
const take = async label => { await p.evaluate(() => { for (const a of document.getAnimations()) { try { if (isFinite(a.effect.getComputedTiming().endTime)) a.finish(); } catch (e) {} } }).catch(() => {}); await p.waitForTimeout(60); const m = await measure(p); for (const b of m.bad) { const k = `${b.sel} | ${b.fg} on ${b.bg} | ${b.size}px${b.bold ? ' bold' : ''}`; const e = seen.get(k); if (!e) seen.set(k, { n: 1, worst: b.ratio, ex: b.text, at: label }); else { e.n++; e.worst = Math.min(e.worst, b.ratio); } } };
await take('first view');
// an answer in every select (the second option, so a placeholder isn't kept), then a state with them chosen
const nsel = await p.evaluate(() => { let n = 0; for (const s of document.querySelectorAll('select')) { if (s.options.length > 1) { s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })); n++; } } return n; });
if (nsel) { await p.waitForTimeout(250); await take('every select answered'); }
const CAND = 'button, [onclick], [role=tab], summary, input[type=radio], input[type=checkbox], [class*="tab"]:not(div[class*="content"]):not(section), .btn, a[href^="#"], a[href="javascript:void(0)"]';
// (labels are made inside the page)
const _label = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '')) + ' "' + (el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '"';
const done = new Set();
for (let round = 0; round < 3; round++) {
  let pressedThisRound = 0;
  // anything else the page draws as pressable (cursor: pointer) and not inside something already listed: cards wired by addEventListener
  await p.evaluate(sel => { const listed = new Set(document.querySelectorAll(sel)); for (const e of document.querySelectorAll('body *')) { if (listed.has(e) || e.closest('#simhub-bar,.cwp-easier-bar')) continue;
      if (/^(SELECT|OPTION|TEXTAREA)$/.test(e.tagName) || (e.tagName === 'INPUT' && !/radio|checkbox/.test(e.type))) continue; /* a native dropdown opens the browser's own list over the page: answered by script above */
      if (getComputedStyle(e).cursor !== 'pointer') continue; let a = e.parentElement, inside = false; while (a) { if (listed.has(a) || a.hasAttribute('data-aaaclick')) { inside = true; break; } a = a.parentElement; }
      if (!inside) e.setAttribute('data-aaaclick', ''); } }, CAND);
  const handles = await p.$$(CAND + ', [data-aaaclick]');
  for (const h of handles) {
    if (presses >= 80) break;
    const info = await h.evaluate(el => { const lab = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '')) + ' "' + (e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '"';
      const r = el.getBoundingClientRect(); const vis = r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && (!el.checkVisibility || el.checkVisibility());
      return { vis, key: lab(el) + '@' + Math.round(r.top + scrollY), lab: lab(el), easier: el.id === 'cwpEasierBtn', ext: el.tagName === 'A' && /^https?:|\.html/.test(el.getAttribute('href') || '') }; }).catch(e => ({ err: e.message }));
    if (info && info.err) { console.error('evaluate failed: ' + info.err.split('\n')[0]); continue; }
    if (!info || !info.vis || info.easier || info.ext || done.has(info.key)) continue;
    done.add(info.key);
    const before = p.url();
    try { await h.click({ timeout: 1500 }); } catch (e) { continue; }
    presses++; pressedThisRound++;
    await p.waitForTimeout(250);
    if (p.url().split('#')[0] !== before.split('#')[0]) { await p.goto(before, { waitUntil: 'load' }); await p.waitForTimeout(400); break; }
    await take(info.lab);
  }
  if (!pressedThisRound) break;
}
// Easier reading on, last
const eb = await p.$('#cwpEasierBtn'); if (eb) { await eb.click().catch(() => {}); await p.waitForTimeout(300); await take('Easier reading on'); }
console.log(`== ${PAGE}: ${presses} presses${nsel ? ', ' + nsel + ' selects answered' : ''}; ${seen.size} failing kinds of run${errs.length ? '; errors: ' + [...new Set(errs)].join(' | ') : ''}`);
for (const [k, v] of [...seen].sort((a, b) => a[1].worst - b[1].worst)) console.log(`  ${String(v.n).padStart(3)} x ${v.worst.toFixed(2)}:1  ${k}  "${v.ex}"  [after: ${v.at}]`);
if (JSONOUT) fs.writeFileSync(JSONOUT, JSON.stringify({ page: PAGE, presses, bad: [...seen].map(([k, v]) => ({ k, ...v })) }, null, 1));
await B.close(); srv.close(); process.exit(0); // aaa-detail, loaded for measure(), keeps its own browser open
