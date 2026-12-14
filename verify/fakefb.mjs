// fakefb.mjs: a stand-in for a Firebase Realtime Database's REST interface, inside a Playwright browser context (14 December 2026).
// Every request to *.firebaseio.com is answered from an in-memory tree (GET, PUT, PATCH, POST, DELETE on paths ending in .json, as
// Firebase's REST API does), and the Firebase SDK's scripts from gstatic are refused, so a page that falls back to REST when the SDK
// can't load (the Face-off games do: "gstatic blocked, very common on school wi-fi") plays a whole game with no network at all.
export async function fakeFirebase(ctx) {
  const root = {};
  const parts = p => decodeURIComponent(p).replace(/\.json$/, '').split('/').filter(Boolean);
  const get = ps => { let n = root; for (const k of ps) { if (n == null || typeof n !== 'object' || !(k in n)) return null; n = n[k]; } return n; };
  const set = (ps, v) => { if (!ps.length) return; let n = root; for (const k of ps.slice(0, -1)) { if (typeof n[k] !== 'object' || n[k] == null) n[k] = {}; n = n[k]; } if (v == null) delete n[ps[ps.length - 1]]; else n[ps[ps.length - 1]] = v; };
  let seq = 0;
  await ctx.route(/gstatic\.com\/firebasejs\//, r => r.abort());
  await ctx.route(/firebaseio\.com\//, async r => {
    const req = r.request(), u = new URL(req.url()), ps = parts(u.pathname), m = req.method();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,PUT,POST,PATCH,DELETE,OPTIONS', 'access-control-allow-headers': '*', 'content-type': 'application/json' };
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    let body = null; try { body = req.postData() ? JSON.parse(req.postData()) : null; } catch (e) {}
    if (m === 'GET') return r.fulfill({ status: 200, headers: cors, body: JSON.stringify(get(ps)) });
    if (m === 'PUT') { set(ps, body); return r.fulfill({ status: 200, headers: cors, body: JSON.stringify(body) }); }
    if (m === 'PATCH') { const cur = get(ps) || {}; set(ps, Object.assign({}, cur, body)); return r.fulfill({ status: 200, headers: cors, body: JSON.stringify(body) }); }
    if (m === 'POST') { const k = '-k' + String(Date.now()).padStart(14, '0') + String(seq++).padStart(6, '0'); set(ps.concat(k), body); return r.fulfill({ status: 200, headers: cors, body: JSON.stringify({ name: k }) }); }
    if (m === 'DELETE') { set(ps, null); return r.fulfill({ status: 200, headers: cors, body: 'null' }); }
    return r.fulfill({ status: 405, headers: cors, body: 'null' });
  });
  return { root };
}
