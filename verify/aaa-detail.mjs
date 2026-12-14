// aaa-detail.mjs SITE_DIR PAGE [desk|phone|both] [--json OUT]: AAA on painted pixels for one page as first seen (the review's method:
// every text run, the page shot with glyphs hidden, the real pixels under each run sampled), and for each failing run the element, its
// text colour, the worst pixel under it and the font size, grouped by (element, colour, ground) so one CSS rule can be fixed at a time.
// Prints the totals; --json writes every failing run.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const args = process.argv.slice(2); const ROOT = args[0], PAGE = args[1], VP = args[2] && !args[2].startsWith('--') ? args[2] : 'both';
const jo = args.indexOf('--json'), JOUT = jo >= 0 ? args[jo + 1] : null;
const T = { '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.gif': 'image/gif', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0].split('#')[0]).slice(1) || 'index.html'; const f = path.join(ROOT, rel); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f).toLowerCase()] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const base = 'http://127.0.0.1:' + srv.address().port + '/';
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

export async function measure(p) {
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(80);
  const runs = await p.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
    /* an open modal: a fixed layer over at least 90% of the window with a backing at least half opaque. The student sees only what is in it,
       so only its text is measured (text behind the backdrop is covered on purpose). Added 12 Dec 2026. */
    let modal = null, mz = -Infinity; for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e); if (s.position !== 'fixed' || s.display === 'none' || s.visibility === 'hidden') continue;
      const r = e.getBoundingClientRect(); const vis = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); if (vis < 0.9 * innerWidth * innerHeight) continue; /* the part on screen: a closed panel parked off-screen is no modal */ const m = s.backgroundColor.match(/[\d.]+/g); const al = m ? (m.length > 3 ? +m[3] : 1) : 0;
      if (al < 0.5 && !/blur/.test(s.backdropFilter || '')) continue; const z = parseInt(s.zIndex) || 0; if (z >= mz) { mz = z; modal = e; } }
    /* a <dialog> opened with showModal() sits in the top layer above everything, the page behind it inert under its ::backdrop: only the
       dialog's text is measured. Added 13 Dec 2026 (PC Builder's results dimmed its Submit button to 4.69:1 behind a half-black backdrop). */
    const dm = [...document.querySelectorAll('dialog')].find(d => d.matches(':modal')); if (dm) modal = dm;
    /* a window-wide dimming backdrop (fixed, at least a quarter opaque, or blurring) stays over the whole page as it scrolls, so a line below
       the window is under it too unless it sits in a layer stacked above it (the dialog). Added 13 Dec 2026 (RAID Troubleshooting's 40% overlay
       behind a drive's log: on a phone the spares below the window were measured through it). */
    let bd = null, bdz = -Infinity; for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e); if (s.position !== 'fixed' || s.display === 'none' || s.visibility === 'hidden') continue;
      const r = e.getBoundingClientRect(); if (Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) < 0.9 * innerWidth * innerHeight) continue;
      const m = s.backgroundColor.match(/[\d.]+/g); const al = m ? (m.length > 3 ? +m[3] : 1) : 0; if (al < 0.25 && !/blur/.test(s.backdropFilter || '')) continue; const z = parseInt(s.zIndex) || 0; if (z >= bdz) { bdz = z; bd = e; } }
    const overBd = el => { if (bd.contains(el)) return true; for (let a = el; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (s.position !== 'static' && (parseInt(s.zIndex) || 0) > bdz) return true; } return false; };
    const sel = el => { const part = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''); return [el.parentElement && el.parentElement !== document.body ? part(el.parentElement) : '', part(el)].filter(Boolean).join(' > '); };
    /* a layer pinned in the lower half of the window (a toast, a floating bar) is drawn by a full-page capture at the foot of the whole page,
       over whatever ends it, not where the student sees it. Such layers are hidden for the full-page capture and their own text measured
       in a capture of the window. Added 14 Dec 2026 (Windows-Linux Commands' "Shuffled" toast drawn over the footer's disclaimer). */
    for (const e of document.querySelectorAll('[data-aaa-lowfix]')) e.removeAttribute('data-aaa-lowfix');
    for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e); if (s.position !== 'fixed' || s.display === 'none' || s.visibility === 'hidden') continue;
      if (e.parentElement && e.parentElement.closest('[data-aaa-lowfix]')) continue;
      const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.top < innerHeight / 2 || r.top >= innerHeight) continue;
      if (Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) >= 0.9 * innerWidth * innerHeight) continue;
      e.setAttribute('data-aaa-lowfix', '1'); }
    while ((t = w.nextNode())) { if (!t.textContent.trim()) continue; const el = t.parentElement; if (!el || el.closest('canvas,script,style,noscript,svg title')) continue; if (modal && !modal.contains(el)) continue;
      if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) continue;
      const cs = getComputedStyle(el); const r = document.createRange(); r.selectNodeContents(t); let op = 1; for (let a = el; a && a.nodeType === 1; a = a.parentElement) op *= parseFloat(getComputedStyle(a).opacity);
      for (const b of r.getClientRects()) { if (b.width <= 2 || b.height <= 2) continue; let clipped = false, l = b.left, rr = b.right, tp = b.top, bt = b.bottom;
        /* the text's own element counts as a scroller too: lines it has scrolled out of view are not painted there */
        for (let a = el; a; a = a.parentElement) { const s = getComputedStyle(a); if (/(auto|scroll|hidden|clip)/.test(s.overflowX + s.overflowY)) { const c = a.getBoundingClientRect(); if (b.left < c.left - 1 || b.right > c.right + 1 || b.top < c.top - 1 || b.bottom > c.bottom + 1) { clipped = true; break; } l = Math.max(l, c.left); rr = Math.min(rr, c.right); tp = Math.max(tp, c.top); bt = Math.min(bt, c.bottom); } }
        if (clipped) continue;
        /* off the page: a closed slide-out panel parked left of the window paints nothing there. Added 13 Dec 2026. */
        if (b.right <= 0 || b.bottom + scrollY <= 0) continue;
        /* covered: a point at the start, middle or end of the line hits something else that paints an opaque ground (a slide-out panel over
           the page, a header drawn over a closed panel), or a window-wide backdrop (fixed, at least a quarter opaque, or blurring) that
           dims the page behind a dialog. Only for lines inside the window as it stands at the top. Added 13 Dec 2026. */
        { const cy = (b.top + b.bottom) / 2;
          if (bd && cy >= innerHeight && !overBd(el)) continue;
          const coverAt = (cx, yy = cy) => { if (!(cx > 0 && yy > 0 && cx < innerWidth && yy < innerHeight)) return null; const hit = document.elementFromPoint(cx, yy);
            if (!hit || hit === el || el.contains(hit) || hit.contains(el)) return null;
            /* the outermost opaque layer over the point, not the first one: a list item inside a floating window would leave the window's own
               border and padding in the sample (13 Dec 2026, Core 2 Sims' Port Forwarding results) */
            let best = null; for (let h = hit; h && !h.contains(el); h = h.parentElement) { const hs = getComputedStyle(h); const m = hs.backgroundColor.match(/[\d.]+/g); const al = m ? (m.length > 3 ? +m[3] : 1) : 0;
              const r2 = h.getBoundingClientRect(); const wide = hs.position === 'fixed' && Math.max(0, Math.min(r2.right, innerWidth) - Math.max(r2.left, 0)) * Math.max(0, Math.min(r2.bottom, innerHeight) - Math.max(r2.top, 0)) >= 0.9 * innerWidth * innerHeight;
              if (al >= 0.5 || (hs.backgroundImage && hs.backgroundImage !== 'none') || /^(IMG|CANVAS|VIDEO|SVG)$/i.test(h.tagName) || (wide && (al >= 0.25 || /blur/.test(hs.backdropFilter || '')))) best = r2; }
            return best; };
          /* covered in the middle: the line is hidden; covered only at one end (a panel over its start or its end): measure the part left showing */
          if (coverAt((l + rr) / 2)) continue;
          const cl = coverAt(l + 2); if (cl) l = Math.max(l, cl.right + 1);
          const cr = coverAt(rr - 2); if (cr) rr = Math.min(rr, cr.left - 1);
          if (rr - l < 6) continue;
          /* and covered only along its top or bottom edge (a floating window's border over a pixel row of the line box): the rows left
             showing. Added 13 Dec 2026 (Core 2 Sims' Port Forwarding results window over a label's top row). */
          const ct = coverAt((l + rr) / 2, tp + 0.5); if (ct) tp = Math.max(tp, ct.bottom + 1);
          const cb = coverAt((l + rr) / 2, bt - 0.5); if (cb) bt = Math.min(bt, cb.top - 1);
          if (bt - tp < 3) continue; }
        const inSvg = !!el.closest('svg'); let col = cs.color;
        if (inSvg && /^rgba?\(/.test(cs.fill)) col = cs.fill;
        const tf = cs.webkitTextFillColor; if (!inSvg && tf && /^rgba?\(/.test(tf) && tf !== cs.color) col = tf;
        let clipText = false; for (let a = el; a && a.nodeType === 1; a = a.parentElement) { const s = getComputedStyle(a); if (s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text') { clipText = true; break; } }
        let M = new DOMMatrix(), hidden = false; for (let a = el; a && a.nodeType === 1; a = a.parentElement) { const s = getComputedStyle(a); if (s.transform && s.transform !== 'none') M = new DOMMatrix(s.transform).multiply(M); if (s.backfaceVisibility === 'hidden') hidden = true; }
        if (hidden && M.m33 < 0) continue;
        out.push({ t: t.textContent.trim().slice(0, 50), c: col, op, s: parseFloat(cs.fontSize), b: parseInt(cs.fontWeight) >= 700, x: l + scrollX, y: tp + scrollY, w: rr - l, h: bt - tp, sel: sel(el), grad: clipText, lf: !!el.closest('[data-aaa-lowfix]') }); } }
    return out; });
  const hide = await p.addStyleTag({ content: '*{transition:none!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;-webkit-text-stroke:0!important} svg text,svg tspan,svg textPath{fill:transparent!important;stroke:transparent!important}' });
  const anyLow = runs.some(r => r.lf);
  const hideLow = anyLow ? await p.addStyleTag({ content: '[data-aaa-lowfix]{visibility:hidden!important}' }) : null;
  const png = (await p.screenshot({ fullPage: true, timeout: 60000 })).toString('base64');
  if (hideLow) await hideLow.evaluate(n => n.remove());
  const vpng = anyLow ? (await p.screenshot({ timeout: 60000 })).toString('base64') : null;
  await hide.evaluate(n => n.remove());
  await p.evaluate(() => { for (const e of document.querySelectorAll('[data-aaa-lowfix]')) e.removeAttribute('data-aaa-lowfix'); }).catch(() => {});
  const sample = (png, runs) => p.evaluate(async ({ png, runs }) => { const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    return runs.map(r => { const x0 = Math.max(0, Math.round(r.x)), y0 = Math.max(0, Math.round(r.y)), x1 = Math.floor(r.x) + Math.floor(r.w), y1 = Math.floor(r.y) + Math.floor(r.h); if (x0 >= im.width || y0 >= im.height) return []; const d = g.getImageData(x0, y0, Math.max(1, Math.min(x1 - x0, im.width - x0)), Math.max(1, Math.min(y1 - y0, im.height - y0))).data; const px = []; for (let i = 0; i < d.length; i += 16) px.push([d[i], d[i + 1], d[i + 2]]); return px; }); }, { png, runs });
  const gFull = await sample(png, runs.filter(r => !r.lf)), gLow = anyLow ? await sample(vpng, runs.filter(r => r.lf)) : [];
  let iF = 0, iL = 0; const grounds = runs.map(r => r.lf ? gLow[iL++] : gFull[iF++]);
  const bad = [];
  runs.forEach((r, i) => { const m = r.c.match(/\d+(\.\d+)?/g); if (!m) return; const fg = m.map(Number).slice(0, 3); const need = (r.s >= 24 || (r.b && r.s >= 18.66)) ? 4.5 : 7; const al = (/rgba/.test(r.c) && m[3] != null ? parseFloat(m[3]) : 1) * (r.op == null ? 1 : r.op);
    let worst = 99, wq = null; for (const q of grounds[i]) { const eff = fg.map((v, k) => al * v + (1 - al) * q[k]); const x = ratio(eff, q); if (x < worst) { worst = x; wq = q; } }
    if (worst < need) bad.push({ ratio: +worst.toFixed(2), need, text: r.t, sel: r.sel, fg: hex(fg) + (al < 1 ? ' a' + al.toFixed(2) : ''), bg: wq ? hex(wq) : '?', size: r.s, bold: r.b, grad: r.grad }); });
  return { runs: runs.length, bad };
}

if (process.argv[1] && process.argv[1].endsWith('aaa-detail.mjs')) {
  const all = {};
  for (const [tag, w, h] of [['desk', 1400, 900], ['phone', 390, 844]]) {
    if (VP !== 'both' && VP !== tag) continue;
    const ctx = await B.newContext({ viewport: { width: w, height: h }, colorScheme: 'light', reducedMotion: 'reduce' });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
    await p.goto(base + PAGE.split('/').map(encodeURIComponent).join('/'), { waitUntil: 'load', timeout: 30000 }).catch(e => errs.push('load ' + e.message.split('\n')[0]));
    await p.waitForTimeout(700);
    const m = await measure(p); all[tag] = m;
    const g = {}; for (const b of m.bad) { const k = `${b.sel} | ${b.fg} on ${b.bg} | ${b.size}px${b.bold ? ' bold' : ''}${b.grad ? ' GRADIENT-TEXT' : ''}`; (g[k] = g[k] || { n: 0, worst: 99, ex: b.text }); g[k].n++; g[k].worst = Math.min(g[k].worst, b.ratio); }
    console.log(`== ${PAGE} ${tag}: ${m.bad.length} of ${m.runs} runs under the floor${errs.length ? '; errors: ' + errs.join(' | ') : ''}`);
    Object.entries(g).sort((a, b) => b[1].n - a[1].n).forEach(([k, v]) => console.log(`  ${String(v.n).padStart(3)} x ${v.worst.toFixed(2)}:1  ${k}  "${v.ex}"`));
    await ctx.close();
  }
  if (JOUT) fs.writeFileSync(JOUT, JSON.stringify(all, null, 1));
  await B.close(); srv.close();
}
