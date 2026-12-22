"use strict";
// Автотесты «вставьте пропуск» из жирных фактов конспектов. В каждой теме не больше CAP вопросов (вместе с ручными):
// сначала главное (итоги, хронология, политика), поровну по вопросам темы; неверные варианты — того же типа и раздела.
(() => {
  const CAP = 50, strip = s => s.replace(/\*\*/g, "");
  const SECS = [["summary", c => c.summary], ["time", c => c.time], ["politics", c => c.politics], ["territory", c => c.territory],
    ["society", c => c.society], ["economy", c => c.economy], ["culture_spi", c => c.culture.spi], ["culture_mat", c => c.culture.mat]];
  const WHAT = {summary: "имя, название или понятие", time: "событие, имя или название", politics: "правителя, государство или событие",
    territory: "место, город, народ или государство", society: "группу, сословие или личность", economy: "отрасль, товар или город",
    culture_spi: "произведение, личность или понятие", culture_mat: "памятник, предмет или место"};
  const ask = (k, s) => k === "y" ? "Какой год или дата пропущены" : k === "e" ? "Какое событие (с датой) пропущено" : k === "n" ? "Какое число пропущено" : "Выберите пропущенное: " + WHAT[s];
  let seed = 20261222;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const SP = /\*\*[^*]{3,40}\*\*/g, core = s => strip(s).replace(/[.,;:\s]+$/, "").trim();
  const YR = /\d{3,4}\s*(г|гг|в\.|вв)|^\d{3,4}(\D|$)|^[IVX]+(–[IVX]+)?\s*в|до н/;
  const kind = s => YR.test(s) ? (/^(\d|[IVX]+\s*в|[а-я]+ \d|начало|середина|конец|около)/i.test(s) ? "y" : "e") : /\d/.test(s) ? "n" : /^[A-ZА-ЯЁӘҒҚҢӨҰҮҺІ«"]/.test(s) ? "w" : "";
  const end2 = s => s.replace(/[»")\s]+$/, "").slice(-2);
  const clauses = c => SECS.flatMap(([s, f]) => f(c).filter(l => !/^\*\*Мир\*\*/.test(l)).flatMap(l => l.split(/(?<=[^.]{4}\.)\s+(?=\*{0,2}[А-ЯЁA-Z«])/))
    .map(x => x.trim()).filter(x => /^\*{0,2}[А-ЯЁA-Z«]/.test(x) && x.length > 45 && x.length < 300 && x.match(SP)).map(x => ({s, x})));
  const byTopic = {};
  for (const id of Object.keys(CONTENT)) { const q = QBY[id], c = CONTENT[id] && CONTENT[id].ru; if (q && c) (byTopic[q.topic] = byTopic[q.topic] || []).push({id: +id, c}); }
  for (const tp of Object.keys(byTopic)) {
    const need = CAP - TESTS.filter(t => QBY[t.q] && QBY[t.q].topic === +tp).length;
    if (need <= 0) continue;
    const facts = []; // [ответ, раздел]
    byTopic[tp].forEach(({c}) => clauses(c).forEach(({s, x}) => (x.match(SP) || []).forEach(m => kind(core(m)) && x.indexOf(m) > 8 && !x.includes(m + ":") && facts.push([core(m), s]))));
    const per = byTopic[tp].map(({id, c}) => {
      const out = [], seen = new Set();
      for (const {s, x} of clauses(c)) {
        const ms = (x.match(SP) || []).filter(m => kind(core(m)) && x.indexOf(m) > 8 && !x.includes(m + ":"));
        for (const m of mix(ms).slice(0, 2)) {
          const ans = core(m), txt = strip(x), k = kind(ans);
          if (seen.has(ans) || strip(x.replace(m, "")).length < 35) continue;
          const ok = f => f[0] !== ans && !txt.includes(f[0]) && kind(f[0]) === k && Math.abs(f[0].length - ans.length) < 14;
          const rank = f => (f[1] === s ? 0 : 2) + (k === "w" && end2(f[0]) !== end2(ans) ? 1 : 0); // тот же раздел и падеж — выше
          const alts = [...new Set(mix(facts.filter(ok)).sort((a, b) => rank(a) - rank(b)).map(f => f[0]))];
          if (alts.length < 3) continue;
          seen.add(ans);
          const opts = mix([ans, ...alts.slice(0, 3)]), tail = (m.match(/[.,;:]+(?=\*\*$)/) || [""])[0];
          out.push({q: id, s, t: ask(k, s) + ": «" + strip(x.replace(m, "_____" + tail)) + "»", o: opts, a: opts.indexOf(ans), e: txt, p: SECS.findIndex(z => z[0] === s)});
        }
      }
      return out.sort((a, b) => a.p - b.p);
    });
    const used = new Set(), pick = [];
    for (let r = 0; pick.length < need && per.some(l => l.length); r++) // по кругу: по одному из каждого вопроса темы
      for (const l of per) { while (l.length) { const t = l.shift(); const a = t.o[t.a]; if (!used.has(a)) { used.add(a); pick.push(t); break; } } if (pick.length >= need) break; }
    TESTS.push(...pick.map(({p, ...t}) => t));
  }
})();
