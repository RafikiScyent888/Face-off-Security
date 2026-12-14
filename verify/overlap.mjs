// overlap.mjs SITE PAGE...: is any of a page's words hidden by the page's own layout, at desk (1400x900) and phone (390x844), as it opens?
//   under: a line whose middle is drawn over by another part of the page that sits in the normal flow (not a pinned or floating layer,
//          which are deliberate: a dialog, a slide-out panel; covers.mjs looks after those): two columns colliding on a phone
//   cut:   a line or control running past the edge of a box that hides what overflows (overflow hidden or clip, not a scroller), so
//          part of it can never be seen (a Submit button cut off at the right edge)
// The whole page is walked a window at a time. 13 December 2026 (Core 2 Sims' Email Analysis: on a phone the message panel lay over the
// inbox and cut off Submit, and no other check saw it: nothing was wider than the screen, and nothing pinned covered it).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const args = process.argv.slice(2); const PLANT = (args.find(a => a.startsWith('--plant=')) || '').slice(8); const [ROOT, ...PAGES] = args.filter(a => !a.startsWith('--'));
const T = { '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; fs.readFile(path.join(ROOT, rel), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(rel)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const base = 'http://127.0.0.1:' + srv.address().port + '/';
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox'] }); let total = 0;
for (const P of PAGES) {
  const found = new Set();
  for (const [tag, w, h] of [['desk', 1400, 900], ['phone', 390, 844]]) {
    const ctx = await B.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const p = await ctx.newPage(); p.on('dialog', d => d.dismiss().catch(() => {}));
    await p.goto(base + P.split('/').map(encodeURIComponent).join('/'), { waitUntil: 'load' }); await p.waitForTimeout(500);
    if (PLANT === 'under') await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'margin-top:-60px;height:80px;background:#fff;position:relative'; const t = [...document.querySelectorAll('p, h1, h2, li')].find(e => e.offsetParent && e.getBoundingClientRect().top > 60); if (t) t.after(d); });
    if (PLANT === 'cut') await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => e.offsetParent && !e.closest('#simhub-bar,.cwp-easier-bar')); if (b) { const box = document.createElement('div'); box.style.cssText = 'width:70px;overflow:hidden;white-space:nowrap'; b.replaceWith(box); box.appendChild(b); b.style.cssText += ';width:200px;text-align:left;padding-left:30px'; } });
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += Math.round(h * 0.8)) {
      await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(60);
      const r = await p.evaluate(() => {
        /* hit-test what is painted on top, not what takes clicks: an overlay label that lets clicks through (pointer-events none) is still
           drawn above the canvas under it (13 Dec 2026: Core 1's Wi-Fi planner legend read as hidden) */
        const pe = document.createElement('style'); pe.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(pe);
        const out = [], pinned = e => { for (let a = e; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a).position; if (s === 'fixed' || s === 'absolute' || s === 'sticky') return true; } return false; };
        const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '');
        const opaque = e => { for (let a = e; a; a = a.parentElement) { const s = getComputedStyle(a); const m = s.backgroundColor.match(/[\d.]+/g); if ((m && (m.length < 4 || +m[3] >= 0.5)) || s.backgroundImage !== 'none') return true; if (a === document.body) break; } return false; };
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
        while ((t = w.nextNode())) { if (!t.textContent.trim()) continue; const el = t.parentElement; if (!el || el.closest('script,style,noscript,#simhub-bar,.cwp-easier-bar,#cwp-footer')) continue;
          if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
          const rg = document.createRange(); rg.selectNodeContents(t); const label = '"' + t.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) + '"';
          for (const b of rg.getClientRects()) { if (b.width < 2 || b.height < 2) continue;
            // a line scrolled out of view inside its own scrolling box (a log, a list) is reached by scrolling: not hidden
            let scrolledOut = false; for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); if (!/auto|scroll/.test(s.overflowX + s.overflowY)) continue;
              const c = a.getBoundingClientRect(); if (b.right <= c.left + 1 || b.left >= c.right - 1 || b.bottom <= c.top + 1 || b.top >= c.bottom - 1) { scrolledOut = true; break; } }
            if (scrolledOut) continue;
            // a line shortened on purpose with an ellipsis is not cut off
            let ellipsis = false; for (let a = el; a && a !== document.body; a = a.parentElement) { if (getComputedStyle(a).textOverflow === 'ellipsis') { ellipsis = true; break; } }
            // cut: past the edge of an ancestor that hides overflow and does not scroll
            for (let a = el.parentElement; !ellipsis && a && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); if (/auto|scroll/.test(s.overflowX + s.overflowY)) break; if (!/hidden|clip/.test(s.overflowX + s.overflowY)) continue;
              const c = a.getBoundingClientRect(); const cx = /hidden|clip/.test(s.overflowX), cy = /hidden|clip/.test(s.overflowY);
              if ((cx && (b.right > c.right + 2 || b.left < c.left - 2)) || (cy && (b.bottom > c.bottom + 2 || b.top < c.top - 2))) { if (b.right > c.left && b.left < c.right && b.bottom > c.top && b.top < c.bottom) out.push(`${label} cut off by ${name(a)} (overflow hidden)`); break; } }
            // under: the middle of the line hit by another part of the page in the normal flow. Only the part of the line its scrolling
            // boxes show is tested: a chip half scrolled out of a row of chips is reached by scrolling, and its hidden half lies under
            // whatever sits beside the row (14 Dec 2026: PSRDM's chapter chips beside Shuffle on a phone)
            let vl = b.left, vr = b.right, vt = b.top, vb = b.bottom;
            for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); if (!/auto|scroll/.test(s.overflowX + s.overflowY)) continue;
              const c = a.getBoundingClientRect(); vl = Math.max(vl, c.left); vr = Math.min(vr, c.right); vt = Math.max(vt, c.top); vb = Math.min(vb, c.bottom); }
            if (vr - vl < 2 || vb - vt < 2) continue;
            const cy = (vt + vb) / 2, cxm = (vl + vr) / 2; if (cy < 0 || cy > innerHeight || cxm < 0 || cxm > innerWidth) continue;
            const hit = document.elementFromPoint(cxm, cy); if (!hit || hit === el || el.contains(hit) || hit.contains(el)) continue;
            if (hit.closest('#simhub-bar,.cwp-easier-bar,#cwp-footer') || pinned(hit) || !opaque(hit)) continue;
            out.push(`${label} under ${name(hit)}`); } }
        pe.remove(); return out; });
      for (const o of r) found.add(`${tag}: ${o}`);
    }
    await ctx.close();
  }
  total += found.size; console.log(`== ${P}: ${found.size ? found.size + ' finding(s)' : 'clear'}`); for (const f of [...found].slice(0, 12)) console.log('   ' + f); if (found.size > 12) console.log(`   ... and ${found.size - 12} more`);
}
console.log('HIDDEN BY LAYOUT ' + total); await B.close(); srv.close(); process.exit(total ? 1 : 0);
