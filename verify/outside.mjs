// outside.mjs SITE PAGE...: does any page ask for anything from outside the site as it opens and as its controls are pressed? (Pictures of
// real people from randomuser.me, fonts or scripts from a CDN: a school network may block them, and every visit tells a third party.)
// Each page's own buttons are pressed once (a chat reply can add pictures later). Exits 1 if any page does.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [ROOT, ...PAGES] = process.argv.slice(2);
const T = { '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; fs.readFile(path.join(ROOT, rel), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(rel)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const base = 'http://127.0.0.1:' + srv.address().port + '/';
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox'] }); let bad = 0;
for (const P of PAGES) {
  const p = await B.newPage({ viewport: { width: 1400, height: 900 } }); const out = new Set(), missing = new Set();
  p.on('request', r => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.hostname !== '127.0.0.1') out.add(u.hostname + u.pathname); });
  p.on('response', r => { if (r.status() === 404 && r.url().startsWith(base)) missing.add(decodeURIComponent(r.url().slice(base.length))); });
  p.on('dialog', d => d.dismiss().catch(() => {}));
  await p.goto(base + P.split('/').map(encodeURIComponent).join('/'), { waitUntil: 'load' }); await p.waitForTimeout(400);
  // answer every menu and press every visible button once, staying on the page
  await p.evaluate(async () => { for (const s of document.querySelectorAll('select')) { if (s.options.length > 1) { s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })); } }
    for (const b of [...document.querySelectorAll('button, [onclick]')]) { if (b.closest('a[href]') || b.id === 'cwpEasierBtn' || !b.offsetParent) continue; try { b.click(); } catch (e) {} await new Promise(z => setTimeout(z, 60)); } }).catch(() => {});
  await p.waitForTimeout(600);
  const fail = out.size || missing.size; if (fail) bad++;
  console.log(`${fail ? 'FAIL' : 'ok  '} ${P}: ${out.size} outside${out.size ? ' (' + [...out].slice(0, 4).join(', ') + ')' : ''}${missing.size ? ', missing: ' + [...missing].slice(0, 4).join(', ') : ''}`);
  await p.close();
}
console.log('OUTSIDE FAILURES', bad); await B.close(); srv.close(); process.exit(bad ? 1 : 0);
