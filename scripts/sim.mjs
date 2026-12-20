// Headless-симуляция забегов для проверки движка и баланса: node scripts/sim.mjs [runs] [policy]
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] };

const { Game } = await import('../src/core/engine.js');
const { ITEMS } = await import('../src/data/items.js');
const { LOCATIONS, BUILDINGS, RECIPES } = await import('../src/data/world.js');
const { getMeta } = await import('../src/core/meta.js');
getMeta().tutorial = true;

const RUNS = +process.argv[2] || 300;
const SMART = process.argv[3] !== 'random';
const results = [];
const causes = {};
const endings = {};
const errors = [];
const seenCards = new Set();
let sortieCount = 0, foundTotal = 0;
const flagHits = {}; const builtHits = {};

for (let r = 0; r < RUNS; r++) {
  const g = new Game();
  const chars = ['drifter', 'medic', 'soldier', 'mechanic', 'hunter'];
  g.newRun({ character: chars[r % chars.length] });
  let steps = 0;
  try {
    while (!g.s.over && steps < 3000) {
      steps++;
      const s = g.s;
      if (SMART) {
        // поесть/попить/полечиться
        for (const [stat, th] of [['food', 45], ['water', 45], ['health', 55], ['sanity', 40]]) {
          if (s.stats[stat] < th) {
            const ids = Object.keys(ITEMS).filter((id) => ITEMS[id].use?.[stat] > 0 && g.count(id) > 0 && !ITEMS[id].risk);
            if (ids.length) g.useItem(ids[0]);
            else if (s.stats[stat] < 20) { const r2 = Object.keys(ITEMS).filter((id) => ITEMS[id].use?.[stat] > 0 && g.count(id) > 0); if (r2.length) g.useItem(r2[0]); }
          }
        }
        for (const st of Object.keys(s.statuses)) {
          const id = Object.keys(ITEMS).find((i) => ITEMS[i].use?.cure?.includes(st) && g.count(i) > 0);
          if (id) g.useItem(id);
        }
        if (s.mode === 'camp') {
          for (const b of ['collector', 'bench', 'walls', 'garden', 'bed', 'traps', 'stove', 'radio', 'car']) if (g.buildState(b).can) g.build(b);
          // разведка спутником
          if (!s.away && s.companions.length && g.rand() < 0.15) {
            const cid = s.companions.find((c) => c !== 'kid');
            const locs = cid ? Object.keys(LOCATIONS).filter((l) => g.scoutState(cid, l).ok) : [];
            if (locs.length) g.sendScout(cid, locs[Math.floor(g.rand() * locs.length)]);
          }
          for (const rc of RECIPES) if (['r_boil', 'r_cook', 'r_bandage', 'r_tea', 'r_spear', 'r_flashlight', 'r_gasmask', 'r_warm'].includes(rc.id) && g.recipeState(rc).can) g.craft(rc.id);
          const supplies = Object.entries(s.stash).filter(([id]) => ['food', 'water'].includes(ITEMS[id].cat)).reduce((a, [, n]) => a + n, 0);
          if (s.current?.t === 'card' && (supplies < 4 + s.companions.length * 2 || g.rand() < 0.25)) {
            // собрать рюкзак
            for (const id of Object.keys(s.stash)) if (['gear', 'med'].includes(ITEMS[id].cat)) g.moveItem(id, 'bag', 9);
            for (const id of ['water', 'canned']) g.moveItem(id, 'bag', 1);
            const locs = Object.keys(LOCATIONS).filter((l) => g.locationState(l).ok);
            const pick = locs.includes('tower') && !s.flags.ark_contact ? 'tower' : locs[Math.floor(g.rand() * locs.length)];
            if (pick && !g.isNight) g.startSortie(pick);
          }
        }
        if (s.mode === 'sortie' && s.sortie && s.stats.health < 30 && s.current?.t === 'card') { g.retreat(); continue; }
      }
      if (s.over) break;
      if (s.current?.t === 'card') seenCards.add(s.current.id);
      const v = g.view();
      let side = g.rand() < 0.5 ? 'left' : 'right';
      if (SMART && v?.kind === 'card') {
        const score = (c) => (c.chance ?? 0.75) + (c.gated ? 0.3 : 0) + Object.values(c.preview).length * 0.01;
        side = score(v.left) > score(v.right) + (g.rand() - 0.5) * 0.4 ? 'left' : 'right';
      }
      if (v?.kind === 'sortie_end') side = 'right';
      g.choose(side);
    }
  } catch (e) {
    errors.push(`${e.message}\n${e.stack.split('\n').slice(1, 4).join('\n')}\n  card: ${JSON.stringify(g.s.current)}`);
  }
  for (const f of Object.keys(g.s.flags)) flagHits[f] = (flagHits[f] || 0) + 1;
  for (const [b, l] of Object.entries(g.s.buildings)) if (l) builtHits[b] = (builtHits[b] || 0) + 1;
  sortieCount += g.s.stats_.sorties; foundTotal += g.s.stats_.found;
  results.hordes = (results.hordes || 0) + (g.s.stats_.hordes || 0); results.won = (results.won || 0) + (g.s.stats_.hordesWon || 0); results.scouts = (results.scouts || 0) + (g.s.stats_.scouts || 0);
  const o = g.s.over;
  results.push(g.s.day);
  if (o?.type === 'ending') endings[o.ending] = (endings[o.ending] || 0) + 1;
  else causes[o?.cause || 'timeout'] = (causes[o?.cause || 'timeout'] || 0) + 1;
}
results.sort((a, b) => a - b);
const avg = results.reduce((a, b) => a + b, 0) / results.length;
console.log(`Забегов: ${RUNS} (${SMART ? 'умная' : 'случайная'} стратегия)`);
console.log(`Дней: среднее ${avg.toFixed(1)}, медиана ${results[results.length >> 1]}, p10 ${results[Math.floor(results.length * 0.1)]}, p90 ${results[Math.floor(results.length * 0.9)]}, макс ${results[results.length - 1]}`);
console.log('Причины смерти:', causes);
console.log('Концовки:', endings);
console.log(`Вылазок за забег: ${(sortieCount / RUNS).toFixed(1)}, предметов найдено за вылазку: ${(foundTotal / Math.max(1, sortieCount)).toFixed(1)}`);
console.log('Флаги (в скольких забегах):', JSON.stringify(flagHits));
console.log('Постройки:', JSON.stringify(builtHits));
console.log('Уникальных карт увидено:', seenCards.size);
console.log(`Орды: ${(results.hordes / RUNS).toFixed(2)} за забег, отбито ${(100 * results.won / Math.max(1, results.hordes)).toFixed(0)}%; разведок: ${(results.scouts / RUNS).toFixed(2)}`);
if (errors.length) { console.log(`\nОШИБКИ (${errors.length}):`); console.log([...new Set(errors)].slice(0, 8).join('\n\n')); process.exit(1); }
