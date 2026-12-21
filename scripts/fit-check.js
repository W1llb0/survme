// Проверка вёрстки: показывает все карточки со всеми вариантами и исходами и ищет обрезанный текст.
// Запуск: npm run dev, начать забег, затем в консоли браузера: await (await import('/scripts/fit-check.js')).default()
// Забег не портит: сохранение на время проверки отключено, состояние возвращается обратно.
export default async function fitCheck({ results = true } = {}) {
  const game = window.__game;
  const { ALL_CARDS } = await import('/src/data/cards/index.js');
  const { LOCATIONS } = await import('/src/data/world.js');
  const saved = structuredClone(game.s);
  const own = ['save', 'variant', 'rollChance', 'emit'];
  const bad = [], dens = { d0: 0, d1: 0, d2: 0, d3: 0 }, cardH = [], fz = [];
  let shown = 0, idx = 0, force = null;
  const emit = Object.getPrototypeOf(game).emit;
  const variant = game.variant, rollChance = game.rollChance;
  game.save = () => {};
  game.variant = (side) => (Array.isArray(side) ? side[Math.min(idx, side.length - 1)] : side);
  game.rollChance = function (r) { const o = rollChance.call(game, r); return force === null ? o : { ...o, p: force }; };
  const vis = (e) => e.offsetParent !== null || e.getClientRects().length;
  const look = (where) => {
    shown++;
    const seen = new Set();
    const note = (what, e) => { const k = what + e.textContent; if (!seen.has(k)) { seen.add(k); bad.push({ where, what, text: e.textContent.trim().slice(0, 60) }); } };
    for (const e of document.querySelectorAll('.card .front *, #choices *')) {
      if (e.closest('svg') || e.closest('.window') || !e.textContent.trim() || !vis(e)) continue;
      if (getComputedStyle(e).overflowX !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) && !e.matches('button')) note('обрезан', e);
    }
    for (const o of document.querySelectorAll('.opt')) {
      if (o.scrollHeight > o.clientHeight + 1) note('панель ниже текста', o);
      const b = o.getBoundingClientRect();
      for (const c of o.querySelectorAll('.ef, .opt-h, .opt-roll')) { const r = c.getBoundingClientRect(); if (r.width && (r.left < b.left - 1 || r.right > b.right + 1 || r.bottom > b.bottom + 1)) note('вышло за панель', c); }
    }
    const f = document.querySelector('.card .front');
    const over = Math.round(f.querySelector('.c-body').offsetTop + f.querySelector('.c-body').offsetHeight - f.clientHeight);
    if (over > 0) { note('карта ниже текста', f); bad.at(-1).over = over; }
    for (const e of f.querySelectorAll('.c-body > *, .ledger > *')) if (e.offsetLeft + e.offsetWidth > e.offsetParent.clientWidth + 1) note('карта уже текста', e);
    fz.push([+(document.querySelector('.card').style.getPropertyValue('--fz') || 1), where, f.querySelector('.window').offsetHeight]);
  };
  const show = (patch) => { game.s = { ...structuredClone(saved), ...patch }; emit.call(game, 'update', { quiet: true, log: [] }); };
  const loc = Object.keys(LOCATIONS)[0];
  const t0 = performance.now();
  try {
    for (const c of ALL_CARDS) {
      const out = c.deck === 'sortie' || LOCATIONS[c.deck];
      const base = { mode: out ? 'sortie' : 'camp', stats: { health: 50, food: 50, water: 50, sanity: 50 }, over: null, sortie: out ? { loc: LOCATIONS[c.deck] ? c.deck : loc, left: 3, threat: 64, cards: 1, found: {}, travel: 2, startHour: saved.hoursTotal, night: false } : null, current: { t: 'card', id: c.id } };
      const n = Math.max(...[c.left, c.right].map((v) => (Array.isArray(v) ? v.length : 1)));
      for (idx = 0; idx < n; idx++) {
        show(base);
        look(`${c.id}#${idx}`);
        const ch = document.querySelector('#choices').className.match(/d3|d2|d1/g);
        dens[ch ? ch.sort().pop() : 'd0']++;
        cardH.push(document.querySelector('.card').offsetHeight);
        if (!results) continue;
        for (const side of ['left', 'right']) for (const p of game.variant(c[side]).roll ? [1, 0] : [1]) {
          force = p;
          game.s = { ...structuredClone(saved), ...structuredClone(base) };
          game.emit = () => {};
          try { game.choose(side); } finally { delete game.emit; force = null; }
          if (game.s.over || game.s.current?.t !== 'result') continue;
          emit.call(game, 'update', { quiet: true, log: [] });
          look(`${c.id}#${idx} ${side} ${p ? 'ok' : 'fail'}`);
        }
      }
      if (performance.now() - t0 > 40000) { bad.push({ where: c.id, what: 'время вышло', text: '' }); break; }
    }
  } finally {
    own.forEach((k) => delete game[k]);
    game.s = saved;
    emit.call(game, 'update', { quiet: true, log: [] });
  }
  cardH.sort((a, b) => a - b);
  const by = {};
  bad.forEach((b) => (by[b.what] = (by[b.what] || 0) + 1));
  return { size: `${innerWidth}×${innerHeight}`, ms: Math.round(performance.now() - t0), shown, by, dens, cardH: { min: cardH[0], median: cardH[cardH.length >> 1] }, fz: fz.reduce((a, [z]) => ((a[z.toFixed(2)] = (a[z.toFixed(2)] || 0) + 1), a), {}), window: Math.min(...fz.map((x) => x[2] || 999)), noart: fz.filter((x) => !x[2]).length, bad };
}
