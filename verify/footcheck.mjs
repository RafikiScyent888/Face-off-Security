// footcheck.mjs SITE PAGE... [--plant=missing|words|covered|clipped]: the program footer on each page, desk (1400x900) and phone
// (390x844): exactly one, the full wording, scrolled into view it sits inside the window, nothing covers it (the point at its middle and
// at both ends of its text hits the footer), its text isn't cut off, and it is at least 90% as wide as the box it sits in.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const args = process.argv.slice(2); const PLANT = (args.find(a => a.startsWith('--plant=')) || '').slice(8); const [ROOT, ...PAGES] = args.filter(a => !a.startsWith('--'));
// --before=SELECTOR: press it first (a report that opens with the page and covers it until the student starts); --any-width: a dashboard's own
// footer, a centred block rather than a full-width band (13 December 2026)
const BEFORE = (args.find(a => a.startsWith('--before=')) || '').slice(9); const ANYW = args.includes('--any-width');
const WORDS = 'Cyber Warrior Program — built by an instructor, for students, to make certification study more interactive. For educational purposes only. Not affiliated with, endorsed by, or sponsored by CompTIA®. All trademarks belong to their respective owners.';
const T = { '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; fs.readFile(path.join(ROOT, rel), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(rel)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox'] });
let bad = 0;
for (const P of PAGES) for (const [tag, w, h] of [['desk', 1400, 900], ['phone', 390, 844]]) {
  const p = await B.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/' + P.split('/').map(encodeURIComponent).join('/'), { waitUntil: 'load' }); await p.waitForTimeout(300);
  if (BEFORE) { await p.click(BEFORE); await p.waitForTimeout(300); }
  if (PLANT) await p.evaluate(pl => { const f = document.getElementById('cwp-footer') || document.querySelector('footer'); if (!f) return;
    if (pl === 'missing') f.remove(); if (pl === 'words') (f.querySelector('p') || f).textContent = f.textContent.replace('endorsed by, ', '');
    if (pl === 'covered') { const c = document.createElement('div'); c.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:200px;background:#123;z-index:2147483600'; document.body.appendChild(c); }
    if (pl === 'clipped') { f.style.height = '12px'; f.style.overflow = 'hidden'; } }, PLANT);
  const r = await p.evaluate(async ([WORDS, ANYW]) => {
    const fs_ = [...document.querySelectorAll('footer, #cwp-footer')]; if (fs_.length !== 1) return { err: fs_.length + ' footers' };
    const f = fs_[0]; const words = f.textContent.replace(/\s+/g, ' ').trim(); if (words !== WORDS) return { err: 'wording differs: "' + words.slice(0, 80) + '..."' };
    f.scrollIntoView({ block: 'end' }); await new Promise(z => setTimeout(z, 150));
    const b = f.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) return { err: 'not drawn' };
    if (b.top < -1 || b.bottom > innerHeight + 1) return { err: `outside the window after scrolling to it (top ${Math.round(b.top)}, bottom ${Math.round(b.bottom)}, window ${innerHeight})` };
    const pp = f.querySelector('p') || f; if (pp.scrollHeight > pp.clientHeight + 1 || f.scrollHeight > f.clientHeight + 2) return { err: 'text cut off' };
    const rg = document.createRange(); rg.selectNodeContents(pp); const rs = [...rg.getClientRects()];
    for (const x of [rs[0], rs[rs.length - 1]]) for (const px of [x.left + 2, (x.left + x.right) / 2, x.right - 2]) { const hit = document.elementFromPoint(px, (x.top + x.bottom) / 2); if (!hit || !f.contains(hit)) return { err: 'covered by ' + (hit ? hit.tagName.toLowerCase() + (hit.id ? '#' + hit.id : '') + (hit.className && typeof hit.className === 'string' ? '.' + hit.className.split(' ')[0] : '') : 'nothing') }; }
    const pb = f.parentElement.getBoundingClientRect(); const pcs = getComputedStyle(f.parentElement); const inner = pb.width - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight);
    if (!ANYW && b.width < 0.9 * inner) return { err: `only ${Math.round(b.width)}px of ${Math.round(inner)}px wide` };
    return { ok: `${Math.round(b.width)}x${Math.round(b.height)}` };
  }, [WORDS, ANYW]);
  if (r.err) bad++;
  console.log(`${r.err ? 'FAIL' : 'ok  '} ${tag.padEnd(5)} ${P.slice(0, 70)}: ${r.err || r.ok}`);
  await p.close();
}
console.log(`FOOTER FAILURES ${bad}`);
await B.close(); srv.close();
