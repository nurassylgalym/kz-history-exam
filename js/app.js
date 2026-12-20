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
function mkMap(el, opts = {}) {
  if (!window.L) { el.innerHTML = `<p class="small muted" style="padding:16px">${esc(T("map_off"))}</p>`; return null; }
  const Lf = window.L;
  const dark = document.documentElement.dataset.theme === "dark";
  const m = Lf.map(el, {zoomControl: true, scrollWheelZoom: false, attributionControl: true, worldCopyJump: false}).setView([47, 68], 4);
  Lf.tileLayer(`https://{s}.basemaps.cartocdn.com/${dark ? "dark" : "light"}_nolabels/{z}/{x}/{y}{r}.png`, {maxZoom: 8, minZoom: 3,
    attribution: '&copy; OpenStreetMap, &copy; CARTO'}).addTo(m);
  Lf.polygon(KZ_BORDER, {color: dark ? "#cfd8dc" : "#37474f", weight: 1.2, dashArray: "5 5", fill: false, interactive: false}).addTo(m);
  REFS.forEach(r => Lf.marker(r.ll, {interactive: false, icon: Lf.divIcon({className: "", html: `<span style="font:italic 11px var(--f-body);color:${dark ? "#9fb7c4" : "#4a6a7a"};white-space:nowrap">${esc(L(r.n))}</span>`, iconSize: [0, 0]})}).addTo(m));
  maps.push(m);
  setTimeout(() => m.invalidateSize(), 60);
  return m;
}
function drawArea(m, a, labelled = true) {
  const Lf = window.L;
  const p = Lf.polygon(a.pts, {color: a.c, weight: 2, fillColor: a.c, fillOpacity: .25}).addTo(m);
  if (labelled) p.bindTooltip(esc(L(a.n)), {sticky: true});
  return p;
}
function drawPlace(m, p) {
  const Lf = window.L;
  const mk = Lf.circleMarker(p.ll, {radius: 6, color: "#0F2A3D", weight: 2, fillColor: "#E0A81C", fillOpacity: 1}).addTo(m);
  mk.bindTooltip(esc(L(p.n)), {direction: "top"});
  return mk;
}

/* ---------- шапка ---------- */
function chrome() {
  document.documentElement.lang = lang === "kk" ? "kk" : lang;
  $("#brand-t").textContent = T("brand");
  $("#made").innerHTML = T("made");
  document.title = T("brand");
  const h = location.hash || "#/";
  const items = [["#/", "nav_home"], ["#/notes", "nav_notes"], ["#/tests", "nav_tests"], ["#/exam", "nav_exam"], ["#/settings", "nav_settings"]];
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
  <aside class="side"><h3>${esc(T("on_map"))}</h3><ul class="chips" id="hl"></ul><h3>${esc(T("happening"))}</h3><ul class="qlist" id="hq"></ul></aside></div>`;
  const m = mkMap($("#hm")); const layer = m ? window.L.layerGroup().addTo(m) : null;
  const upd = () => {
    const v = +$("#ys").value; store.set("kz_slider", v); const y = sliderToYear(v);
    $("#yv").textContent = fmtYear(y); $("#ev").textContent = L(eraOf(y)[1]);
    const act = AREAS.filter(a => y >= a.y[0] && y <= a.y[1]);
    if (layer) { layer.clearLayers(); act.forEach(a => drawArea(layer, a)); }
    $("#hl").innerHTML = act.length ? act.map(a => `<li><span class="sw" style="background:${a.c}"></span><a href="#/note/${a.q[0]}">${esc(L(a.n))}</a></li>`).join("") : `<li class="muted small">${esc(T("none_map"))}</li>`;
    const qs = QS.filter(q => y >= q.y[0] && y <= q.y[1] && q.id !== 5).slice(0, 14);
    $("#hq").innerHTML = qs.length ? qs.map(q => `<li><a href="#/note/${q.id}"><span class="qn">${q.id}</span><span>${esc(L(q.n))}${hasContent(q.id) ? '<i class="dot"></i>' : ""}</span></a></li>`).join("") : `<li class="muted small">${esc(T("none_q"))}</li>`;
  };
  $("#ys").addEventListener("input", upd); upd();
}

/* ---------- список конспектов ---------- */
function notes(app) {
  const ln = learned(); const ready = QS.filter(q => hasContent(q.id)).length;
  app.innerHTML = `<h1>${esc(T("nav_notes"))}</h1><p class="muted">${esc(T("progress", {a: [...ln].filter(x => QBY[x]).length, b: QS.length}))} · ${esc(T("ready"))}: ${ready}</p>` +
  TOPICS.map(tp => { const qs = QS.filter(q => q.topic === tp.id);
    return `<section class="topic"><h2>${tp.id}. ${esc(L(tp))}<span>${esc(T("q_count", {n: qs.length}))}</span></h2>` +
    qs.map(q => { const ok = hasContent(q.id);
      return `<a class="qrow ${ok ? "" : "off"}" href="#/note/${q.id}"><span class="qn">${q.id}</span><span class="t">${esc(L(q.n))}</span><span class="y">${q.y[1] - q.y[0] > 5000 ? "" : esc(fmtYear(q.y[0]) + (q.y[0] !== q.y[1] ? "–" + fmtYear(q.y[1]) : ""))}</span>${ln.has(q.id) ? `<span class="tag done">${esc(T("learned"))}</span>` : ok ? `<span class="tag">${esc(T("ready"))}</span>` : ""}</a>`; }).join("") + `</section>`; }).join("");
}

/* ---------- конспект ---------- */
function note(app, id) {
  const q = QBY[id]; if (!q) { location.hash = "#/notes"; return; }
  const cid = resolve(id), C = CONTENT[cid]; const ln = learned();
  let html = `<div class="crumbs"><a href="#/notes">${esc(T("back_notes"))}</a> / ${esc(L(TOPICS[q.topic - 1]))}</div><div class="note"><div class="body"><h1>${q.id}. ${esc(L(q.n))}</h1>`;
  if (!C) html += `<p class="warn">${esc(T("no_content"))}</p>`;
  else {
    const c = C[lang] || C.ru; const fb = !C[lang];
    if (id !== cid) html += `<p class="warn">${esc(T("same_as", {n: cid}))}</p>`;
    if (fb) html += `<p class="warn">${esc(T("fallback"))}</p>`;
    const secs = [["time", "sec_time"], ["territory", "sec_territory"], ["economy", "sec_economy"], ["society", "sec_society"], ["politics", "sec_politics"]];
    const ul = a => `<ul>${a.map(x => `<li>${md(x)}</li>`).join("")}</ul>`;
    secs.forEach(([k, tk], i) => { html += `<section class="sec"><h2><span class="num">${i + 1}</span>${esc(T(tk))}</h2>${ul(c[k])}</section>`; });
    html += `<section class="sec"><h2><span class="num">6</span>${esc(T("sec_culture"))}</h2><h3>${esc(T("culture_mat"))}</h3>${ul(c.culture.mat)}<h3>${esc(T("culture_spi"))}</h3>${ul(c.culture.spi)}</section>`;
    if (c.note) html += `<p class="warn"><b>${esc(T("disc"))}.</b> ${esc(c.note)}</p>`;
    html += `<div class="sum"><h3>${esc(T("summary"))}</h3><ol>${c.summary.map(x => `<li>${md(x)}</li>`).join("")}</ol></div>`;
  }
  const yrs = q.y[1] - q.y[0] > 5000 ? "" : fmtYear(q.y[0]) + (q.y[0] !== q.y[1] ? "–" + fmtYear(q.y[1]) : "");
  html += `<div class="acts"><button class="btn ${ln.has(id) ? "ghost" : ""}" id="lbtn">${esc(ln.has(id) ? T("unlearn") : T("learned"))}</button><a class="btn ghost" href="#/test/topic/${q.topic}">${esc(T("test_topic"))}</a>${C ? `<a class="btn ghost" href="#/exam/${id}">${esc(T("practice"))}</a>` : ""}</div></div>`;
  html += `<aside class="stick"><div class="mapbox"><div class="map sm" id="nm"></div></div><div class="mapnote">${esc(T("approx"))}</div><ul class="legend" id="lg"></ul></aside></div>`;
  app.innerHTML = html;
  const as = AREAS.filter(a => a.q.includes(cid) || a.q.includes(id)), ps = PLACES.filter(p => p.q.includes(cid) || p.q.includes(id));
  if (as.length || ps.length) {
    const m = mkMap($("#nm")); if (m) {
      const Lf = window.L, g = Lf.featureGroup();
      as.forEach(a => g.addLayer(drawArea(m, a))); ps.forEach(p => g.addLayer(drawPlace(m, p)));
      try { m.fitBounds(g.getBounds().pad(.15), {maxZoom: 6}); } catch (e) {}
    }
    $("#lg").innerHTML = as.map(a => `<li><span class="sw" style="background:${a.c}"></span>${esc(L(a.n))} <span class="muted">${esc(fmtYear(a.y[0]))}–${esc(fmtYear(a.y[1]))}</span></li>`).join("") + ps.map(p => `<li><span class="sw" style="background:#E0A81C;border-radius:50%"></span>${esc(L(p.n))}</li>`).join("");
  } else { $("#nm").innerHTML = `<p class="small muted" style="padding:14px">${esc(T("none_map"))}</p>`; }
  $("#lbtn").addEventListener("click", () => { const s = learned(); s.has(id) ? s.delete(id) : s.add(id); store.set("kz_learned", [...s]); note(app, id); });
}

/* ---------- тесты ---------- */
const tkey = t => t.q + "|" + t.t;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function testsList(app) {
  const wrong = store.get("kz_wrong", []);
  const cnt = tp => TESTS.filter(t => QBY[t.q] && QBY[t.q].topic === tp).length;
  app.innerHTML = `<h1>${esc(T("tests"))}</h1><p class="muted">${esc(T("tests_lead"))}</p><div class="cards">
  <a class="big" href="#/test/all"><h3>${esc(T("test_all"))}</h3><span class="muted">${esc(T("test_all_d"))}</span></a>
  ${wrong.length ? `<a href="#/test/wrong"><h3>${esc(T("test_wrong"))}</h3><span class="muted">${esc(T("test_wrong_d", {n: wrong.length}))}</span></a>` : ""}
  ${TOPICS.map(tp => { const n = cnt(tp.id); return n ? `<a href="#/test/topic/${tp.id}"><h3>${tp.id}. ${esc(L(tp))}</h3><span class="muted">${esc(T("test_topic_d", {n}))}</span></a>` : `<div style="padding:14px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);opacity:.5"><h3>${tp.id}. ${esc(L(tp))}</h3><span class="muted">${esc(T("no_bank"))}</span></div>`; }).join("")}</div>`;
}
function runTest(app, kind, arg) {
  let pool;
  if (kind === "topic") pool = TESTS.filter(t => QBY[t.q] && QBY[t.q].topic === +arg);
  else if (kind === "wrong") { const w = new Set(store.get("kz_wrong", [])); pool = TESTS.filter(t => w.has(tkey(t))); }
  else pool = shuffle(TESTS).slice(0, 20);
  if (!pool.length) { app.innerHTML = `<h1>${esc(T("tests"))}</h1><p>${esc(T("empty_bank"))}</p><a class="btn ghost" href="#/tests">${esc(T("to_tests"))}</a>`; return; }
  const qs = shuffle(pool).map(t => { const idx = shuffle(t.o.map((_, i) => i)); return {t, opts: idx.map(i => t.o[i]), ans: idx.indexOf(t.a)}; });
  let i = 0, score = 0; const bad = [];
  const show = () => {
    const x = qs[i];
    app.innerHTML = `<div class="qbox"><div class="muted small">${esc(T("q_of", {n: i + 1, m: qs.length}))}</div><div class="bar"><i style="width:${i / qs.length * 100}%"></i></div>
    <h2>${esc(x.t.t)}</h2><div class="opts">${x.opts.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join("")}</div><div id="fb"></div></div>`;
    app.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.k, ok = k === x.ans;
      app.querySelectorAll(".opt").forEach((o, j) => { o.disabled = true; if (j === x.ans) o.classList.add("ok"); else if (j === k) o.classList.add("bad"); });
      const w = new Set(store.get("kz_wrong", []));
      if (ok) { score++; w.delete(tkey(x.t)); } else { bad.push(x); w.add(tkey(x.t)); }
      store.set("kz_wrong", [...w]);
      $("#fb").innerHTML = `<div class="fb ${ok ? "" : "bad"}"><b>${esc(ok ? T("correct") : T("wrong"))}.</b> ${esc(x.t.e)} <a href="#/note/${x.t.q}">${x.t.q}</a></div><button class="btn" id="nx">${esc(i + 1 < qs.length ? T("next") : T("finish"))}</button>`;
      $("#nx").addEventListener("click", () => { i++; i < qs.length ? show() : done(); }); $("#nx").focus();
    }));
  };
  const done = () => {
    const p = Math.round(score / qs.length * 100);
    app.innerHTML = `<div class="qbox"><h1>${esc(T("result"))}</h1><div class="res">${score} / ${qs.length} · ${p}%</div>
    ${bad.length ? `<h3>${esc(T("wrong_list"))}</h3>` + bad.map(x => `<div class="fb bad"><b>${esc(x.t.t)}</b><br>${esc(T("right_ans"))}: ${esc(x.opts[x.ans])}. ${esc(x.t.e)} <a href="#/note/${x.t.q}">${x.t.q}</a></div>`).join("") : `<p>${esc(T("all_right"))}</p>`}
    <div class="row"><a class="btn" href="javascript:location.reload()">${esc(T("retry"))}</a><a class="btn ghost" href="#/tests">${esc(T("to_tests"))}</a></div></div>`;
  };
  show();
}

/* ---------- Gemini и проверка ---------- */
const GURL = "https://generativelanguage.googleapis.com/v1beta/";
const getKey = () => store.get("kz_gkey", "");
async function gFetch(path, key, body) {
  const r = await fetch(GURL + path, {method: body ? "POST" : "GET", headers: {"x-goog-api-key": key, ...(body ? {"Content-Type": "application/json"} : {})}, body: body ? JSON.stringify(body) : undefined});
  if (!r.ok) { const e = new Error("HTTP " + r.status); e.status = r.status; throw e; }
  return r.json();
}
async function pickModel(key, force) {
  const saved = store.get("kz_model", "auto");
  if (saved && saved !== "auto") return saved;
  const c = store.get("kz_model_auto", null);
  if (c && !force && Date.now() - c.t < 864e5) return c.m;
  try {
    const d = await gFetch("models?pageSize=200", key);
    const best = (d.models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map(m => m.name.replace("models/", "")).filter(n => /^gemini-\d+(\.\d+)?-flash$/.test(n))
      .sort((a, b) => parseFloat(b.match(/gemini-([\d.]+)/)[1]) - parseFloat(a.match(/gemini-([\d.]+)/)[1]))[0];
    const m = best || "gemini-3.8-flash"; store.set("kz_model_auto", {m, t: Date.now()}); return m;
  } catch (e) { if (e.status === 400 || e.status === 403) throw e; return "gemini-3.8-flash"; }
}
const SKEYS = ["time", "territory", "economy", "society", "politics", "culture"];
function refText(id) {
  const C = CONTENT[resolve(id)]; if (!C) return "";
  const c = C.ru, f = a => a.map(x => "- " + strip(x)).join("\n");
  return `1) Историческое время\n${f(c.time)}\n2) Территория\n${f(c.territory)}\n3) Хозяйство\n${f(c.economy)}\n4) Социальная структура\n${f(c.society)}\n5) Политика\n${f(c.politics)}\n6) Культура\n${f(c.culture.mat.concat(c.culture.spi))}`;
}
async function gradeGemini(q, answer) {
  const key = getKey(); const model = await pickModel(key);
  const ref = refText(q.id);
  const prompt = `Ты строгий, но справедливый экзаменатор по истории Казахстана (вуз). Оцени письменный ответ студента на вопрос экзамена. Ответ должен следовать шести пунктам: 1 историческое время, 2 территория, 3 хозяйство, 4 социальная структура, 5 внутренняя и внешняя политика, 6 духовная и материальная культура.
Вопрос ${q.id}: ${L(q.n)}
${ref ? "Эталонный конспект (проверь фактическую точность по нему; допустимы другие верные факты, даты в учебниках могут расходиться на 1–2 года):\n" + ref : "Эталона нет: оценивай по своим знаниям, при сомнении в факте пиши, что он требует проверки."}
Ответ студента (может быть на русском, казахском или английском):
"""${answer.slice(0, 12000)}"""
Верни только JSON: {"sections":{"time":0-10,"territory":0-10,"economy":0-10,"society":0-10,"politics":0-10,"culture":0-10},"covered":["что раскрыто, коротко"],"missing":["чего не хватает, коротко"],"errors":["фактические ошибки с правильным вариантом"],"advice":"1-2 предложения совета"}. Пиши все тексты на ${LANG_NAME[lang]} языке. Пункт без единого факта оценивай 0.`;
  const d = await gFetch(`models/${model}:generateContent`, key, {contents: [{role: "user", parts: [{text: prompt}]}], generationConfig: {responseMimeType: "application/json"}});
  const txt = d.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "{}";
  const j = JSON.parse(txt.replace(/^```json|```$/g, ""));
  const secs = {}; SKEYS.forEach(k => secs[k] = Math.max(0, Math.min(10, Math.round(+j.sections?.[k] || 0))));
  const pct = Math.round(SKEYS.reduce((s, k) => s + secs[k], 0) / 60 * 100);
  return {mode: "ai", model, secs, pct, covered: j.covered || [], missing: j.missing || [], errors: j.errors || [], advice: j.advice || ""};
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
  const hasKey = !!getKey(), off = () => gradeOffline(q, answer);
  if (hasKey) {
    try { return await gradeGemini(q, answer); }
    catch (e) { const r = off(); const m = e.status === 400 || e.status === 403 ? "err_key" : e.status === 429 ? "err_rate" : "err_net"; if (r) { r.warn = T(m); return r; } return {mode: "fail", warn: T(m), secs: {}, pct: 0, covered: [], missing: [], errors: [], advice: ""}; }
  }
  const r = off(); if (r) return r;
  return {mode: "fail", warn: T("need_key"), secs: {}, pct: 0, covered: [], missing: [], errors: [], advice: ""};
}

/* ---------- экзамен ---------- */
function exam(app, only) {
  const pool = ids => ids.filter(id => id !== 5 || !hasContent(3));
  const ready = QS.filter(q => hasContent(q.id)).map(q => q.id);
  const model = getKey() ? (store.get("kz_model", "auto") === "auto" ? (store.get("kz_model_auto", null)?.m || "Gemini") : store.get("kz_model")) : null;
  if (!only) {
    app.innerHTML = `<div class="exam"><h1>${esc(T("exam"))}</h1><p class="muted">${esc(T("exam_lead"))}</p>
    <p class="small">${esc(T("plan_hint"))}</p>
    <label class="switch"><input type="checkbox" id="pl" ${store.get("kz_pool", true) ? "checked" : ""}> ${esc(T("exam_pool"))} <span class="muted small">(${esc(T("exam_ready", {a: ready.length, b: QS.length}))})</span></label>
    <label class="switch"><input type="checkbox" id="tm" ${store.get("kz_timer", false) ? "checked" : ""}> ${esc(T("exam_timer"))}</label>
    <p class="small muted">${esc(getKey() ? T("exam_check_ai", {m: model}) : T("exam_check_off"))} <a href="#/settings">${esc(T("nav_settings"))}</a></p>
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
  app.innerHTML = `<div class="exam"><h1>${esc(T("settings"))}</h1><h2>${esc(T("key_h"))}</h2><p class="muted small">${esc(T("key_d"))}</p>
  <input type="password" id="gk" autocomplete="off" placeholder="${esc(T("key_ph"))}" value="${esc(getKey())}">
  <p><label class="small muted">${esc(T("model"))}</label><select id="gm"><option value="auto">${esc(T("model_auto"))}</option></select></p>
  <div class="row"><button class="btn" id="sv">${esc(T("save"))}</button><button class="btn ghost" id="ck">${esc(T("check"))}</button><button class="btn ghost" id="dl">${esc(T("del_key"))}</button></div><p id="st" class="small"></p>
  <h2>${esc(T("reset"))}</h2><button class="btn ghost" id="rs">${esc(T("reset"))}</button></div>`;
  const sel = $("#gm"), cur = store.get("kz_model", "auto");
  const am = store.get("kz_model_auto", null); if (am) sel.insertAdjacentHTML("beforeend", `<option value="${esc(am.m)}">${esc(am.m)}</option>`);
  if (cur !== "auto" && !(am && am.m === cur)) sel.insertAdjacentHTML("beforeend", `<option value="${esc(cur)}">${esc(cur)}</option>`);
  sel.value = cur;
  const say = s => $("#st").textContent = s;
  $("#sv").addEventListener("click", () => { store.set("kz_gkey", $("#gk").value.trim()); store.set("kz_model", sel.value); say(T("saved")); });
  $("#dl").addEventListener("click", () => { store.del("kz_gkey"); store.del("kz_model_auto"); $("#gk").value = ""; say(T("saved")); });
  $("#rs").addEventListener("click", () => { store.del("kz_learned"); store.del("kz_wrong"); say(T("reset_ok")); });
  $("#ck").addEventListener("click", async () => { const k = $("#gk").value.trim(); if (!k) return; store.set("kz_gkey", k); store.set("kz_model", sel.value);
    try { const m = await pickModel(k, true); const d = await gFetch("models?pageSize=200", k);
      (d.models || []).map(x => x.name.replace("models/", "")).filter(n => /^gemini-[\d.]+-flash$/.test(n)).forEach(n => { if (![...sel.options].some(o => o.value === n)) sel.insertAdjacentHTML("beforeend", `<option value="${esc(n)}">${esc(n)}</option>`); });
      say(T("key_ok", {m})); } catch (e) { say(T("err_key")); } });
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
  else if (p[0] === "settings") settings(app);
  else home(app);
}
window.addEventListener("hashchange", route);
route();
})();
