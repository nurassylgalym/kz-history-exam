"use strict";
(() => {
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const strip = s => String(s).replace(/\*\*/g, "");
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
let lang = store.get("kz_lang", null) || ((navigator.language || "ru").startsWith("kk") ? "kk" : (navigator.language || "").startsWith("en") ? "en" : "ru");
if (!UI[lang]) lang = "ru";
const T = (k, v) => { let s = (UI[lang][k] ?? UI.ru[k] ?? k); if (v) for (const x in v) s = s.replace("{" + x + "}", v[x]); return s; };
const L = o => (o && (o[lang] || o.ru)) || "";
const fmtYear = y => y < 0 ? Math.abs(y) + " " + T("bc") : String(y);
const learned = () => new Set(store.get("kz_learned", []));
const resolve = id => ALIAS[id] || id;
const trFail = {};
const hasContent = id => !!(CONTENT[resolve(id)]);
let maps = [], timers = [];
const cleanup = () => { maps.forEach(m => { try { m.remove(); } catch (e) {} }); maps = []; timers.forEach(clearInterval); timers = []; };

/* ---------- карта ---------- */
const REFS = [
  {ll:[41.8,50.6], n:{ru:"Каспийское море",kk:"Каспий теңізі",en:"Caspian Sea"}},
  {ll:[45.0,59.8], n:{ru:"Аральское море",kk:"Арал теңізі",en:"Aral Sea"}},
  {ll:[46.3,74.5], n:{ru:"Балхаш",kk:"Балқаш",en:"Lake Balkhash"}},
  {ll:[42.45,77.3], n:{ru:"Иссык-Куль",kk:"Ыстықкөл",en:"Issyk-Kul"}},
  {ll:[43.6,34.0], n:{ru:"Чёрное море",kk:"Қара теңіз",en:"Black Sea"}}
];
const TILES = {light: "Canvas/World_Light_Gray_Base", dark: "Canvas/World_Dark_Gray_Base"};
const BORDERS_URL = "https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_110m_admin_0_countries.geojson";
let bordersData = null;
const loadBorders = () => bordersData || (bordersData = fetch(BORDERS_URL).then(r => r.json()).catch(() => null));
const ghost = ll => window.L.marker(ll, {icon: window.L.divIcon({className: "", iconSize: [0, 0]}), interactive: false});
const LABS = []; // подписи карты с приоритетом (меньше — важнее): перекрывающиеся скрываются, см. declutter
const label = (layer, text, cls, dir, off, prio = 2) => { LABS.push({l: layer, p: prio}); return layer.bindTooltip(text, {permanent: true, direction: dir, className: cls, offset: off || [0, 0], interactive: false}); };
function declutter(m) {
  for (let i = LABS.length; i--;) if (!LABS[i].l._map) LABS.splice(i, 1);
  const taken = [];
  LABS.filter(x => x.l._map === m).sort((a, b) => a.p - b.p).forEach(({l}) => {
    const e = l.getTooltip() && l.getTooltip().getElement(); if (!e) return;
    e.classList.remove("lh"); const r = e.getBoundingClientRect(); if (!r.width) return;
    taken.some(k => r.left < k.right + 3 && r.right > k.left - 3 && r.top < k.bottom + 1 && r.bottom > k.top - 1) ? e.classList.add("lh") : taken.push(r);
  });
}

/* Карта мира: светлая или тёмная подложка Esri, современные границы по кнопке, подписи на трёх языках. */
function mkMap(el, opts = {}) {
  if (!window.L) { el.innerHTML = `<p class="small muted" style="padding:16px">${esc(T("map_off"))}</p>`; return null; }
  const Lf = window.L, dark = document.documentElement.dataset.theme === "dark";
  const m = Lf.map(el, {minZoom: 2, maxZoom: 9, scrollWheelZoom: false, worldCopyJump: true, maxBounds: [[-75, -400], [88, 400]], maxBoundsViscosity: .7, ...(Lf.Browser.mobile ? {zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false} : {})})
    .setView(opts.center || [46, 66], opts.zoom || 3);
  Lf.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/${TILES[dark ? "dark" : "light"]}/MapServer/tile/{z}/{y}/{x}`, {attribution: "Tiles &copy; Esri"}).addTo(m);
  const modern = Lf.layerGroup();
  loadBorders().then(g => { if (g) Lf.geoJSON(g, {style: {color: dark ? "#8ea4b1" : "#7b8d98", weight: .8, dashArray: "3 4", fill: false}, interactive: false}).addTo(modern); });
  MODERN.forEach(c => label(ghost(c.ll).addTo(modern), esc(L(c.n)), "ctry", "center", null, 5));
  Lf.polygon(KZ_BORDER, {color: dark ? "#e3ecf0" : "#37474f", weight: 1.6, dashArray: "6 4", fill: false, interactive: false}).addTo(modern);
  REFS.forEach(r => label(ghost(r.ll).addTo(modern), esc(L(r.n)), "sea", "center", null, 6));
  const state = {modern: store.get("kz_borders", false)};
  const sync = () => { state.modern ? modern.addTo(m) : m.removeLayer(modern); el.dataset.z = m.getZoom(); };
  const Ctl = Lf.Control.extend({options: {position: "topright"}, onAdd() {
    const box = Lf.DomUtil.create("div", "mctl leaflet-bar");
    box.innerHTML = `<button type="button" class="tg" aria-label="${esc(T("borders"))}">☰</button><button type="button" data-a="world">${esc(T("world"))}</button><button type="button" data-a="focus">${esc(T("focus"))}</button><button type="button" data-a="borders" aria-pressed="${state.modern}">${esc(T("borders"))}</button>`;
    Lf.DomEvent.disableClickPropagation(box);
    box.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      if (b.classList.contains("tg")) return box.classList.toggle("open");
      if (b.dataset.a === "world") m.setView([35, 70], 2);
      else if (b.dataset.a === "focus") (opts.focus || (() => m.setView(opts.center || [46, 66], opts.zoom || 3)))();
      else { state.modern = !state.modern; store.set("kz_borders", state.modern); b.setAttribute("aria-pressed", state.modern); sync(); } });
    return box; }});
  new Ctl().addTo(m);
  let dt; m._dc = () => { clearTimeout(dt); dt = setTimeout(() => declutter(m), 40); };
  m.on("zoomend moveend layeradd", () => { el.dataset.z = m.getZoom(); m._dc(); });
  sync(); maps.push(m);
  setTimeout(() => m.invalidateSize(), 60);
  return m;
}
/* Область государства: полигон и подпись в центре. ctx — фоновое государство того времени. */
function drawArea(m, a, ctx = false) {
  const Lf = window.L, c = a.c;
  const p = Lf.polygon(a.pts, {color: c, weight: ctx ? 1.3 : 2, dashArray: ctx ? "5 4" : null, fillColor: c, fillOpacity: ctx ? .15 : .25, interactive: !ctx}).addTo(m);
  label(p, `<span style="color:${c}">${esc(L(a.n))}</span>`, ctx ? "ctip" : "atip", "center", null, ctx ? 3 : 0);
  return p;
}
function drawPlace(m, p, minor = false) {
  const Lf = window.L;
  const mk = Lf.circleMarker(p.ll, {radius: minor ? 3.5 : 6, color: "#0F2A3D", weight: 2, fillColor: "#E0A81C", fillOpacity: 1}).addTo(m);
  label(mk, esc(L(p.n)), "ptip" + (minor ? " minor" : ""), "right", [7, 0], minor ? 4 : 1);
  return mk;
}
const activeAt = (list, y) => list.filter(x => y >= x.y[0] && y <= x.y[1]);

/* ---------- шапка ---------- */
function chrome() {
  document.documentElement.lang = lang === "kk" ? "kk" : lang;
  $("#brand-t").textContent = T("brand");
  $("#made").innerHTML = T("made");
  document.title = T("brand");
  const h = location.hash || "#/";
  const items = [["#/", "nav_home"], ["#/notes", "nav_notes"], ["#/tests", "nav_tests"], ["#/exam", "nav_exam"], ["#/speed", "nav_speed"], ["#/profs", "nav_profs"], ["#/settings", "nav_settings"]];
  $("#nav").innerHTML = items.map(([href, k]) => {
    const base = href === "#/" ? h === "#/" || h === "#" || h === "" : h.startsWith(href) || (k === "nav_notes" && h.startsWith("#/note"));
    return `<a href="${href}" class="${base ? "on" : ""}">${esc(T(k))}</a>`;
  }).join("");
  $("#langs").innerHTML = LANGS.map(([c, n]) => `<button type="button" data-l="${c}" aria-pressed="${c === lang}">${n}</button>`).join("");
}
$("#langs").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; lang = b.dataset.l; store.set("kz_lang", lang); route(); });
$("#theme").addEventListener("click", () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; store.set("kz_theme", t); route(); });

/* ---------- главная: карта времени ---------- */
const ANCH = [-4000, -800, -200, 552, 1219, 1465, 1731, 1917, 1991, 2025];
const sliderToYear = v => { const i = Math.min(ANCH.length - 2, Math.floor(v / 100)); const f = (v - i * 100) / 100; return Math.round(ANCH[i] + (ANCH[i + 1] - ANCH[i]) * f); };
function eraOf(y) { let r = ERAS[0]; for (const e of ERAS) if (y >= e[0]) r = e; return r; }
function home(app) {
  app.innerHTML = `<div class="hero"><div class="hero-head"><h1>${esc(T("hero_title"))}</h1><p class="muted">${esc(T("hero_sub"))}</p></div>
  <div><div class="mapbox"><div class="map" id="hm"></div></div><div class="mapnote">${esc(T("approx"))}</div>
  <div class="slider"><div class="yr"><span id="yv"></span><span class="era" id="ev"></span></div>
  <input type="range" id="ys" min="0" max="${(ANCH.length - 1) * 100}" value="${store.get("kz_slider", 150)}" aria-label="${esc(T("year"))}">
  <div class="ticks">${[0, 2, 3, 5, 7, 9].map(i => `<span>${esc(fmtYear(ANCH[i]))}</span>`).join("")}</div></div></div>
  <aside class="side"><h3>${esc(T("on_map"))}</h3><label class="tgl"><input type="checkbox" id="bg"${store.get("kz_bg", true) ? " checked" : ""}> ${esc(T("bg_states"))}</label><ul class="chips" id="hl"></ul><h3>${esc(T("happening"))}</h3><ul class="qlist" id="hq"></ul></aside></div>`;
  const m = mkMap($("#hm")); const layer = m ? window.L.layerGroup().addTo(m) : null;
  const upd = () => {
    const v = +$("#ys").value; store.set("kz_slider", v); const y = sliderToYear(v);
    $("#yv").textContent = fmtYear(y); $("#ev").textContent = L(eraOf(y)[1]);
    const act = AREAS.filter(a => y >= a.y[0] && y <= a.y[1]);
    if (layer) {
      layer.clearLayers();
      if ($("#bg").checked) activeAt(WORLD, y).forEach(w => drawArea(layer, w, true));
      act.forEach(a => drawArea(layer, a));
      activeAt(CITIES, y).forEach(c => drawPlace(layer, c, c.r > 1));
      m._dc();
    }
    $("#hl").innerHTML = (act.length ? act.map(a => `<li><span class="sw" style="background:${a.c}"></span><a href="#/note/${a.q[0]}">${esc(L(a.n))}</a></li>`).join("") : `<li class="muted small">${esc(T("none_map"))}</li>`)
      + ($("#bg").checked ? activeAt(WORLD, y) : []).map(w => `<li class="muted"><span class="sw dash" style="border-color:${w.c};background:${w.c}33"></span>${esc(L(w.n))}</li>`).join("");
    const qs = QS.filter(q => y >= q.y[0] && y <= q.y[1] && q.id !== 5).slice(0, 14);
    $("#hq").innerHTML = qs.length ? qs.map(q => `<li><a href="#/note/${q.id}"><span class="qn">${q.id}</span><span>${esc(L(q.n))}${hasContent(q.id) ? '<i class="dot"></i>' : ""}</span></a></li>`).join("") : `<li class="muted small">${esc(T("none_q"))}</li>`;
  };
  $("#ys").addEventListener("input", upd); $("#bg").addEventListener("change", e => { store.set("kz_bg", e.target.checked); upd(); }); upd();
}

/* ---------- список конспектов ---------- */
function notes(app) {
  const ln = learned();
  app.innerHTML = `<h1>${esc(T("nav_notes"))}</h1><p class="muted">${esc(T("progress", {a: [...ln].filter(x => QBY[x]).length, b: QS.length}))}</p>` +
  TOPICS.map(tp => { const qs = QS.filter(q => q.topic === tp.id);
    return `<section class="topic"><h2>${tp.id}. ${esc(L(tp))}<span>${esc(T("q_count", {n: qs.length}))}</span></h2>` +
    qs.map(q => { const ok = hasContent(q.id);
      return `<a class="qrow ${ok ? "" : "off"}" href="#/note/${q.id}"><span class="qn">${q.id}</span><span class="t">${esc(L(q.n))}</span><span class="y">${q.y[1] - q.y[0] > 5000 ? "" : esc(fmtYear(q.y[0]) + (q.y[0] !== q.y[1] ? "–" + fmtYear(q.y[1]) : ""))}</span>${ok ? (ln.has(q.id) ? `<span class="tag done">${esc(T("tag_read"))}</span>` : `<span class="tag no">${esc(T("tag_unread"))}</span>`) : ""}</a>`; }).join("") + `</section>`; }).join("");
}

/* ---------- конспект ---------- */
function note(app, id) {
  const q = QBY[id]; if (!q) { location.hash = "#/notes"; return; }
  const cid = resolve(id), C = CONTENT[cid]; const ln = learned();
  let html = `<div class="crumbs"><a href="#/notes">${esc(T("back_notes"))}</a> / ${esc(L(TOPICS[q.topic - 1]))}</div><div class="note"><div class="body"><h1>${q.id}. ${esc(L(q.n))}</h1>`;
  let tr = null;
  if (!C) html += `<p class="warn">${esc(T("no_content"))}</p>`;
  else {
    tr = lang !== "ru" && !C[lang] ? XL.noteGet(lang, cid) : null; const c = C[lang] || tr || C.ru;
    if (id !== cid) html += `<p class="warn">${esc(T("same_as", {n: cid}))}</p>`;
    if (lang !== "ru" && !C[lang]) html += `<p class="warn" id="trs">${esc(T(tr ? "tr_ai" : trFail[lang + cid] ? "tr_fail" : "tr_wait"))}</p>`;
    const secs = [["time", "sec_time"], ["territory", "sec_territory"], ["economy", "sec_economy"], ["society", "sec_society"], ["politics", "sec_politics"]];
    const ul = a => `<ul>${a.map(x => `<li>${md(x)}</li>`).join("")}</ul>`;
    secs.forEach(([k, tk], i) => { html += `<section class="sec"><h2><span class="num">${i + 1}</span>${esc(T(tk))}</h2>${ul(c[k])}</section>`; });
    html += `<section class="sec"><h2><span class="num">6</span>${esc(T("sec_culture"))}</h2><h3>${esc(T("culture_mat"))}</h3>${ul(c.culture.mat)}<h3>${esc(T("culture_spi"))}</h3>${ul(c.culture.spi)}</section>`;
    const qd = QUICK.dates(c), qt = QUICK.terms(c), tbl = (h, a, b, rows) => `<div class="tw"><table><thead><tr><th>${esc(T(a))}</th><th>${esc(T(b))}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${md("**" + r[0] + "**")}</td><td>${md(r[1])}</td></tr>`).join("")}</tbody></table></div>`;
    if (qd.length > 2 || qt.length) html += `<details class="qt" open><summary>${esc(T("quick_h"))}</summary>${qd.length > 2 ? tbl("", "q_date", "q_event", qd) : ""}${qt.length ? tbl("", "q_term", "q_what", qt) : ""}</details>`;
    if (c.note) html += `<p class="warn"><b>${esc(T("disc"))}.</b> ${esc(c.note)}</p>`;
    html += `<div class="sum"><h3>${esc(T("summary"))}</h3><ol>${c.summary.map(x => `<li>${md(x)}</li>`).join("")}</ol></div>`;
    if (c.exam) html += `<div class="ex"><h3>${esc(T("exam_h"))}</h3>${c.exam.slice(0, -1).map(x => `<p>${md(x)}</p>`).join("")}<p class="tip">${md(c.exam[c.exam.length - 1])}</p></div>`;
  }
  const yrs = q.y[1] - q.y[0] > 5000 ? "" : fmtYear(q.y[0]) + (q.y[0] !== q.y[1] ? "–" + fmtYear(q.y[1]) : "");
  html += `<div class="acts"><button class="btn ${ln.has(id) ? "ghost" : ""}" id="lbtn">${esc(ln.has(id) ? T("unlearn") : T("learned"))}</button><a class="btn ghost" href="#/test/topic/${q.topic}">${esc(T("test_topic"))}</a>${C ? `<a class="btn ghost" href="#/exam/${id}">${esc(T("practice"))}</a>` : ""}</div></div>`;
  html += `<aside class="stick"><div class="mapbox"><div class="map sm" id="nm"></div></div><div class="mapnote">${esc(T("approx"))}</div><ul class="legend" id="lg"></ul></aside></div>`;
  app.innerHTML = html;
  const as = AREAS.filter(a => a.q.includes(cid) || a.q.includes(id)), ps = PLACES.filter(p => p.q.includes(cid) || p.q.includes(id));
  if (as.length || ps.length) {
    let focus = () => {};
    const m = mkMap($("#nm"), {focus: () => focus()}); if (m) {
      const Lf = window.L, g = Lf.featureGroup();
      const mid = Math.round((q.y[0] + q.y[1]) / 2), near = q.y[1] - q.y[0] <= 600;
      if (near) { activeAt(WORLD, mid).forEach(w => drawArea(m, w, true)); activeAt(CITIES, mid).filter(c => c.r === 1).forEach(c => drawPlace(m, c, true)); }
      as.forEach(a => g.addLayer(drawArea(m, a))); ps.forEach(p => g.addLayer(drawPlace(m, p)));
      focus = () => { try { m.fitBounds(g.getBounds().pad(.15), {maxZoom: 6}); } catch (e) {} };
      focus(); m._dc();
    }
    $("#lg").innerHTML = as.map(a => `<li><span class="sw" style="background:${a.c}"></span>${esc(L(a.n))} <span class="muted">${esc(fmtYear(a.y[0]))}–${esc(fmtYear(a.y[1]))}</span></li>`).join("") + ps.map(p => `<li><span class="sw" style="background:#E0A81C;border-radius:50%"></span>${esc(L(p.n))}</li>`).join("");
  } else { $("#nm").innerHTML = `<p class="small muted" style="padding:14px">${esc(T("none_map"))}</p>`; }
  if (C && lang !== "ru" && !C[lang] && !tr && !trFail[lang + cid]) {
    const want = lang, at = location.hash;
    XL.note(want, cid).catch(() => { trFail[want + cid] = 1; }).finally(() => { if (lang === want && location.hash === at) note(app, id); });
  }
  $("#lbtn").addEventListener("click", () => { const s = learned(); s.has(id) ? s.delete(id) : s.add(id); store.set("kz_learned", [...s]); note(app, id); });
}

/* ---------- тесты ---------- */
const tkey = t => t.q + "|" + t.t;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function testsList(app) {
  const wrong = store.get("kz_wrong", []);
  const cnt = tp => TESTS.filter(t => QBY[t.q] && QBY[t.q].topic === tp).length;
  app.innerHTML = `<h1>${esc(T("tests"))}</h1><p class="muted">${esc(T("tests_lead"))}</p><div class="cards">
  <a class="big" href="#/test/all"><h3>${esc(T("test_all"))}</h3><span class="muted">${esc(T("test_all_d", {n: TESTS.length}))}</span></a>
  ${wrong.length ? `<a href="#/test/wrong"><h3>${esc(T("test_wrong"))}</h3><span class="muted">${esc(T("test_wrong_d", {n: wrong.length}))}</span></a>` : ""}
  ${TOPICS.map(tp => { const n = cnt(tp.id); return n ? `<a href="#/test/topic/${tp.id}"><h3>${tp.id}. ${esc(L(tp))}</h3><span class="muted">${esc(T("test_topic_d", {n}))}</span></a>` : `<div style="padding:14px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);opacity:.5"><h3>${tp.id}. ${esc(L(tp))}</h3><span class="muted">${esc(T("no_bank"))}</span></div>`; }).join("")}</div>`;
}
const ctxLine = t => { const q = QBY[t.q]; if (!q) return ""; const y = q.y[1] - q.y[0] > 5000 ? "" : " (" + fmtYear(q.y[0]) + (q.y[0] !== q.y[1] ? "–" + fmtYear(q.y[1]) : "") + ")";
  return q.id + ". " + L(q.n) + y + (t.s ? " · " + T(t.s === "summary" ? "ctx_main" : t.s) : ""); };
function runTest(app, kind, arg) {
  let pool;
  if (kind === "topic") pool = TESTS.filter(t => QBY[t.q] && QBY[t.q].topic === +arg);
  else if (kind === "wrong") { const w = new Set(store.get("kz_wrong", [])); pool = TESTS.filter(t => w.has(tkey(t))); }
  else pool = TESTS;
  if (!pool.length) { app.innerHTML = `<h1>${esc(T("tests"))}</h1><p>${esc(T("empty_bank"))}</p><a class="btn ghost" href="#/tests">${esc(T("to_tests"))}</a>`; return; }
  const qs = shuffle(pool).map(t => { const idx = shuffle(t.o.map((_, i) => i)); return {t, idx, ans: idx.indexOf(t.a)}; });
  const V = x => { const v = (lang !== "ru" && XL.testGet(lang, x.t)) || x.t; return {t: v.t, e: v.e, opts: x.idx.map(k => v.o[k])}; };
  let i = 0, score = 0; const bad = [];
  const show = async () => {
    const x = qs[i];
    if (lang !== "ru" && !XL.testGet(lang, x.t)) {
      app.innerHTML = `<div class="qbox"><p class="muted">${esc(T("tr_wait"))}</p></div>`;
      const at = location.hash; await XL.ensure(lang, qs.slice(i, i + 12).map(q => q.t)).catch(() => {}); if (location.hash !== at) return;
    }
    if (lang !== "ru") XL.ensure(lang, qs.slice(i + 1, i + 25).map(q => q.t)).catch(() => {});
    const v = V(x);
    app.innerHTML = `<div class="qbox"><div class="muted small">${esc(T("q_of", {n: i + 1, m: qs.length}))}</div><div class="bar"><i style="width:${i / qs.length * 100}%"></i></div>
    <div class="ctx">${esc(ctxLine(x.t))}</div><h2>${esc(v.t)}</h2><div class="opts">${v.opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join("")}</div><div id="fb"></div></div>`;
    app.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.k, ok = k === x.ans;
      app.querySelectorAll(".opt").forEach((o, j) => { o.disabled = true; if (j === x.ans) o.classList.add("ok"); else if (j === k) o.classList.add("bad"); });
      const w = new Set(store.get("kz_wrong", []));
      if (ok) { score++; w.delete(tkey(x.t)); } else { bad.push(x); w.add(tkey(x.t)); }
      store.set("kz_wrong", [...w]);
      $("#fb").innerHTML = `<div class="fb ${ok ? "" : "bad"}"><b>${esc(ok ? T("correct") : T("wrong"))}.</b> ${esc(v.e)} <a href="#/note/${x.t.q}">${x.t.q}</a></div><button class="btn" id="nx">${esc(i + 1 < qs.length ? T("next") : T("finish"))}</button>`;
      $("#nx").addEventListener("click", () => { i++; i < qs.length ? show() : done(); }); $("#nx").focus();
    }));
  };
  const done = () => {
    const p = Math.round(score / qs.length * 100);
    app.innerHTML = `<div class="qbox"><h1>${esc(T("result"))}</h1><div class="res">${score} / ${qs.length} · ${p}%</div>
    ${bad.length ? `<h3>${esc(T("wrong_list"))}</h3>` + bad.map(x => { const v = V(x); return `<div class="fb bad"><b>${esc(v.t)}</b><br>${esc(T("right_ans"))}: ${esc(v.opts[x.ans])}. ${esc(v.e)} <a href="#/note/${x.t.q}">${x.t.q}</a></div>`; }).join("") : `<p>${esc(T("all_right"))}</p>`}
    <div class="row"><a class="btn" href="javascript:location.reload()">${esc(T("retry"))}</a><a class="btn ghost" href="#/tests">${esc(T("to_tests"))}</a></div></div>`;
  };
  show();
}

/* ---------- проверка ответов: Gemini через Worker и офлайн-запас ---------- */
const proxy = () => (window.KZ_PROXY || "").replace(/\/$/, "");
async function ask(path, body) {
  const r = await fetch(proxy() + path, {method: body ? "POST" : "GET", headers: body ? {"Content-Type": "application/json"} : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(55000)});
  if (!r.ok) throw Object.assign(new Error("HTTP " + r.status), {status: r.status});
  return r.json();
}
const SKEYS = ["time", "territory", "economy", "society", "politics", "culture"];
function refText(id) {
  const C = CONTENT[resolve(id)]; if (!C) return "";
  const c = C.ru, f = a => a.map(x => "- " + strip(x)).join("\n");
  return `1) Историческое время\n${f(c.time)}\n2) Территория\n${f(c.territory)}\n3) Хозяйство\n${f(c.economy)}\n4) Социальная структура\n${f(c.society)}\n5) Политика\n${f(c.politics)}\n6) Культура\n${f(c.culture.mat.concat(c.culture.spi))}`;
}
async function gradeAI(q, answer) {
  const j = await ask("", {qid: q.id, question: L(q.n), answer, ref: refText(q.id), lang});
  const pct = Math.round(SKEYS.reduce((s, k) => s + j.secs[k], 0) / 60 * 100);
  return {mode: "ai", model: j.model, secs: j.secs, pct, covered: j.covered, missing: j.missing, errors: j.errors, advice: j.advice};
}
const norm = s => String(s).toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-яәғқңөұүһі0-9\s]/g, " ");
function factHit(fact, ans, words) {
  const toks = norm(fact).split(/\s+/).filter(w => /\d/.test(w) || w.length >= 4);
  if (!toks.length) return null;
  let hit = 0; toks.forEach(w => { if (/\d/.test(w)) { if (ans.includes(w)) hit++; } else { const st = w.slice(0, 5); if (words.some(x => x.startsWith(st))) hit++; } });
  return hit / toks.length >= .6;
}
function gradeOffline(q, answer) {
  const C = CONTENT[resolve(q.id)]; if (!C) return null;
  const c = C.ru, ans = norm(answer), words = ans.split(/\s+/);
  const facts = k => (k === "culture" ? c.culture.mat.concat(c.culture.spi) : c[k]).flatMap(x => (x.match(/\*\*(.+?)\*\*/g) || []).map(b => b.slice(2, -2)));
  const secs = {}, covered = [], missing = [];
  SKEYS.forEach(k => { const f = facts(k); let h = 0, n = 0; f.forEach(x => { const r = factHit(x, ans, words); if (r === null) return; n++; if (r) { h++; covered.push(x); } else missing.push(x); });
    secs[k] = n ? Math.round(Math.min(1, h / Math.max(3, n * .6)) * 10) : 0; });
  const pct = Math.round(SKEYS.reduce((s, k) => s + secs[k], 0) / 60 * 100);
  return {mode: "off", secs, pct, covered: covered.slice(0, 12), missing: missing.slice(0, 10), errors: [], advice: answer.trim().split(/\s+/).length < 120 ? "Ответ короткий: на экзамене нужен развёрнутый ответ по всем шести пунктам." : ""};
}
async function grade(q, answer) {
  const fail = warn => ({mode: "fail", warn, secs: {}, pct: 0, covered: [], missing: [], errors: [], advice: ""});
  if (!proxy()) return gradeOffline(q, answer) || fail(T("need_key"));
  const short = answer.trim().length < 20;
  try { if (short) throw {status: 400}; return await gradeAI(q, answer); }
  catch (e) {
    const r = gradeOffline(q, answer), m = short ? "err_short" : e.status === 403 ? "err_key" : e.status === 429 ? "err_rate" : e.status >= 500 ? "err_busy" : "err_net";
    if (!r) return fail(T(m));
    r.warn = T(m); return r;
  }
}

/* ---------- экзамен ---------- */
function exam(app, only) {
  const pool = ids => ids.filter(id => id !== 5 || !hasContent(3));
  const ready = QS.filter(q => hasContent(q.id)).map(q => q.id);
  if (!only) {
    app.innerHTML = `<div class="exam"><h1>${esc(T("exam"))}</h1><p class="muted">${esc(T("exam_lead"))}</p>
    <p class="small">${esc(T("plan_hint"))}</p>
    <details class="tips"><summary>${esc(T("tips_h"))}</summary><p>${esc(T("tips_t"))}</p></details>
    <label class="switch"><input type="checkbox" id="pl" ${store.get("kz_pool", true) ? "checked" : ""}> ${esc(T("exam_pool"))} <span class="muted small">(${esc(T("exam_ready", {a: ready.length, b: QS.length}))})</span></label>
    <label class="switch"><input type="checkbox" id="tm" ${store.get("kz_timer", false) ? "checked" : ""}> ${esc(T("exam_timer"))}</label>
    <p class="small muted">${esc(proxy() ? T("exam_check_ai") : T("exam_check_off"))} <a href="#/settings">${esc(T("nav_settings"))}</a></p>
    <button class="btn" id="go">${esc(T("exam_start"))}</button></div>`;
    $("#go").addEventListener("click", () => { store.set("kz_pool", $("#pl").checked); store.set("kz_timer", $("#tm").checked);
      let ids = $("#pl").checked ? ready.slice() : QS.map(q => q.id);
      ids = ids.filter(id => id !== 5); if (!ids.length) ids = QS.map(q => q.id);
      ticket(app, shuffle(ids).slice(0, 3), $("#tm").checked); });
  } else ticket(app, [only], false);
}
function ticket(app, ids, timer) {
  let html = `<div class="exam"><h1>${esc(T("ticket"))}${timer ? `<span class="timer" id="tmr"></span>` : ""}</h1><p class="small muted">${esc(T("plan_hint"))}</p>`;
  ids.forEach((id, n) => { html += `<div class="tk"><h2>${n + 1}. ${esc(L(QBY[id].n))}</h2><textarea id="a${n}" placeholder="${esc(T("your_answer"))}"></textarea><div class="small muted" id="w${n}">0 ${esc(T("words"))}</div></div>`; });
  html += `<div class="row"><button class="btn" id="sub">${esc(T("submit"))}</button><a class="btn ghost" href="#/exam">${esc(T("new_ticket"))}</a></div><div id="out"></div></div>`;
  app.innerHTML = html;
  ids.forEach((_, n) => $("#a" + n).addEventListener("input", e => { $("#w" + n).textContent = (e.target.value.trim() ? e.target.value.trim().split(/\s+/).length : 0) + " " + T("words"); }));
  if (timer) { const end = Date.now() + 3 * 3600e3; const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); const t = $("#tmr"); if (!t) return; t.textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; if (!s) { t.textContent = T("time_up"); submit(); } }; tick(); timers.push(setInterval(tick, 1000)); }
  let busy = false;
  async function submit() {
    if (busy) return; busy = true; const btn = $("#sub"); btn.disabled = true; btn.textContent = T("checking");
    const res = await Promise.all(ids.map((id, n) => { const a = $("#a" + n).value.trim(); return a ? grade(QBY[id], a) : Promise.resolve({mode: "fail", warn: T("empty_ans"), secs: {}, pct: 0, covered: [], missing: [], errors: [], advice: ""}); }));
    const avg = Math.round(res.reduce((s, r) => s + r.pct, 0) / res.length);
    let out = `<div class="grade"><div class="sc">${avg}%</div><div>${esc(T("of40", {n: Math.round(avg * .4)}))}</div></div>`;
    res.forEach((r, n) => {
      const id = ids[n];
      out += `<div class="grade"><h3>${n + 1}. ${esc(L(QBY[id].n))}</h3>${r.warn ? `<p class="fb bad">${esc(r.warn)}</p>` : ""}`;
      if (r.mode !== "fail") {
        out += `<div class="sc">${r.pct}%</div><table>${SKEYS.map(k => `<tr><td>${esc(T("sec_" + k))}</td><td>${r.secs[k]} / 10</td></tr>`).join("")}</table>`;
        const lst = (h, a) => a.length ? `<h3>${esc(T(h))}</h3><ul>${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
        out += `<div class="cols"><div>${lst("covered", r.covered)}</div><div>${lst("missing", r.missing)}</div></div>${lst("errors", r.errors)}`;
        if (r.advice) out += `<p><b>${esc(T("advice"))}.</b> ${esc(r.advice)}</p>`;
        if (r.mode === "off") out += `<p class="small muted">${esc(T("offline_note"))}</p>`;
        else if (!hasContent(id)) out += `<p class="small muted">${esc(T("no_ref"))}</p>`;
      }
      if (hasContent(id)) out += `<a href="#/note/${id}">${esc(T("open_ref"))}</a>`;
      out += `</div>`;
    });
    $("#out").innerHTML = out; btn.disabled = false; btn.textContent = T("submit"); busy = false; $("#out").scrollIntoView({behavior: "smooth"});
  }
  $("#sub").addEventListener("click", submit);
}

/* ---------- настройки ---------- */
function settings(app) {
  app.innerHTML = `<div class="exam"><h1>${esc(T("settings"))}</h1><h2>${esc(T("ai_h"))}</h2><p class="muted small">${esc(T("ai_d"))}</p>
  <div class="row"><button class="btn ghost" id="ck">${esc(T("ai_check"))}</button></div><p id="st" class="small">${esc(proxy() ? "" : T("ai_off"))}</p>
  <h2>${esc(T("author_h"))}</h2><p class="author">${esc(T("author_t"))}</p>
  <h2>${esc(T("reset"))}</h2><button class="btn ghost" id="rs">${esc(T("reset"))}</button></div>`;
  const say = s => $("#st").textContent = s;
  $("#rs").addEventListener("click", () => { store.del("kz_learned"); store.del("kz_wrong"); say(T("reset_ok")); });
  $("#ck").addEventListener("click", async () => {
    if (!proxy()) return say(T("ai_off"));
    try { say(T("ai_ok", {m: (await ask("/health")).model})); } catch (e) { say(T("ai_fail")); }
  });
}

/* ---------- спидран: самое главное по каждому вопросу ---------- */
function speed(app) {
  const done = new Set(), pickN = (a, n) => a.length <= n ? a : Array.from({length: n}, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))]);
  const yr = q => q.y[1] - q.y[0] > 5000 ? "" : ` (${fmtYear(q.y[0])}${q.y[0] !== q.y[1] ? "–" + fmtYear(q.y[1]) : ""})`;
  app.innerHTML = `<h1>${esc(T("speed_h"))}</h1><p class="muted">${esc(T("speed_lead"))}</p>` + TOPICS.map(tp => {
    const items = QS.filter(q => q.topic === tp.id).map(q => {
      const cid = resolve(q.id), C = CONTENT[cid]; if (!C || done.has(cid)) return "";
      done.add(cid); const c = C[lang] || (lang !== "ru" && XL.noteGet(lang, cid)) || C.ru;
      const same = QS.filter(x => x.id !== q.id && resolve(x.id) === cid).map(x => x.id);
      const dates = pickN(QUICK.dates(c), 6).map(([d, e]) => `<li><b>${esc(d)}</b> — ${md(clip(e, 110))}</li>`).join("");
      return `<div class="sp"><h3><a href="#/note/${q.id}">${q.id}${same.length ? ", " + same.join(", ") : ""}. ${esc(L(q.n))}${esc(yr(q))}</a></h3>
        <p>${md(clip(c.summary[0], 230))}</p>${dates ? `<ul>${dates}</ul>` : ""}<p class="sp-end"><b>${esc(T("speed_end"))}:</b> ${md(clip(c.summary[c.summary.length - 1].replace(/^(\*\*)?(Итог|Вывод|Қорытынды|In short|Conclusion|Overall)(\*\*)?:\s*/i, ""), 200))}</p></div>`;
    }).join("");
    return `<details class="sp-t" open><summary><h2>${tp.id}. ${esc(L(tp))}</h2></summary>${items}</details>`;
  }).join("");
}

/* ---------- вопросы от разных профессоров ---------- */
function profs(app) {
  app.innerHTML = `<h1>${esc(T("profs_h"))}</h1><p class="muted">${esc(T("profs_note"))}</p><section class="topic">` +
    PROFS.map(([n, ru, kk, en, ids]) => { const t = L({ru, kk, en}), ok = ids.filter(hasContent);
      return `<div class="qrow" style="flex-wrap:wrap"><span class="qn">${n}</span><span class="t">${esc(t)}</span>${ok.map(i => `<a class="btn ghost" style="padding:2px 9px;font-size:.8rem" href="#/note/${i}">${i}</a>`).join("")}</div>`; }).join("") + "</section>";
}

/* ---------- маршрутизатор ---------- */
function route() {
  cleanup(); chrome();
  const app = $("#app"), h = (location.hash || "#/").replace(/^#\/?/, ""), p = h.split("/");
  window.scrollTo(0, 0);
  if (!h) home(app);
  else if (p[0] === "notes") notes(app);
  else if (p[0] === "note") note(app, +p[1]);
  else if (p[0] === "tests") testsList(app);
  else if (p[0] === "test") runTest(app, p[1], p[2]);
  else if (p[0] === "exam") exam(app, p[1] ? +p[1] : null);
  else if (p[0] === "speed") speed(app);
  else if (p[0] === "profs") profs(app);
  else if (p[0] === "settings") settings(app);
  else home(app);
}
window.addEventListener("hashchange", route);
route();
})();
