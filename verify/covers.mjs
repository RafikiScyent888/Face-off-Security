// covers.mjs SITE PAGE...: does a fixed layer the program adds (the Easier reading button, the "Back to Dashboard" bar) sit on top of any
// of the page's words? Desk (1400x900) and phone (390x844), Easier reading off and on, scrolled to the top. A word counts as covered when
// the point at the middle of its line box hits the layer instead of the word's own element. Also reports a page that scrolls sideways.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [ROOT, ...PAGES] = process.argv.slice(2);
const T = { '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; fs.readFile(path.join(ROOT, rel), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(rel)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const base = 'http://127.0.0.1:' + srv.address().port + '/';
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox'] });
let total = 0;
for (const PAGE of PAGES) {
  const lines = [];
  for (const [tag, w, h] of [['desk', 1400, 900], ['phone', 390, 844]]) for (const easier of [false, true]) {
    const ctx = await B.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await ctx.addInitScript(on => { try { localStorage.setItem('cwp-easier-reading', on ? '1' : '0'); } catch (e) {} }, easier);
    const p = await ctx.newPage(); await p.goto(base + PAGE.split('/').map(encodeURIComponent).join('/'), { waitUntil: 'load' }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const layers = [...document.querySelectorAll('.cwp-easier-bar #cwpEasierBtn, #simhub-bar')];
      const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
      while ((t = w.nextNode())) { if (!t.textContent.trim()) continue; const el = t.parentElement; if (!el || el.closest('script,style,noscript,#simhub-bar,.cwp-easier-bar')) continue;
        if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const rg = document.createRange(); rg.selectNodeContents(t);
        for (const b of rg.getClientRects()) { if (b.width < 2 || b.height < 2 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue;
          for (const x of [b.left + 3, (b.left + b.right) / 2, b.right - 3]) { const hit = document.elementFromPoint(x, (b.top + b.bottom) / 2); if (!hit) continue;
            const L = layers.find(l => l.contains(hit) || hit.closest('.cwp-easier-bar') && l.id === 'cwpEasierBtn'); if (L) { out.push(`"${t.textContent.trim().slice(0, 40)}" under ${L.id}`); break; } } } }
      /* the page's own layers pinned in the top half of the window (a sticky header, a fixed toggle): at the top of the page nothing should
         sit under them, not even part of a line or a picture. Where a line, canvas, picture or control overlaps one by 3px or more, the middle
         of the overlap is tested. Added 13 Dec 2026: the Wi-Fi planner's header, moved down twice, hid the top 50px of the floor plan. */
      const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '');
      const own = []; for (const e of document.body.querySelectorAll('*')) { if (e.closest('#simhub-bar,.cwp-easier-bar')) continue; const s = getComputedStyle(e);
        if ((s.position !== 'sticky' && s.position !== 'fixed') || s.display === 'none' || s.visibility === 'hidden') continue; const q = e.getBoundingClientRect();
        if (q.width > 2 && q.height > 2 && q.top < innerHeight / 2 && q.bottom > 0 && q.right > 0 && q.left < innerWidth && q.height < innerHeight / 2) own.push(e); }
      if (own.length) { const boxes = []; const w2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t2;
        while ((t2 = w2.nextNode())) { if (!t2.textContent.trim()) continue; const el = t2.parentElement; if (!el || el.closest('script,style,noscript,#simhub-bar,.cwp-easier-bar')) continue;
          if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const rg = document.createRange(); rg.selectNodeContents(t2);
          for (const b of rg.getClientRects()) boxes.push([el, b, '"' + t2.textContent.trim().slice(0, 40) + '"']); }
        for (const el of document.body.querySelectorAll('canvas,img,svg,video,input,select,textarea,button')) { if (el.closest('#simhub-bar,.cwp-easier-bar')) continue; boxes.push([el, el.getBoundingClientRect(), name(el)]); }
        for (const L of own) { const q = L.getBoundingClientRect();
          for (const [el, b, label] of boxes) { if (L.contains(el) || el.contains(L)) continue; const top = Math.max(q.top, b.top), bot = Math.min(q.bottom, b.bottom), lf = Math.max(q.left, b.left), rt = Math.min(q.right, b.right);
            if (bot - top < 3 || rt - lf < 3) continue; const x = (lf + rt) / 2, y = (top + bot) / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
            const hit = document.elementFromPoint(x, y); if (hit && L.contains(hit)) out.push(`${label} under the page's pinned ${name(L)} (${Math.round(bot - top)}px of it)`); } } }
      return { covered: [...new Set(out)], wide: document.documentElement.scrollWidth - innerWidth };
    });
    for (const c of r.covered) lines.push(`${tag}${easier ? ' easier' : ''}: ${c}`);
    if (r.wide > 1 && !easier) lines.push(`${tag}: scrolls sideways by ${r.wide}px`);
    await ctx.close();
  }
  total += lines.filter(l => !/sideways/.test(l)).length;
  console.log(`== ${PAGE}: ${lines.length ? lines.length + ' finding(s)' : 'clear'}`); for (const l of [...new Set(lines)]) console.log('   ' + l);
}
console.log(`COVERED ${total}`);
await B.close(); srv.close();
