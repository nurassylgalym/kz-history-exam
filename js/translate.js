"use strict";
// Перевод конспектов и тестов на казахский и английский: русский оригинал уходит в Worker (/translate),
// результат кэшируется в браузере, поэтому каждый текст переводится один раз.
const XL = (() => {
  const mem = {}, pend = {}, LIM = 3500;
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const base = () => (window.KZ_PROXY || "").replace(/\/$/, "");

  async function post(lang, items) {
    if (!base()) throw new Error("no_proxy");
    const r = await fetch(base() + "/translate", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({lang, items}), signal: AbortSignal.timeout(60000)});
    if (!r.ok) throw new Error("http_" + r.status);
    return (await r.json()).items;
  }
  const chunks = a => { const out = []; let cur = [], n = 0; for (const s of a) { if (cur.length && (n + s.length > LIM || cur.length >= 30)) { out.push(cur); cur = []; n = 0; } cur.push(s); n += s.length; } if (cur.length) out.push(cur); return out; };
  const translate = async (lang, flat) => (await Promise.all(chunks(flat).map(c => post(lang, c)))).flat();
  const once = (k, fn) => pend[k] || (pend[k] = fn().finally(() => delete pend[k]));

  /* конспекты */
  const KEYS = ["time", "territory", "economy", "society", "politics"];
  const flatten = c => [...KEYS.flatMap(k => c[k]), ...c.culture.mat, ...c.culture.spi, ...c.summary, ...(c.exam || []), c.note || ""];
  const rebuild = (c, f) => { let i = 0; const take = a => a.map(() => f[i++]); const o = {}; KEYS.forEach(k => o[k] = take(c[k])); o.culture = {mat: take(c.culture.mat), spi: take(c.culture.spi)}; o.summary = take(c.summary); o.exam = take(c.exam || []); o.note = f[i] || ""; return o; };
  const nkey = (lang, id) => "kz_trn9_" + lang + "_" + id;
  const noteGet = (lang, id) => mem[nkey(lang, id)] || (mem[nkey(lang, id)] = read(nkey(lang, id))) || null;
  const note = (lang, id) => noteGet(lang, id) ? Promise.resolve(noteGet(lang, id)) : once(nkey(lang, id), async () => {
    const c = CONTENT[id].ru, out = rebuild(c, await translate(lang, flatten(c)));
    mem[nkey(lang, id)] = out; write(nkey(lang, id), out); return out;
  });

  /* тесты: кэш одним словарём на язык */
  const tk = t => t.q + "|" + t.t;
  const tcache = {};
  const tmap = lang => tcache[lang] || (tcache[lang] = read("kz_trt2_" + lang) || {});
  let timer;
  const save = lang => { clearTimeout(timer); timer = setTimeout(() => write("kz_trt2_" + lang, tmap(lang)), 800); };
  const testGet = (lang, t) => tmap(lang)[tk(t)] || null;
  const ensure = (lang, list) => {
    const need = list.filter(t => !testGet(lang, t));
    if (!need.length) return Promise.resolve();
    return Promise.all(Array.from({length: Math.ceil(need.length / 12)}, (_, i) => need.slice(i * 12, i * 12 + 12)).map(part => once("t" + lang + tk(part[0]), async () => {
      const out = await post(lang, part.flatMap(t => [t.t, ...t.o, t.e]));
      part.forEach((t, i) => { const r = out.slice(i * 6, i * 6 + 6); tmap(lang)[tk(t)] = {t: r[0], o: r.slice(1, 5), e: r[5]}; });
      save(lang);
    })));
  };
  return {noteGet, note, testGet, ensure};
})();
