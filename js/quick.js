"use strict";
/* Шпаргалка к конспекту: таблица дат и таблица понятий, собранные из выделенных **фактов** (работает на любом языке). */
const QUICK = (() => {
  const ROM = {I: 1, V: 5, X: 10}, rom = s => [...s].reduce((a, ch, i, r) => a + (ROM[ch] < (ROM[r[i + 1]] || 0) ? -ROM[ch] : ROM[ch]), 0);
  const bold = s => s.match(/\*\*(.+?)\*\*/g) || [], bal = s => (s.match(/\*\*/g) || []).length % 2 === 0;
  const clip = (s, n) => { if (s.length <= n) return s; const c = s.slice(0, n), i = Math.max(c.lastIndexOf(", "), c.lastIndexOf(" — "), c.lastIndexOf(" ")); s = c.slice(0, i > n * .6 ? i : n).replace(/[\s,;:—-]+$/, "") + "…"; return bal(s) ? s : s.replace("…", "**…"); };
  const NOT = /тыс|млн|%|чел|дворов|воин|км|мың|тысяч|thousand|million|people|deaths|persons/i;
  // год для сортировки: «751 г.» → 751, «до н. э.» → минус, «VI в.» → середина века
  const year = d => { const n = d.match(/\d{3,4}/), bc = /до н|BC|б\. ?з\. ?д/i.test(d);
    if (n && +n[0] <= 2030 && !NOT.test(d)) return bc ? -n[0] : +n[0];
    const r = d.match(/(?:^|[^A-Za-zА-Яа-я])([IVX]{1,5})\s*(?:в|вв|ғ|ғғ|c|century|centur)/); return r ? (bc ? -1 : 1) * (rom(r[1]) * 100 - 50) : null; };
  const segs = b => b.split(/;\s+/).reduce((o, x) => (o.length && !bal(o[o.length - 1]) ? o[o.length - 1] += "; " + x : o.push(x), o), []);
  function dates(c) {
    const src = [...c.time, ...c.politics, ...c.economy, ...c.society, ...c.culture.mat, ...c.culture.spi].filter(x => !/^\*\*(Мир|World|Әлем)\*\*/.test(x));
    const rows = [], seen = new Set();
    src.flatMap(segs).forEach(sg => {
      let d, cut; // дата: короткое выделение-дата или дата в скобках после названия: **Реформа (1906–1911)**
      for (const x of bold(sg).map(b => b.slice(2, -2))) {
        if (x.length <= 26 && year(x) !== null) { d = x; cut = "**" + x + "**"; break; }
        const m = x.match(/^(.+?)\s*\(([^()]{3,24})\)$/); if (m && year(m[2]) !== null) { d = m[2]; cut = "**" + x + "**"; sg = sg.replace(cut, "**" + m[1] + "**"); cut = ""; break; }
      }
      if (!d) return;
      const ev = sg.replace(cut, "").replace(/\s+([,.;:])/g, "$1").replace(/([:,])\s*[,:]/g, "$1").replace(/^[\s:—,.()-]+|[\s:—,;]+$/g, "");
      const key = d + ev.slice(0, 25); if (seen.has(key) || ev.length < 6) return; seen.add(key);
      rows.push([year(d), d, clip(ev, 170)]);
    });
    return rows.sort((a, b) => a[0] - b[0]).slice(0, 16).map(r => r.slice(1));
  }
  function terms(c) {
    const src = [...c.economy, ...c.society, ...c.politics, ...c.culture.mat, ...c.culture.spi];
    return src.map(x => x.match(/^\*\*([^*]{2,40})\*\*:\s*(.+)$/)).filter(m => m && year(m[1]) === null && !/^(Мир|World|Әлем)$/.test(m[1]))
      .slice(0, 10).map(m => [m[1], clip(m[2], 150)]);
  }
  return {dates, terms};
})();
