"use strict";
// Автотесты «вставьте пропуск»: из жирных фактов конспектов (**...**) собираются вопросы, пока в теме не наберётся CAP.
(() => {
  const CAP = 50, MIN = 8, strip = s => s.replace(/\*\*/g, "");
  const ASK = {y: "Выберите год или дату вместо пропуска", n: "Выберите число вместо пропуска", w: "Выберите пропущенное имя, название, понятие или событие"};
  let seed = 20261220;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const SP = /\*\*[^*]{3,40}\*\*/g, core = s => strip(s).replace(/[.,;:\s]+$/, "").trim();
  const kind = s => /^\d{3,4}(\D|$)|\d{3,4}\s*(г|гг|в\.|вв)/.test(s) ? "y" : /\d/.test(s) ? "n" : /^[A-ZА-ЯЁ«"]/.test(s) ? "w" : "";
  const lines = c => [...c.time, ...c.territory, ...c.economy, ...c.society, ...c.politics, ...c.culture.mat, ...c.culture.spi, ...c.summary];
  const clauses = c => lines(c).flatMap(l => l.split(/(?<=[.;])\s+/)).map(s => s.trim()).filter(s => s.length > 45 && s.length < 240 && SP.test(s));
  const byTopic = {};
  for (const id of Object.keys(CONTENT)) { const q = QBY[id], c = CONTENT[id] && CONTENT[id].ru; if (q && c) (byTopic[q.topic] = byTopic[q.topic] || []).push({id: +id, c}); }
  for (const tp of Object.keys(byTopic)) {
    const have = TESTS.filter(t => QBY[t.q] && QBY[t.q].topic === +tp).length, need = CAP - have;
    const pool = new Set(); byTopic[tp].forEach(({c}) => clauses(c).forEach(cl => (cl.match(SP) || []).forEach(m => cl.indexOf(m) > 8 && kind(core(m)) && pool.add(core(m)))));
    const facts = [...pool], seen = new Set(), made = [];
    for (const {id, c} of byTopic[tp]) for (const cl of clauses(c)) for (const m of mix((cl.match(SP) || []).filter(m => kind(core(m)) && cl.indexOf(m) > 8)).slice(0, 3)) {
      const ans = core(m), txt = strip(cl), k = kind(ans), key = txt + ans;
      if (seen.has(key) || strip(cl.replace(m, "")).length < 35) continue;
      const alts = mix(facts.filter(f => f !== ans && !txt.includes(f) && kind(f) === k && Math.abs(f.length - ans.length) < 12)).slice(0, 3);
      if (alts.length < 3) continue;
      seen.add(key);
      const opts = mix([ans, ...alts]), tail = (m.match(/[.,;:]+(?=\*\*$)/) || [""])[0];
      made.push({q: id, t: ASK[k] + ": «" + strip(cl.replace(m, "_____" + tail)) + "»", o: opts, a: opts.indexOf(ans), e: txt});
    }
    const cnt = {}; TESTS.forEach(t => cnt[t.q] = (cnt[t.q] || 0) + 1);
    const first = [], rest = []; // сначала каждому вопросу минимум MIN тестов, потом добираем до CAP
    mix(made).forEach(t => (cnt[t.q] = (cnt[t.q] || 0)) < MIN ? (cnt[t.q]++, first.push(t)) : rest.push(t));
    TESTS.push(...first, ...rest.slice(0, Math.max(0, need - first.length)));
  }
})();
