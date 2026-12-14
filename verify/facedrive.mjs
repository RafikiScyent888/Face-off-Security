// facedrive.mjs SITE [STEPS]: a Face-off game played through, measured (14 December 2026). The host on a desk and two students on
// phones share a room on a stand-in for Firebase (fakefb.mjs), so no network is needed. The students join two teams; the host starts;
// clues are opened, buzzed, answered and judged; rounds end, the cut is applied, on to the Lightning Final and its wagers. Every time a
// screen shows a new set of controls it is measured (aaa-detail's measure). Prints the screens reached, the failing kinds of run
// and FACE DRIVE FAILURES n (failing kinds, plus page errors, plus 1 if the game wasn't played to its champion: the Lightning Final
// reached and then no move left). FACE_CLUES (3) clues are played a round; FACE_TRACE=1 logs each step, FACE_NOMEASURE=1 skips measuring.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { fakeFirebase } from './fakefb.mjs';
const ROOT = process.argv[2] || ".", STEPS = +(process.argv[3] || 400), CLUES = +(process.env.FACE_CLUES || 3);
process.argv[1] = 'facedrive-lib';
const { measure } = await import('./aaa-detail.mjs?lib');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; fs.readFile(path.join(ROOT, rel), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(rel)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const base = 'http://127.0.0.1:' + srv.address().port + '/index.html';
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await B.newContext({ viewport: { width: 1400, height: 900 }, reducedMotion: 'reduce' }); await fakeFirebase(ctx);
const errs = []; const log = s => process.stdout.write(s + '\n');
const host = await ctx.newPage(); host.on('pageerror', e => errs.push('host: ' + e.message.split('\n')[0]));
await host.goto(base + '#/host/DEMO'); await host.waitForTimeout(1200);
const pl = [];
for (const n of [1, 2]) { const p = await ctx.newPage(); p.on('pageerror', e => errs.push('p' + n + ': ' + e.message.split('\n')[0])); await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(base + '#/play/DEMO/' + n); await p.waitForTimeout(1200); await p.fill('#myname', 'Student ' + n).catch(() => {});
  await p.evaluate(n => { const s = document.querySelectorAll('button.slot'); if (s[n - 1]) s[n - 1].click(); }, n); await p.waitForTimeout(200);
  await p.evaluate(() => { const b = document.querySelector('[data-act="join"]'); if (b) b.click(); }); pl.push(p); }
await host.waitForTimeout(1800);
const seen = new Map(), screens = new Set(); const pages = [['host', host], ['student 1', pl[0]], ['student 2', pl[1]]];
const sig = p => p.evaluate(() => { const v = e => e.offsetParent && !e.disabled; return [...document.querySelectorAll('[data-act]')].filter(v).map(e => e.getAttribute('data-act')).sort().join(',') + '|' + [...document.querySelectorAll('h1,h2,h3')].filter(e => e.offsetParent).length; });
const TRACE = !!process.env.FACE_TRACE, NOMEASURE = !!process.env.FACE_NOMEASURE;
const look = async () => { if (NOMEASURE) return; for (const [name, p] of pages) { const s = await sig(p).catch(() => ''); const k = name + ' ' + s; if (screens.has(k)) continue; screens.add(k); const m = await measure(p).catch(() => ({ bad: [], runs: 0 }));
  for (const b of m.bad) { const key = `${b.sel} | ${b.fg} on ${b.bg} | ${b.size}px${b.bold ? ' bold' : ''}`; const e = seen.get(key); if (!e) seen.set(key, { n: 1, worst: b.ratio, ex: b.text, at: name + ' [' + s.split('|')[0].slice(0, 60) + ']' }); else { e.n++; e.worst = Math.min(e.worst, b.ratio); } }
  log(`screen ${screens.size}: ${name} [${s.split('|')[0]}] ${m.bad.length} of ${m.runs} runs under the floor`); } };
const act = (p, a) => p.evaluate(a => { const e = [...document.querySelectorAll(`[data-act="${a}"]`)].find(x => x.offsetParent && !x.disabled); if (!e) return false; e.click(); return true; }, a);
await look();
let rounds = 0, stall = 0, clues = 0, sawFinal = false, over = false;
for (let step = 0; step < STEPS; step++) {
  if (TRACE) log('step ' + step + ' host [' + (await sig(host).catch(() => '')) + '] p1 [' + (await sig(pl[0]).catch(() => '')) + '] p2 [' + (await sig(pl[1]).catch(() => '')) + ']');
  if (!sawFinal && / lq|,lq,|\[lq|lq,/.test(' ' + (await sig(host).catch(() => '')).split('|')[0].replace(/,/g, ' ') + ' ')) sawFinal = true;
  if (await act(host, 'ok')) { await host.waitForTimeout(700); await look(); continue; }
  if (await act(host, 'ddgo')) { await host.waitForTimeout(700); await look(); continue; }
  let did = false;
  for (const p of pl) { for (const a of ['buzz', 'wager', 'finalwager', 'answer', 'finalanswer']) {
    const can = await p.evaluate(a => !!([...document.querySelectorAll(`[data-act="${a}"]`)].find(x => x.offsetParent && !x.disabled)), a); if (!can) continue;
    if (a !== 'buzz') await p.evaluate(a => { const i = [...document.querySelectorAll('input:not(#myname),textarea')].find(x => x.offsetParent && !x.disabled); if (i) { i.value = /wager/.test(a) ? '100' : 'an answer'; i.dispatchEvent(new Event('input', { bubbles: true })); } }, a);
    await act(p, a); did = true; await p.waitForTimeout(700); await look(); break; } if (did) break; }
  if (did) continue;
  if (await host.evaluate(() => !!document.querySelector('[data-act="close"]'))) { if (++stall > 2) { stall = 0; await act(host, 'show'); await host.waitForTimeout(300); await act(host, 'close'); await host.waitForTimeout(500); await look(); } else await host.waitForTimeout(600); continue; }
  const cell = await host.evaluate(() => { const c = [...document.querySelectorAll('[data-clue]')].find(x => x.offsetParent && !x.classList.contains('used') && !x.classList.contains('done') && !x.disabled); if (!c) return false; c.click(); return true; });
  if (cell && clues < CLUES) { clues++; await host.waitForTimeout(700); await look(); continue; }
  let moved = false; for (const a of ['applycut', 'lq', 'endround', 'start']) { if (await act(host, a)) { moved = true; if (a === 'endround') { rounds++; clues = 0; } await host.waitForTimeout(900); await look(); break; } }
  if (moved) continue;
  over = true; log('no move left at step ' + step + (sawFinal ? ': the game is over' : '')); break;
}
log(`${screens.size} screens measured; ${rounds} rounds ended; ${sawFinal && over ? 'played to its champion' : 'NOT played to its champion'}`);
for (const [k, e] of seen) log(`  ${String(e.n).padStart(3)} x ${e.worst.toFixed(2)}:1  ${k}  "${e.ex}"  [${e.at}]`);
const bad = seen.size + errs.length + (sawFinal && over ? 0 : 1);
if (errs.length) log('page errors: ' + errs.slice(0, 3).join(' | '));
log('FACE DRIVE FAILURES ' + bad); await B.close(); srv.close(); process.exit(bad ? 1 : 0);
