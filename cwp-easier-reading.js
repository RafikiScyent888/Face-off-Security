/* Easier reading, Cyber Warrior Program. One setting for every site on rafikiscyent888.github.io ("cwp-easier-reading", the same one the
   hub and the test banks use): turned on anywhere, it stays on, across pages, visits and sites. Load it in <head> with a plain <script src>
   (not async or defer) so the reading styles are on before the page paints. It adds the "Easier reading" button at the top of the page. */
(function () {
  var KEY = "cwp-easier-reading", root = document.documentElement;
  try { if (localStorage.getItem(KEY) === "1") root.classList.add("easier"); } catch (e) { /* storage off: stays off */ }
  var FACE = 'Verdana,"DejaVu Sans",Tahoma,"Segoe UI",Arial,sans-serif';
  var MONO = 'ui-monospace,"DejaVu Sans Mono",Consolas,"Liberation Mono",monospace';
  var css =
    /* the button: royal navy, white lettering (over 7:1), green while on, a yellow focus ring */
    '.cwp-easier-bar{display:flex;justify-content:flex-end;box-sizing:border-box;width:100%;padding:6px 12px;margin:0;position:relative;z-index:2147483000}' +   /* above a scenario box or overlay that opens with the page, so it can be switched on to read it */
    '.cwp-easier-bar.cwp-float{position:fixed;top:8px;right:8px;width:auto;padding:0;z-index:2147483000}' +
    '#cwpEasierBtn{font:700 15px/1.2 ' + FACE + ';letter-spacing:0;word-spacing:0;color:#fff;background:#0b3a82;border:2px solid #0b3a82;border-radius:8px;padding:9px 14px;min-height:44px;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.35)}' +
    '#cwpEasierBtn:hover{background:#082a5e;border-color:#082a5e}' +
    '#cwpEasierBtn[aria-pressed="true"]{background:#14532d;border-color:#14532d}' +
    '#cwpEasierBtn[aria-pressed="true"]:hover{background:#0e3d21;border-color:#0e3d21}' +
    '#cwpEasierBtn:focus-visible{outline:3px solid #ffd60a;outline-offset:2px}' +
    /* on: a plainer face, wider letter, word and line spacing; headings, buttons and fields too; code and terminals stay monospace */
    'html.easier body{font-family:' + FACE + '!important;letter-spacing:.03em;word-spacing:.12em;line-height:1.7}' +
    'html.easier body :is(h1,h2,h3,h4,h5,h6,p,li,dd,dt,td,th,label,legend,caption,figcaption,summary,blockquote,a,button,input,select,textarea,option){font-family:' + FACE + '!important}' +
    'html.easier body :is(code,pre,kbd,samp,tt),html.easier body :is(code,pre,kbd,samp,tt) *{font-family:' + MONO + '!important;letter-spacing:0!important;word-spacing:0!important}' +
    'html.easier body :is(em,i,cite,dfn):not(:empty){font-style:normal}' +
    /* phones: button and field lettering at normal spacing, so a row of controls that fitted still fits */
    '@media (max-width:640px){html.easier body :is(button,select,input,label,option):not(#cwpEasierBtn){letter-spacing:normal!important;word-spacing:normal!important}}' +
    /* a page centred in one screen's height: if the larger text makes it taller than the screen, it starts at the top instead of
       spilling above it, where nothing can be scrolled to */
    'html.easier body.cwp-safe{justify-content:safe center!important;height:auto!important;min-height:100vh}' +
    /* a menu sized to its longest choice stays inside its box; the full choices still show when it opens */
    'html.easier body select{max-width:100%}';
  var st = document.createElement("style"); st.id = "cwp-easier-style"; st.textContent = css;
  (document.head || root).appendChild(st);

  /* on a narrow screen with Easier reading on, a row of items that no longer fits wraps onto a second line (not on a row meant to scroll
     sideways); turned off, those rows go back to how the page had them */
  function fitRows() {
    var w = document.querySelectorAll("[data-cwp-wrap]"); for (var i = 0; i < w.length; i++) { w[i].style.flexWrap = w[i].getAttribute("data-cwp-wrap"); w[i].removeAttribute("data-cwp-wrap"); }
    if (!root.classList.contains("easier") || !document.body || innerWidth > 700) return;
    for (var pass = 0; pass < 3; pass++) {
      var all = document.body.getElementsByTagName("*"), n = 0;
      for (var j = 0; j < all.length; j++) { var e = all[j], cs = getComputedStyle(e);
        if ((cs.display !== "flex" && cs.display !== "inline-flex") || cs.flexWrap !== "nowrap" || /column/.test(cs.flexDirection) || /auto|scroll/.test(cs.overflowX) || e.hasAttribute("data-cwp-wrap")) continue;
        if (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1) { e.setAttribute("data-cwp-wrap", e.style.flexWrap || ""); e.style.flexWrap = "wrap"; n++; } }
      if (!n) break;
    }
  }
  /* a box with a fixed size that hides what overflows: if it only overflows because Easier reading is on, it scrolls instead, so nothing
     (a Submit button, the end of a paragraph) is cut off out of reach. Measured both ways in one go, so nothing flashes; a box that
     already hides something with it off (a collapsed section, a slide) is left exactly as the page has it */
  /* does any word inside the box lie past its edge on that axis? */
  function cutText(box, ax) {
    var c = box.getBoundingClientRect(), w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), t, n = 0, rg = document.createRange();
    while ((t = w.nextNode()) && n++ < 4000) { if (!/\S/.test(t.textContent)) continue; rg.selectNodeContents(t); var rs = rg.getClientRects();
      for (var i = 0; i < rs.length; i++) { var b = rs[i]; if (b.width < 2 || b.height < 2) continue;
        if (ax === "x" ? (b.right > c.right + 1 || b.left < c.left - 1) : (b.bottom > c.bottom + 1 || b.top < c.top - 1)) return true; } }
    return false;
  }
  function freeBoxes() {
    var w = document.querySelectorAll("[data-cwp-ov]"); for (var i = 0; i < w.length; i++) { var o = w[i].getAttribute("data-cwp-ov").split("|"); w[i].style.overflowX = o[0]; w[i].style.overflowY = o[1]; w[i].removeAttribute("data-cwp-ov"); }
    if (!root.classList.contains("easier") || !document.body) return;
    var all = document.body.getElementsByTagName("*"), boxes = [];
    for (var j = 0; j < all.length; j++) { var cs = getComputedStyle(all[j]); if (/hidden|clip/.test(cs.overflowX + cs.overflowY)) boxes.push(all[j]); }
    if (!boxes.length) return;
    /* a box that cuts off more when on than when off (even one already cutting a little off) scrolls instead */
    root.classList.remove("easier"); var off = boxes.map(function (e) { return [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]; });
    root.classList.add("easier");
    /* and a box that was already cutting words off (a page fault from before) scrolls too while it is on, so no word is out of reach */
    boxes.forEach(function (e, k) { var cs = getComputedStyle(e), ox = e.scrollWidth - e.clientWidth, oy = e.scrollHeight - e.clientHeight,
      x = ox > 1 && (ox > off[k][0] + 1 || (off[k][0] > 1 && cutText(e, "x"))) && /hidden|clip/.test(cs.overflowX), y = oy > 1 && (oy > off[k][1] + 1 || (off[k][1] > 1 && cutText(e, "y"))) && /hidden|clip/.test(cs.overflowY);
      if (!x && !y) return; e.setAttribute("data-cwp-ov", e.style.overflowX + "|" + e.style.overflowY); if (x) e.style.overflowX = "auto"; if (y) e.style.overflowY = "auto"; });
  }
  function fitAll() { fitRows(); freeBoxes(); }
  var fitT; function refit() { clearTimeout(fitT); fitT = setTimeout(fitAll, 120); }
  /* a sim that fills in new content later (an email opened, a step shown): measured again */
  try { new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (!(t.id === "cwpEasierBtn" || (t.closest && t.closest(".cwp-easier-bar")))) { refit(); return; } } }).observe(document.documentElement, { childList: true, subtree: true, characterData: true }); } catch (e) {}
  window.addEventListener("resize", refit); window.addEventListener("load", fitAll);
  function paint(b) { var on = root.classList.contains("easier"); b.setAttribute("aria-pressed", String(on)); b.textContent = "Easier reading: " + (on ? "on" : "off"); b.title = on ? "Switch Easier reading off" : "Switch Easier reading on: a plainer font with more space between letters, words and lines"; }
  function addButton() {
    if (document.getElementById("cwpEasierBtn") || !document.body) return;
    var bar = document.createElement("div"); bar.className = "cwp-easier-bar";
    var b = document.createElement("button"); b.type = "button"; b.id = "cwpEasierBtn";
    bar.appendChild(b);
    /* a line at the top of a page in ordinary flow; fixed in the top corner where the page lays itself out as one flex or grid row */
    var cs = getComputedStyle(document.body), d = cs.display;
    var flow = d === "block" || d === "flow-root" || ((d === "flex" || d === "inline-flex") && /column/.test(cs.flexDirection));
    if (!flow) bar.className += " cwp-float";
    if ((d === "flex" || d === "inline-flex") && /column/.test(cs.flexDirection) && /center|space-around|space-evenly/.test(cs.justifyContent) && !/safe/.test(cs.justifyContent)) document.body.classList.add("cwp-safe");
    document.body.insertBefore(bar, document.body.firstChild);
    b.addEventListener("click", function () {
      var on = !root.classList.contains("easier"); root.classList.toggle("easier", on);
      try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) { /* storage off */ }
      paint(b); fitAll(); try { window.dispatchEvent(new Event("resize")); } catch (e) {}
    });
    paint(b); fitAll();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addButton); else addButton();
  /* turned on or off in another tab of the program: follow it */
  window.addEventListener("storage", function (e) { if (e.key !== KEY) return; root.classList.toggle("easier", e.newValue === "1"); var b = document.getElementById("cwpEasierBtn"); if (b) paint(b); fitAll(); });
})();
