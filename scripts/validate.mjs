// Проверка игрового контента: node scripts/validate.mjs
import * as lucide from 'lucide';
import { ITEMS, STATUSES } from '../src/data/items.js';
import { LOOT, LOCATIONS, BUILDINGS, COMPANIONS, ENDINGS, CHARACTERS, RECIPES, BLUEPRINTS } from '../src/data/world.js';
import { ALL_CARDS } from '../src/data/cards/index.js';

const errors = [];
const warns = [];
const err = (id, m) => errors.push(`[${id}] ${m}`);
const warn = (id, m) => warns.push(`[${id}] ${m}`);

const DECKS = new Set(['camp', 'sortie', 'story', ...Object.keys(LOCATIONS)]);
const TONES = new Set(['neutral', 'danger', 'good', 'mystic', 'trade', 'people', 'nature']);
const KINDS = new Set(['fight', 'stealth', 'social', 'craft', 'survival', 'luck']);
const TIMES = new Set(['morning', 'day', 'evening', 'night']);
const SEASONS = new Set(['autumn', 'winter', 'spring', 'summer']);
const WEATHERS = new Set(['clear', 'rain', 'fog', 'snow', 'storm', 'ash']);
const STATS = new Set(['health', 'food', 'water', 'sanity']);
const COND_KEYS = new Set(['minDay', 'maxDay', 'time', 'season', 'flags', 'notFlags', 'anyFlags', 'has', 'lacks', 'building', 'noBuilding', 'companions', 'companion', 'noCompanion', 'stat', 'status', 'noStatus', 'character', 'threat', 'location', 'chance', 'weather', 'hordeIn']);
const FX_KEYS = new Set(['health', 'food', 'water', 'sanity', 'give', 'take', 'loot', 'flag', 'unflag', 'status', 'cure', 'hours', 'threat', 'companion', 'loseCompanion', 'damageBuilding', 'raid', 'next', 'endSortie', 'ending', 'death', 'extend']);

const ids = new Map();
const flagsSet = new Set();
const flagsUsed = new Set();
const nexts = [];

const checkItemMap = (id, m, where) => {
  if (!m) return;
  for (const k of Object.keys(m)) {
    if (!ITEMS[k]) err(id, `${where}: неизвестный предмет "${k}"`);
    if (typeof m[k] !== 'number' || m[k] <= 0) err(id, `${where}: количество ${k} должно быть > 0`);
  }
};

function checkCond(id, c, where) {
  if (!c) return;
  for (const k of Object.keys(c)) if (!COND_KEYS.has(k)) err(id, `${where}: неизвестное условие "${k}"`);
  (c.flags || []).forEach((f) => flagsUsed.add(f));
  (c.notFlags || []).forEach((f) => flagsUsed.add(f));
  (c.anyFlags || []).forEach((f) => flagsUsed.add(f));
  if (c.has) checkItemMap(id, c.has, where + '.has');
  (c.lacks || []).forEach((i) => !ITEMS[i] && err(id, `${where}.lacks: неизвестный предмет ${i}`));
  (c.time || []).forEach((t) => !TIMES.has(t) && err(id, `${where}.time: ${t}`));
  (c.season || []).forEach((t) => !SEASONS.has(t) && err(id, `${where}.season: ${t}`));
  if (c.building) Object.keys(c.building).forEach((b) => !BUILDINGS[b] && err(id, `${where}.building: ${b}`));
  (c.noBuilding || []).forEach((b) => !BUILDINGS[b] && err(id, `${where}.noBuilding: ${b}`));
  if (c.companion && !COMPANIONS[c.companion]) err(id, `${where}.companion: ${c.companion}`);
  if (c.noCompanion && !COMPANIONS[c.noCompanion]) err(id, `${where}.noCompanion: ${c.noCompanion}`);
  if (c.stat) Object.keys(c.stat).forEach((s) => {
    if (!STATS.has(s)) err(id, `${where}.stat: ${s}`);
    const v = c.stat[s];
    if (!Array.isArray(v) || !['<', '>'].includes(v[0]) || typeof v[1] !== 'number') err(id, `${where}.stat.${s}: ожидается ['<'|'>', число]`);
  });
  (c.status || []).forEach((s) => !STATUSES[s] && err(id, `${where}.status: ${s}`));
  (c.noStatus || []).forEach((s) => !STATUSES[s] && err(id, `${where}.noStatus: ${s}`));
  (c.character || []).forEach((s) => !CHARACTERS[s] && err(id, `${where}.character: ${s}`));
  (c.weather || []).forEach((w) => !WEATHERS.has(w) && err(id, `${where}.weather: ${w}`));
  if (c.hordeIn && (!['<', '>'].includes(c.hordeIn[0]) || typeof c.hordeIn[1] !== 'number')) err(id, `${where}.hordeIn: ожидается ['<'|'>', число]`);
}

function checkFx(id, fx, where) {
  if (!fx) return;
  for (const k of Object.keys(fx)) if (!FX_KEYS.has(k)) err(id, `${where}: неизвестный эффект "${k}"`);
  checkItemMap(id, fx.give, where + '.give');
  checkItemMap(id, fx.take, where + '.take');
  if (fx.loot) {
    const t = typeof fx.loot === 'string' ? fx.loot : fx.loot.table;
    if (!LOOT[t]) err(id, `${where}.loot: нет таблицы ${t}`);
  }
  (fx.flag || []).forEach((f) => flagsSet.add(f));
  (fx.status || []).forEach((s) => !STATUSES[s] && err(id, `${where}.status: ${s}`));
  (fx.cure || []).forEach((s) => !STATUSES[s] && err(id, `${where}.cure: ${s}`));
  if (fx.companion && !COMPANIONS[fx.companion]) err(id, `${where}.companion: ${fx.companion}`);
  if (fx.loseCompanion && fx.loseCompanion !== 'random' && !COMPANIONS[fx.loseCompanion]) err(id, `${where}.loseCompanion: ${fx.loseCompanion}`);
  if (fx.damageBuilding && !BUILDINGS[fx.damageBuilding] && fx.damageBuilding !== 'random') err(id, `${where}.damageBuilding: ${fx.damageBuilding}`);
  if (fx.ending && !ENDINGS[fx.ending]) err(id, `${where}.ending: ${fx.ending}`);
  if (fx.next) nexts.push([id, fx.next]);
  for (const s of STATS) if (fx[s] !== undefined && (typeof fx[s] !== 'number' || Math.abs(fx[s]) > 100)) err(id, `${where}.${s}: странное значение`);
}

function checkChoice(card, ch, side) {
  const id = card.id;
  const variants = Array.isArray(ch) ? ch : [ch];
  if (!variants.length) return err(id, `${side}: нет вариантов`);
  variants.forEach((v, i) => {
    const w = `${side}[${i}]`;
    if (!v.label) err(id, `${w}: нет label`);
    else if (v.label.length > 26) warn(id, `${w}: длинная подпись "${v.label}" (${v.label.length})`);
    if (i < variants.length - 1 && !v.req) warn(id, `${w}: вариант без req перекрывает следующие`);
    if (i === variants.length - 1 && v.req) warn(id, `${w}: последний вариант с req — может не найтись подходящий`);
    checkCond(id, v.req, w + '.req');
    checkFx(id, v.fx, w + '.fx');
    if (v.roll) {
      const r = v.roll;
      if (typeof r.chance !== 'number' || r.chance <= 0 || r.chance >= 1) err(id, `${w}.roll.chance должно быть в (0,1)`);
      if (r.kind && !KINDS.has(r.kind)) err(id, `${w}.roll.kind: ${r.kind}`);
      if (!r.ok || !r.fail) err(id, `${w}.roll: нужны ok и fail`);
      checkFx(id, r.ok?.fx, w + '.roll.ok.fx');
      checkFx(id, r.fail?.fx, w + '.roll.fail.fx');
      (r.bonus || []).forEach((b) => {
        if (b.has && !ITEMS[b.has]) err(id, `${w}.roll.bonus.has: ${b.has}`);
        if (b.companion && !COMPANIONS[b.companion]) err(id, `${w}.roll.bonus.companion: ${b.companion}`);
        if (b.character && !CHARACTERS[b.character]) err(id, `${w}.roll.bonus.character: ${b.character}`);
        if (b.flag) flagsUsed.add(b.flag);
      });
    }
  });
}

for (const c of ALL_CARDS) {
  if (!c.id) { err('?', 'карта без id: ' + (c.title || '')); continue; }
  if (ids.has(c.id)) err(c.id, 'дублирующийся id');
  ids.set(c.id, c);
  const CARD_KEYS = new Set(['id','deck','title','text','icon','tone','weight','once','cooldown','cond','left','right']);
  for (const k of Object.keys(c)) if (!CARD_KEYS.has(k)) err(c.id, `неизвестное поле карты "${k}"`);
  if (!DECKS.has(c.deck)) err(c.id, `неизвестная колода ${c.deck}`);
  if (!c.title) err(c.id, 'нет title');
  if (!c.text) err(c.id, 'нет text');
  else if (c.text.length > 230) warn(c.id, `длинный текст (${c.text.length})`);
  if (!lucide[c.icon]) err(c.id, `нет иконки lucide "${c.icon}"`);
  if (c.tone && !TONES.has(c.tone)) err(c.id, `tone ${c.tone}`);
  checkCond(c.id, c.cond, 'cond');
  if (!c.left || !c.right) err(c.id, 'нужны left и right');
  else { checkChoice(c, c.left, 'left'); checkChoice(c, c.right, 'right'); }
}
for (const [from, to] of nexts) if (!ids.has(to)) err(from, `next -> несуществующая карта ${to}`);

// Флаги, которые выставляет сам движок
for (const loc of Object.values(LOCATIONS)) if (loc.req?.flag) flagsUsed.add(loc.req.flag);
for (const r of RECIPES) if (r.bp) flagsUsed.add(r.bp);
Object.keys(BLUEPRINTS).forEach((b) => flagsUsed.add(b));
['horde_trench', 'horde_spikes', 'horde_bonfire', 'horde_help'].forEach((f) => flagsUsed.add(f)); // engine defense()
for (const f of flagsUsed) if (!flagsSet.has(f)) err('flags', `флаг "${f}" нигде не выставляется`);
for (const f of flagsSet) if (!flagsUsed.has(f)) warn('flags', `флаг "${f}" выставляется, но не проверяется`);

// Иконки предметов и данных
for (const [k, v] of Object.entries(ITEMS)) if (!lucide[v.icon]) err('item:' + k, `нет иконки ${v.icon}`);
for (const [k, v] of Object.entries(LOOT)) v.forEach(([i]) => !ITEMS[i] && err('loot:' + k, `предмет ${i}`));
for (const r of RECIPES) { checkItemMap(r.id, r.in, 'in'); checkItemMap(r.id, r.out, 'out'); }
for (const [k, b] of Object.entries(BUILDINGS)) b.levels.forEach((l, i) => checkItemMap('b:' + k, l, 'lvl' + i));
for (const [k, c] of Object.entries(CHARACTERS)) checkItemMap('char:' + k, c.start, 'start');

// Статистика
const byDeck = {};
for (const c of ALL_CARDS) byDeck[c.deck] = (byDeck[c.deck] || 0) + 1;
console.log('Карт:', ALL_CARDS.length, byDeck);
if (warns.length) console.log(`\nПредупреждения (${warns.length}):\n  ` + warns.join('\n  '));
if (errors.length) {
  console.error(`\nОШИБКИ (${errors.length}):\n  ` + errors.join('\n  '));
  process.exit(1);
}
console.log('\nКонтент в порядке ✓');
