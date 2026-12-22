// Игровой движок: состояние забега, выбор карт, эффекты, время, вылазки, крафт.
import { ITEMS, STATUSES } from '../data/items.js';
import { LOOT, LOCATIONS, BUILDINGS, RECIPES, COMPANIONS, CHARACTERS, PERKS, SEASON_ORDER, SEASON_LEN, ENDINGS } from '../data/world.js';
import { ALL_CARDS, CARDS, ENCOUNTER_INTROS } from '../data/cards/index.js';
import { rngNext, randInt, pickWeighted, hashString } from './rng.js';
import { getMeta, perkLevel, markSeen, saveMeta, todayKey } from './meta.js';

const RUN_KEY = 'survme_run_v1';
const STAT_KEYS = ['health', 'food', 'water', 'sanity'];
export const STAT_INFO = {
  health: { name: 'Здоровье', icon: 'Heart', color: '#ff5a6a' },
  food: { name: 'Сытость', icon: 'Beef', color: '#ffb547' },
  water: { name: 'Вода', icon: 'Droplet', color: '#4fc3ff' },
  sanity: { name: 'Рассудок', icon: 'Brain', color: '#b48cff' },
};
const DEATH_TEXT = {
  hunger: 'Голод оказался сильнее воли.',
  thirst: 'Жажда иссушила вас до конца.',
  bleeding: 'Кровь ушла в пыль. Бинта не нашлось.',
  infection: 'Серая лихорадка добралась до сердца.',
  poison: 'Отрава выжгла вас изнутри.',
  radiation: 'Лучевая болезнь. Тихо и неотвратимо.',
  cold: 'Холод пришёл ночью и не ушёл.',
  sanity: 'Разум погас. Тело ещё бродит где-то среди руин.',
  wound: 'Раны оказались смертельными.',
};
const KIND_NAMES = { fight: 'бой', stealth: 'скрытность', social: 'переговоры', craft: 'ремесло', survival: 'выживание', luck: 'удача' };
export { KIND_NAMES };

const timeOfDay = (h) => (h >= 6 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'day' : h >= 18 && h < 22 ? 'evening' : 'night');
export const TIME_NAMES = { morning: 'Утро', day: 'День', evening: 'Вечер', night: 'Ночь' };

export const WEATHER = {
  clear: { name: 'Ясно', icon: 'Sun' },
  rain: { name: 'Дождь', icon: 'CloudRain' },
  fog: { name: 'Туман', icon: 'CloudFog' },
  snow: { name: 'Снег', icon: 'CloudSnow' },
  storm: { name: 'Гроза', icon: 'CloudLightning' },
  ash: { name: 'Пепельный ветер', icon: 'Wind' },
};
const WEATHER_TABLE = {
  autumn: [['clear', 4], ['rain', 4], ['fog', 2], ['ash', 1]],
  winter: [['snow', 6], ['clear', 3], ['fog', 1]],
  spring: [['clear', 5], ['rain', 4], ['storm', 1]],
  summer: [['clear', 6], ['ash', 2], ['storm', 2]],
};

// Как погода меняет вылазку: поправки к броскам, стартовая угроза, дорога
export const WEATHER_MOD = {
  clear: {},
  rain: { stealth: 0.05, threat: -4, note: 'дождь глушит шаги: скрытность +5%, угроза −4' },
  fog: { stealth: 0.12, fight: -0.05, threat: -8, note: 'в тумане легче пройти незаметно: скрытность +12%, бой −5%' },
  snow: { survival: -0.08, travel: 1, note: 'снег: дорога на час дольше, выживание −8%' },
  storm: { stealth: 0.08, survival: -0.1, threat: -6, note: 'гроза: шум скрывает вас, но выживание −10%' },
  ash: { survival: -0.06, thirst: 1.3, note: 'пепельный ветер: жажда сильнее, выживание −6%' },
};
// Орда: раз в неделю шатуны стягиваются к лагерю
export const HORDE_EVERY = 7;
export const HORDE_FIRST = 7;
// Истощение локаций: каждая вылазка снимает одну находку в конце, восстановление — 1 уровень за 3 дня
export const DEPLETION_NAMES = ['нетронуто', 'добыча поредела', 'почти пусто', 'разграблено'];

class Emitter {
  constructor() { this.l = {}; }
  on(e, f) { (this.l[e] ||= []).push(f); }
  emit(e, d) { (this.l[e] || []).forEach((f) => f(d)); }
}

export class Game extends Emitter {
  constructor() {
    super();
    this.s = null;
    this.log = [];
  }

  // ---------- Жизненный цикл ----------
  hasSave() {
    try { const r = JSON.parse(localStorage.getItem(RUN_KEY)); return r && !r.over ? r : null; } catch { return null; }
  }

  load() {
    const r = this.hasSave();
    if (!r) return false;
    // старые сохранения: новые поля
    r.horde ||= { day: Math.max(HORDE_FIRST, r.day + 3), n: 0 };
    r.depl ||= {};
    r.visited ||= {};
    if (r.away === undefined) r.away = null;
    r.stats_.hordes ??= 0;
    r.stats_.scouts ??= 0;
    this.s = r;
    return true;
  }

  save() {
    try {
      if (this.s.over) localStorage.removeItem(RUN_KEY);
      else localStorage.setItem(RUN_KEY, JSON.stringify(this.s));
    } catch { /* noop */ }
  }

  clearSave() { localStorage.removeItem(RUN_KEY); }

  newRun({ character = 'drifter', daily = false } = {}) {
    const meta = getMeta();
    const dk = todayKey();
    const seed = daily ? hashString('survme-' + dk) : (Math.random() * 2 ** 32) >>> 0;
    const ch = CHARACTERS[character];
    const usePerks = !daily;
    const pl = (id) => (usePerks ? perkLevel(id) : 0);
    const s = {
      v: 1, seed, rng: seed, daily, dailyKey: daily ? dk : null, character,
      day: 1, hour: 8, hoursTotal: 0,
      stats: { health: 100, food: 80, water: 80, sanity: 85 },
      maxHealth: 100 + pl('iron') * 10,
      statuses: {},
      bag: {}, stash: {},
      capacity: 12 + pl('shoulders') * 2,
      buildings: Object.fromEntries(Object.keys(BUILDINGS).map((k) => [k, ch.startBuildings?.[k] ?? 0])),
      companions: [],
      flags: {},
      seen: {}, used: {}, cardCount: 0,
      mode: 'camp', sortie: null,
      queue: [], current: null, pendingReports: [], pendingReturn: false,
      weather: 'clear', season: 'autumn',
      lastDamage: 'wound',
      stats_: { crafted: 0, sorties: 0, cards: 0, maxCompanions: 0, found: 0, hordes: 0, scouts: 0 },
      horde: { day: HORDE_FIRST, n: 0 },
      depl: {}, visited: {}, away: null,
      noPerks: !usePerks,
      over: null,
    };
    s.stats.health = s.maxHealth;
    this.s = s;
    for (const [id, n] of Object.entries(ch.start)) this.addTo(ITEMS[id].cat === 'gear' ? 'bag' : 'stash', id, n);
    if (pl('pantry')) { this.addTo('stash', 'canned', pl('pantry')); this.addTo('stash', 'water', pl('pantry')); }
    if (pl('medic')) this.addTo('stash', 'bandage', pl('medic'));
    if (pl('scout')) this.addTo('bag', 'map', 1);
    if (pl('craft')) s.buildings.bench = 1;
    s.weather = this.rollWeather();
    if (!meta.tutorial) s.queue.push('tut_1', 'tut_2', 'tut_3', 'tut_4');
    const intros = daily ? ['intro_1', 'intro_2', 'intro_3'] : ['intro_1', 'intro_2', 'intro_3', ...ENCOUNTER_INTROS];
    if (!daily || meta.tutorial) s.queue.push(intros[randInt(s, 0, intros.length - 1)]);
    this.log = [];
    this.nextCard();
    this.save();
    this.emit('update', { log: [], fresh: true });
  }

  // ---------- Утилиты ----------
  rand() { return rngNext(this.s); }
  get tod() { return timeOfDay(this.s.hour); }
  get isNight() { return this.tod === 'night'; }
  get char() { return CHARACTERS[this.s.character]; }
  count(id, where) {
    const s = this.s;
    if (where === 'bag') return s.bag[id] || 0;
    if (where === 'stash') return s.stash[id] || 0;
    return s.mode === 'sortie' ? s.bag[id] || 0 : (s.bag[id] || 0) + (s.stash[id] || 0);
  }
  countAll(id) { return (this.s.bag[id] || 0) + (this.s.stash[id] || 0); }
  bagWeight() {
    let w = 0;
    for (const [id, n] of Object.entries(this.s.bag)) w += (ITEMS[id]?.w ?? 1) * n;
    return w;
  }
  addTo(where, id, n) {
    const box = this.s[where];
    box[id] = (box[id] || 0) + n;
  }
  removeFrom(where, id, n) {
    const box = this.s[where];
    const k = Math.min(box[id] || 0, n);
    if (k <= 0) return 0;
    box[id] -= k;
    if (box[id] <= 0) delete box[id];
    return k;
  }
  hasItem(id) { return this.count(id) > 0; }
  hasAnywhere(id) { return this.countAll(id) > 0; }

  // ---------- Условия ----------
  check(c) {
    if (!c) return true;
    const s = this.s;
    if (c.minDay && s.day < c.minDay) return false;
    if (c.maxDay && s.day > c.maxDay) return false;
    if (c.time && !c.time.includes(this.tod)) return false;
    if (c.season && !c.season.includes(s.season)) return false;
    if (c.flags && !c.flags.every((f) => s.flags[f])) return false;
    if (c.anyFlags && !c.anyFlags.some((f) => s.flags[f])) return false;
    if (c.notFlags && c.notFlags.some((f) => s.flags[f])) return false;
    if (c.has && !Object.entries(c.has).every(([id, n]) => this.count(id) >= n)) return false;
    if (c.lacks && c.lacks.some((id) => this.count(id) > 0)) return false;
    if (c.building && !Object.entries(c.building).every(([b, l]) => (s.buildings[b] || 0) >= l)) return false;
    if (c.noBuilding && c.noBuilding.some((b) => (s.buildings[b] || 0) > 0)) return false;
    if (c.companions) {
      const n = s.companions.length;
      if (c.companions.min !== undefined && n < c.companions.min) return false;
      if (c.companions.max !== undefined && n > c.companions.max) return false;
    }
    if (c.companion && !s.companions.includes(c.companion)) return false;
    if (c.noCompanion && s.companions.includes(c.noCompanion)) return false;
    if (c.stat) for (const [k, [op, v]] of Object.entries(c.stat)) {
      if (op === '<' && !(s.stats[k] < v)) return false;
      if (op === '>' && !(s.stats[k] > v)) return false;
    }
    if (c.status && !c.status.every((x) => x in s.statuses)) return false;
    if (c.noStatus && c.noStatus.some((x) => x in s.statuses)) return false;
    if (c.character && !c.character.includes(s.character)) return false;
    if (c.threat) {
      const t = s.sortie?.threat ?? 0;
      if (c.threat[0] === '>' && !(t > c.threat[1])) return false;
      if (c.threat[0] === '<' && !(t < c.threat[1])) return false;
    }
    if (c.location && s.sortie?.loc !== c.location) return false;
    if (c.weather && !c.weather.includes(s.weather)) return false;
    if (c.hordeIn) {
      const d = this.hordeIn();
      if (c.hordeIn[0] === '<' && !(d < c.hordeIn[1])) return false;
      if (c.hordeIn[0] === '>' && !(d > c.hordeIn[1])) return false;
    }
    if (c.chance !== undefined && this.rand() > c.chance) return false;
    return true;
  }

  variant(side) {
    const list = Array.isArray(side) ? side : [side];
    return list.find((v) => !v.req || this.checkReq(v.req)) || list[list.length - 1];
  }
  // req без случайности (chance в req игнорируем)
  checkReq(req) {
    if (req.chance === undefined) return this.check(req);
    const { chance, ...rest } = req;
    return this.check(rest);
  }

  // ---------- Броски ----------
  bestWeapon() {
    let best = null;
    for (const [id, it] of Object.entries(ITEMS)) {
      if (!it.weapon || !this.hasItem(id)) continue;
      if (it.ammo && this.count(it.ammo) <= 0) continue;
      if (!best || it.bonus.fight > ITEMS[best].bonus.fight) best = id;
    }
    return best;
  }

  rollChance(roll) {
    const s = this.s;
    const kind = roll.kind || 'luck';
    let p = roll.chance;
    const parts = [];
    const ch = this.char;
    p += ch.bonus?.all || 0;
    if (ch.bonus?.[kind]) p += ch.bonus[kind];
    if (!s.noPerks) p += perkLevel('luck') * 0.03;
    if (!s.noPerks && perkLevel('instinct') && (kind === 'stealth' || kind === 'survival')) p += 0.06;
    let weapon = null;
    if (kind === 'fight') {
      weapon = this.bestWeapon();
      if (weapon) { p += ITEMS[weapon].bonus.fight; parts.push(ITEMS[weapon].name); }
    }
    if (kind !== 'luck') {
      for (const [id, it] of Object.entries(ITEMS)) {
        if (it.weapon || !it.bonus?.[kind] || !this.hasItem(id)) continue;
        p += it.bonus[kind];
        parts.push(it.name);
      }
      for (const c of s.companions) {
        const b = COMPANIONS[c].bonus?.[kind];
        if (b) { p += b; parts.push(COMPANIONS[c].name); }
      }
    }
    if (s.mode === 'sortie' && kind !== 'luck') {
      const wm = WEATHER_MOD[s.weather]?.[kind];
      if (wm) { p += wm; if (wm > 0) parts.push(WEATHER[s.weather].name); }
    }
    for (const b of roll.bonus || []) {
      if (b.defense) { const d = this.defense(); p += d.add; if (d.add > 0) parts.unshift('оборона'); continue; }
      if (b.has && !this.hasItem(b.has)) continue;
      if (b.companion && !s.companions.includes(b.companion)) continue;
      if (b.character && s.character !== b.character) continue;
      if (b.flag && !s.flags[b.flag]) continue;
      p += b.add;
    }
    if ('fracture' in s.statuses) p += STATUSES.fracture.roll;
    if (s.stats.sanity < 25) p -= 0.08;
    p = Math.max(0.05, Math.min(0.95, p));
    return { p, weapon, parts };
  }

  // Оборона лагеря для орды: укрепления, ловушки, люди, подготовка
  defense() {
    const s = this.s;
    const b = s.buildings;
    const items = [];
    const add = (n, name) => { if (n) items.push([name, n]); return n; };
    let p = 0;
    p += add((b.walls || 0) * 0.12, 'укрепления');
    p += add((b.traps || 0) * 0.07, 'ловушки');
    p += add(s.companions.includes('soldier') ? 0.08 : 0, 'Борис');
    p += add(s.companions.includes('hunter') ? 0.05 : 0, 'Сокол');
    p += add(s.companions.includes('dog') ? 0.03 : 0, 'Гром');
    p += add(Math.min(4, s.companions.filter((c) => c !== 'kid').length) * 0.03, 'люди');
    p += add(s.flags.horde_trench ? 0.1 : 0, 'ров');
    p += add(s.flags.horde_spikes ? 0.08 : 0, 'колья');
    p += add(s.flags.horde_bonfire ? 0.06 : 0, 'костры');
    p += add(s.flags.horde_help ? 0.06 : 0, 'беженцы');
    return { add: p, items };
  }

  hordeIn() {
    const h = this.s.horde;
    return h ? h.day - this.s.day : 99;
  }

  hordeCard() {
    return 'horde_' + Math.min(3, (this.s.horde?.n || 0) + 1);
  }

  // Шанс отбиться — для подсказки в HUD
  hordeOdds() {
    const c = CARDS[this.hordeCard()];
    const v = this.variant(c.right);
    return v.roll ? this.rollChance(v.roll).p : null;
  }

  // ---------- Эффекты ----------
  addLog(e) { this.log.push(e); }

  // Что изменит эффект — для подсказок в интерфейсе (без бросков ГСЧ)
  summarizeFx(fx) {
    const out = [];
    if (!fx) return out;
    const s = this.s;
    for (const k of STAT_KEYS) if (fx[k]) {
      let d = fx[k];
      const max = k === 'health' ? s.maxHealth : 100;
      d = Math.max(-s.stats[k], Math.min(max - s.stats[k], d));
      out.push({ k: 'stat', s: k, d: Math.round(d), raw: fx[k] });
    }
    if (fx.give) for (const [id, n] of Object.entries(fx.give)) out.push({ k: 'item', id, n });
    if (fx.take) for (const [id, n] of Object.entries(fx.take)) {
      const have = s.mode === 'sortie' ? s.bag[id] || 0 : this.countAll(id);
      const t = Math.min(n, have);
      if (t > 0) out.push({ k: 'item', id, n: -t });
    }
    if (fx.loot) out.push({ k: 'loot', table: typeof fx.loot === 'string' ? fx.loot : fx.loot.table, n: typeof fx.loot === 'string' ? 1 : fx.loot.n || 1 });
    (fx.status || []).forEach((id) => out.push({ k: 'status', id }));
    (fx.cure || []).forEach((id) => out.push({ k: 'cure', id, active: id in s.statuses }));
    if (fx.companion && !s.companions.includes(fx.companion)) out.push({ k: 'comp', id: fx.companion });
    if (fx.loseCompanion && s.companions.length) out.push({ k: 'lose', id: fx.loseCompanion });
    if (fx.damageBuilding && Object.values(s.buildings).some((l) => l > 0)) out.push({ k: 'build' });
    if (fx.raid) out.push({ k: 'raid', n: fx.raid });
    if (fx.threat && s.sortie) out.push({ k: 'threat', d: fx.threat });
    if (fx.extend && s.sortie) out.push({ k: 'extend', n: fx.extend });
    if ((fx.flag || []).some((f) => f.startsWith('bp_') && !s.flags[f])) out.push({ k: 'bp' });
    if (fx.endSortie && s.mode === 'sortie') out.push({ k: 'home' });
    if (fx.hours) out.push({ k: 'hours', h: fx.hours });
    if (fx.next) out.push({ k: 'story' });
    if (fx.ending) out.push({ k: 'ending', id: fx.ending });
    if (fx.death) out.push({ k: 'death' });
    return out;
  }

  changeStat(k, d, cause) {
    const s = this.s;
    const max = k === 'health' ? s.maxHealth : 100;
    if (k === 'health' && d < 0 && s.mode === 'sortie') {
      let armor = 0;
      for (const [id, it] of Object.entries(ITEMS)) if (it.armor && this.hasItem(id)) armor = Math.max(armor, it.armor);
      d = Math.round(d * (1 - armor));
    }
    const before = s.stats[k];
    s.stats[k] = Math.max(0, Math.min(max, before + d));
    const real = s.stats[k] - before;
    if (k === 'health' && d < 0 && cause) s.lastDamage = cause;
    return real;
  }

  giveItem(id, n) {
    const s = this.s;
    if (s.mode === 'sortie') {
      const w = ITEMS[id].w;
      let fit = n;
      if (w > 0) fit = Math.max(0, Math.min(n, Math.floor((s.capacity - this.bagWeight()) / w)));
      if (fit > 0) { this.addTo('bag', id, fit); this.addLog({ t: 'item', id, n: fit }); s.sortie.found[id] = (s.sortie.found[id] || 0) + fit; }
      if (fit < n) this.addLog({ t: 'drop', id, n: n - fit });
    } else {
      this.addTo('stash', id, n);
      this.addLog({ t: 'item', id, n });
    }
    s.stats_.found += n;
  }

  takeItem(id, n) {
    const s = this.s;
    let left = n;
    if (s.mode === 'sortie') left -= this.removeFrom('bag', id, left);
    else { left -= this.removeFrom('stash', id, left); left -= this.removeFrom('bag', id, left); }
    const taken = n - left;
    if (taken > 0) this.addLog({ t: 'item', id, n: -taken });
    return taken;
  }

  rollLoot(table, n = 1) {
    const t = LOOT[table];
    for (let i = 0; i < n; i++) {
      const e = pickWeighted(this.s, t, (x) => x[1]);
      if (!e) continue;
      let q = randInt(this.s, e[2][0], e[2][1]);
      if (this.s.character === 'hunter' && this.s.sortie?.loc === 'forest') q += 1;
      this.giveItem(e[0], q);
    }
  }

  applyFx(fx, ctx = {}) {
    if (!fx) return;
    const s = this.s;
    for (const k of STAT_KEYS) if (fx[k]) {
      const real = this.changeStat(k, fx[k], 'wound');
      if (real) this.addLog({ t: 'stat', k, d: real });
      if (k === 'health' && fx[k] < 0) s.lastDamageCtx = ctx.title;
    }
    if (fx.give) for (const [id, n] of Object.entries(fx.give)) this.giveItem(id, n);
    if (fx.take) for (const [id, n] of Object.entries(fx.take)) this.takeItem(id, n);
    if (fx.loot) {
      const t = typeof fx.loot === 'string' ? fx.loot : fx.loot.table;
      const n = typeof fx.loot === 'string' ? 1 : fx.loot.n || 1;
      this.rollLoot(t, n);
    }
    (fx.flag || []).forEach((f) => { if (f.startsWith('bp_') && !s.flags[f]) this.addLog({ t: 'bp', id: f }); s.flags[f] = true; });
    (fx.unflag || []).forEach((f) => delete s.flags[f]);
    (fx.status || []).forEach((st) => {
      if (!(st in s.statuses)) this.addLog({ t: 'status', id: st, add: true });
      s.statuses[st] = STATUSES[st].dur;
    });
    (fx.cure || []).forEach((st) => {
      if (st in s.statuses) { delete s.statuses[st]; this.addLog({ t: 'status', id: st, add: false }); }
    });
    if (fx.companion && !s.companions.includes(fx.companion)) {
      s.companions.push(fx.companion);
      s.stats_.maxCompanions = Math.max(s.stats_.maxCompanions, s.companions.length);
      this.addLog({ t: 'comp', id: fx.companion, add: true });
    }
    if (fx.loseCompanion && s.companions.length) {
      const id = fx.loseCompanion === 'random' ? s.companions[Math.floor(this.rand() * s.companions.length)] : fx.loseCompanion;
      if (s.companions.includes(id)) {
        s.companions = s.companions.filter((c) => c !== id);
        this.addLog({ t: 'comp', id, add: false });
      }
    }
    if (fx.damageBuilding) {
      const built = Object.keys(s.buildings).filter((b) => s.buildings[b] > 0);
      const id = fx.damageBuilding === 'random' ? built[Math.floor(this.rand() * built.length)] : fx.damageBuilding;
      if (id && s.buildings[id] > 0) { s.buildings[id] -= 1; this.addLog({ t: 'build', id, d: -1 }); }
    }
    if (fx.raid) this.raid(fx.raid);
    if (fx.threat && s.sortie) {
      s.sortie.threat = Math.max(0, Math.min(100, s.sortie.threat + fx.threat));
      this.addLog({ t: 'threat', d: fx.threat });
    }
    if (fx.extend && s.sortie) s.sortie.left += fx.extend;
    if (fx.next) s.queue.unshift(fx.next);
    if (fx.endSortie && s.mode === 'sortie') s.pendingReturn = true;
    if (fx.hours) this.passHours(fx.hours);
    if (fx.ending && !s.over) s.over = { type: 'ending', ending: fx.ending, text: ENDINGS[fx.ending].text };
    if (fx.death && !s.over) s.over = { type: 'death', cause: 'event', text: fx.death };
  }

  raid(n) {
    const s = this.s;
    const reduce = 1 - 0.22 * (s.buildings.walls || 0) - 0.1 * (s.buildings.traps || 0) - (s.companions.includes('soldier') ? 0.15 : 0);
    let k = Math.max(0, Math.round(n * reduce));
    while (k-- > 0) {
      const pool = Object.entries(s.stash).filter(([id]) => ITEMS[id].cat !== 'valuable' || id === 'jewelry');
      if (!pool.length) break;
      const [id] = pickWeighted(s, pool, (x) => x[1]);
      this.removeFrom('stash', id, 1);
      this.addLog({ t: 'item', id, n: -1, raid: true });
    }
  }

  // ---------- Время ----------
  passHours(h) {
    const s = this.s;
    for (let i = 0; i < h && !s.over; i++) this.tickHour();
  }

  tickHour() {
    const s = this.s;
    const ch = this.char;
    const season = s.season;
    const exert = s.mode === 'sortie' ? 1.1 : 1;
    let foodD = 0.66 * exert, waterD = 0.86 * exert, sanD = 0.18 * (ch.sanityMul || 1);
    const warm = s.buildings.stove > 0 || this.hasAnywhere('warm_clothes');
    if (season === 'winter') {
      foodD *= 1.2;
      if (!warm) { sanD += 0.15; this.changeStat('health', -0.3, 'cold'); }
    }
    if (season === 'summer') waterD *= 1.3;
    if (s.mode === 'sortie' && WEATHER_MOD[s.weather]?.thirst) waterD *= WEATHER_MOD[s.weather].thirst;
    if (s.mode === 'camp' && this.isNight) sanD = -0.22 - (s.buildings.bed ? 0.1 : 0) - (s.companions.length ? 0.06 : 0); // сон
    this.changeStat('food', -foodD);
    this.changeStat('water', -waterD);
    this.changeStat('sanity', -sanD);
    let harmful = false;
    for (const [id, left] of Object.entries(s.statuses)) {
      const st = STATUSES[id];
      if (st.hp) { this.changeStat('health', st.hp, id); harmful = true; }
      if (st.sanity) this.changeStat('sanity', st.sanity);
      if (st.water) this.changeStat('water', -Math.abs(st.water));
      if (left !== null) {
        s.statuses[id] = left - 1;
        if (s.statuses[id] <= 0) { delete s.statuses[id]; this.addLog({ t: 'status', id, add: false, quiet: true }); }
      }
    }
    if (s.stats.food <= 0) { this.changeStat('health', -1.5, 'hunger'); harmful = true; }
    if (s.stats.water <= 0) { this.changeStat('health', -2.2, 'thirst'); harmful = true; }
    if (!harmful && s.stats.food > 30 && s.stats.water > 30) this.changeStat('health', 0.35);

    s.hour += 1;
    s.hoursTotal += 1;
    if (s.hour >= 24) s.hour = 0;
    if (s.hour === 6) this.dawn();
    this.checkDeath();
  }

  checkDeath() {
    const s = this.s;
    if (s.over) return;
    if (s.stats.health <= 0) {
      const c = s.lastDamage || 'wound';
      s.over = { type: 'death', cause: c, text: c === 'wound' && s.lastDamageCtx ? `${s.lastDamageCtx}. ${DEATH_TEXT.wound}` : DEATH_TEXT[c] || DEATH_TEXT.wound };
    } else if (s.stats.sanity <= 0) {
      s.over = { type: 'death', cause: 'sanity', text: DEATH_TEXT.sanity };
    }
  }

  rollWeather() {
    return pickWeighted(this.s, WEATHER_TABLE[this.s.season], (x) => x[1])[0];
  }

  dawn() {
    const s = this.s;
    s.day += 1;
    const prevSeason = s.season;
    s.season = SEASON_ORDER[Math.floor((s.day - 1) / SEASON_LEN) % 4];
    if (prevSeason === 'winter' && s.season === 'spring') s.flags.__survived_winter = true;
    s.weather = this.rollWeather();
    const lines = [];
    const gains = {};
    const gain = (id, n) => { if (n > 0) { this.addTo('stash', id, n); gains[id] = (gains[id] || 0) + n; } };
    const b = s.buildings;
    if (b.collector) gain('water', b.collector + (s.weather === 'rain' || s.weather === 'storm' ? 1 : 0) - (s.season === 'summer' && s.weather === 'clear' ? 1 : 0));
    if (b.garden && s.season !== 'winter') gain('veggies', b.garden + (s.season === 'summer' ? 1 : 0));
    if (b.traps && this.rand() < 0.5) gain('meat_raw', 1);
    if (b.bed) { this.changeStat('health', 3); this.changeStat('sanity', 4); lines.push('Вы выспались на лежанке.'); }
    if (b.stove) this.changeStat('sanity', s.season === 'winter' ? 4 : 2);
    // спутники
    const leaving = [];
    for (const id of s.companions) {
      const c = COMPANIONS[id];
      let fed = true;
      if (c.upkeep === 'dog') {
        if (s.day % 2 === 0) fed = this.feedOne(['meat_raw', 'meat_cooked', 'canned', 'veggies', 'berries', 'stew', 'mre']);
      } else {
        fed = this.feedOne(['veggies', 'berries', 'meat_cooked', 'canned', 'stew', 'mre', 'chocolate', 'meat_raw']) && this.feedOne(['water_dirty', 'water', 'soda', 'tea'], true);
      }
      if (!fed) {
        this.changeStat('sanity', -3);
        if (this.rand() < 0.3) { leaving.push(id); continue; }
        lines.push(`${c.name} остался голодным.`);
        continue;
      }
      if (id === 'doctor') {
        this.changeStat('health', 4);
        const st = Object.keys(s.statuses);
        if (st.length && this.rand() < 0.4) { const x = st[0]; delete s.statuses[x]; lines.push(`Марта вылечила: ${STATUSES[x].name.toLowerCase()}.`); }
      }
      if (id === 'hunter' && this.rand() < 0.6) gain('meat_raw', 1);
      if (id === 'engineer' && this.rand() < 0.6) gain('scrap', 1);
      if (id === 'kid') this.changeStat('sanity', 4);
      if (id === 'dog') this.changeStat('sanity', 2);
      if (id === 'trader' && this.rand() < 0.25) { const e = pickWeighted(s, LOOT.junk, (x) => x[1]); gain(e[0], 1); }
    }
    for (const id of leaving) {
      s.companions = s.companions.filter((c) => c !== id);
      lines.push(`${COMPANIONS[id].name} ушёл ночью — кормить было нечем.`);
    }
    if (s.season !== prevSeason) lines.unshift(seasonLine(s.season));
    if (s.day % 3 === 0) for (const k of Object.keys(s.depl)) { s.depl[k] -= 1; if (s.depl[k] <= 0) delete s.depl[k]; }
    const hd = this.hordeIn();
    if (hd === 2) lines.push('На горизонте пыль: шатуны сбиваются в орду. Через две ночи они будут здесь.');
    if (hd === 1) lines.push('Орда ближе. Завтра ночью она подойдёт к лагерю — готовьте оборону.');
    if (hd === 0) lines.push('Сегодня ночью придёт орда. Земля уже гудит от шагов.');
    if (s.season === 'winter' && !(b.stove > 0 || this.hasAnywhere('warm_clothes'))) lines.push('Холод пробирает до костей. Нужна печь или тёплая одежда.');
    s.pendingReports.push({ day: s.day, gains, lines, weather: s.weather });
  }

  feedOne(order, water = false) {
    for (const id of order) if (this.removeFrom('stash', id, 1)) return true;
    return false;
  }

  // ---------- Карты ----------
  eligibleCards(decks) {
    const s = this.s;
    return ALL_CARDS.filter((c) => {
      if (!decks.includes(c.deck)) return false;
      if (c.once && s.used[c.id]) return false;
      const last = s.seen[c.id];
      if (last !== undefined && s.cardCount - last < (c.cooldown ?? 10)) return false;
      return this.check(c.cond);
    });
  }

  drawCard() {
    const s = this.s;
    let decks, weight;
    if (s.mode === 'sortie') {
      const loc = s.sortie.loc;
      decks = [loc, 'sortie'];
      const t = s.sortie.threat;
      weight = (c) => (c.weight ?? 1) * (c.deck === loc ? 1.6 : 1) * (c.tone === 'danger' ? 1 + t / 60 : 1);
    } else {
      decks = ['camp'];
      weight = (c) => (c.weight ?? 1);
    }
    let pool = this.eligibleCards(decks);
    if (!pool.length) pool = ALL_CARDS.filter((c) => c.deck === (s.mode === 'sortie' ? 'sortie' : 'camp') && c.id.startsWith('core_') && this.check(c.cond));
    if (!pool.length) pool = [CARDS.core_quiet];
    return pickWeighted(s, pool, (c) => weight(c) * (s.seen[c.id] === undefined ? 1 : 0.3)) || pool[0];
  }

  nextCard() {
    const s = this.s;
    if (s.over) { s.current = null; return; }
    if (s.pendingReturn && s.mode === 'sortie') { s.pendingReturn = false; this.finishSortie(); return; }
    if (s.mode === 'camp' && s.pendingReports.length) {
      const reports = s.pendingReports.splice(0);
      const last = reports[reports.length - 1];
      const gains = {};
      const lines = [];
      reports.forEach((r) => { for (const [k, v] of Object.entries(r.gains)) gains[k] = (gains[k] || 0) + v; lines.push(...r.lines); });
      s.current = { t: 'report', day: last.day, gains, lines, weather: last.weather };
      return;
    }
    if (s.queue.length) {
      const id = s.queue.shift();
      if (CARDS[id]) { s.current = { t: 'card', id }; return; }
    }
    if (s.mode === 'camp' && s.away && s.hoursTotal >= s.away.back) { this.scoutReturn(); return; }
    if (s.mode === 'camp' && s.horde && (s.day > s.horde.day || (s.day === s.horde.day && s.hour >= 18))) {
      s.current = { t: 'card', id: this.hordeCard() };
      return;
    }
    if (s.mode === 'sortie') {
      if (s.sortie.threat >= 100) { s.current = { t: 'card', id: 'core_ambush' }; return; }
      if (s.sortie.left <= 0) { s.current = { t: 'sortie_end' }; return; }
    }
    const c = this.drawCard();
    s.current = { t: 'card', id: c.id };
  }

  // Подготовка карты для интерфейса
  view() {
    const s = this.s;
    const cur = s.current;
    if (!cur) return null;
    if (cur.t === 'card') {
      const c = CARDS[cur.id];
      const isStory = (c.deck === 'story' && !c.id.startsWith('horde_')) || c.id.startsWith('tut_') || c.id.startsWith('intro_');
      const mk = (side) => {
        const v = this.variant(c[side]);
        const out = { label: v.label, gated: !!v.req, now: this.summarizeFx(v.fx), preview: {} };
        if (v.roll) {
          const r = this.rollChance(v.roll);
          out.chance = r.p;
          out.kind = v.roll.kind || 'luck';
          out.helpers = r.parts;
          out.ok = this.summarizeFx(v.roll.ok?.fx);
          out.fail = this.summarizeFx(v.roll.fail?.fx);
          if (r.weapon && ITEMS[r.weapon].ammo) out.now.push({ k: 'item', id: ITEMS[r.weapon].ammo, n: -1 });
        }
        if (v.fx?.take) out.cost = v.fx.take;
        const sum = (list) => Object.fromEntries(STAT_KEYS.map((k) => [k, (list || []).filter((e) => e.k === 'stat' && e.s === k).reduce((a, e) => a + e.d, 0)]));
        const n0 = sum(out.now), ok = sum(out.ok), fl = sum(out.fail);
        for (const k of STAT_KEYS) {
          if (!n0[k] && !ok[k] && !fl[k]) continue;
          out.preview[k] = v.roll ? { now: n0[k], ok: n0[k] + ok[k], fail: n0[k] + fl[k] } : { now: n0[k] };
        }
        return out;
      };
      const hours = isStory ? 0 : s.mode === 'camp' ? 6 : 2;
      return { kind: 'card', id: c.id, title: c.title, text: c.text, icon: c.icon, tone: c.tone || 'neutral', deck: c.deck, hours, left: mk('left'), right: mk('right') };
    }
    if (cur.t === 'result') return { kind: 'result', ...cur, left: { label: 'Далее', preview: {} }, right: { label: 'Далее', preview: {} } };
    if (cur.t === 'report') {
      const w = WEATHER[cur.weather];
      return { kind: 'report', title: `День ${cur.day}`, text: cur.lines.length ? cur.lines.join(' ') : 'Рассвет. Вы всё ещё живы — это уже победа.', icon: 'Sunrise', tone: 'good', gains: cur.gains, weather: w, left: { label: 'Новый день', preview: {} }, right: { label: 'Новый день', preview: {} } };
    }
    if (cur.t === 'sortie_end') {
      const loc = LOCATIONS[s.sortie.loc];
      const w = this.bagWeight();
      const full = w >= s.capacity;
      return {
        kind: 'sortie_end', title: 'Пора назад', icon: 'Route', tone: 'neutral',
        text: full ? 'Рюкзак полон. Дальше — только жадность.' : `${loc.name} ещё хранит добычу, но угроза растёт. Рюкзак: ${w}/${s.capacity}.`,
        left: { label: 'Ещё немного', preview: {}, risk: true, now: [{ k: 'extend', n: 1 }, { k: 'threat', d: 12 }, { k: 'hours', h: 2 }] }, right: { label: 'Домой', preview: {}, now: [{ k: 'home' }, ...(this.sortieLootN() ? [{ k: 'loot', table: loc.loot, n: this.sortieLootN() }] : []), { k: 'hours', h: s.sortie.travel }] },
      };
    }
    return null;
  }

  choose(side) {
    const s = this.s;
    if (!s || s.over || !s.current) return;
    this.log = [];
    const cur = s.current;
    let result = null;
    if (cur.t === 'result' || cur.t === 'report') {
      if (cur.t === 'report') this.addLog({ t: 'day' });
      s.current = null;
      this.nextCard();
    } else if (cur.t === 'sortie_end') {
      if (side === 'left') {
        s.sortie.left += 1;
        s.sortie.threat = Math.min(100, s.sortie.threat + 12);
        this.addLog({ t: 'threat', d: 12 });
        this.nextCard();
      } else {
        this.finishSortie();
      }
    } else {
      const card = CARDS[cur.id];
      const v = this.variant(card[side]);
      s.seen[card.id] = s.cardCount;
      s.cardCount += 1;
      s.stats_.cards += 1;
      if (card.once) s.used[card.id] = true;
      markSeen(card.id);
      if (card.id === 'tut_4') { getMeta().tutorial = true; saveMeta(); }
      this.applyFx(v.fx, card);
      if (card.id.startsWith('horde_')) this.hordeDone();
      let outcome = null;
      let success = null;
      if (v.roll && !s.over) {
        const r = this.rollChance(v.roll);
        if (r.weapon && ITEMS[r.weapon].ammo) {
          const ammo = ITEMS[r.weapon].ammo;
          this.takeItem(ammo, 1);
        }
        success = this.rand() < r.p;
        outcome = success ? v.roll.ok : v.roll.fail;
        this.applyFx(outcome?.fx, card);
        if (card.id.startsWith('horde_') && success) s.stats_.hordesWon = (s.stats_.hordesWon || 0) + 1;
      }
      const text = outcome?.text || v.text;
      const isStory = (card.deck === 'story' && !card.id.startsWith('horde_')) || card.id.startsWith('tut_') || card.id.startsWith('intro_');
      if (!s.over && !isStory) {
        if (s.mode === 'camp') this.passHours(6);
        else if (s.sortie) { this.passHours(2); s.sortie.left -= 1; s.sortie.cards += 1; }
      }
      if (s.mode === 'camp' && s.sortie === null && !isStory) { /* noop */ }
      if (text && !s.over) {
        s.current = { t: 'result', title: card.title, text, icon: success === false ? 'TriangleAlert' : success ? 'Sparkles' : card.icon, tone: success === false ? 'danger' : success ? 'good' : card.tone || 'neutral', log: this.log.slice(), success };
      } else {
        s.current = null;
        this.nextCard();
      }
      result = { success, text };
      if (s.over && text) s.over.lastText = text;
    }
    this.checkDeath();
    this.save();
    this.emit('update', { log: this.log, result });
  }

  hordeDone() {
    const s = this.s;
    s.horde.n += 1;
    s.horde.day = s.day + HORDE_EVERY;
    s.stats_.hordes += 1;
    ['horde_trench', 'horde_spikes', 'horde_bonfire', 'horde_help'].forEach((f) => delete s.flags[f]);
  }

  // ---------- Разведка спутником ----------
  scoutState(id, loc) {
    const s = this.s;
    const L = LOCATIONS[loc];
    const st = this.locationState(loc);
    const c = COMPANIONS[id];
    if (!c || !s.companions.includes(id) || st.hidden) return { ok: false, why: ['недоступно'], risk: 0, hours: 0, n: 0 };
    const why = [];
    if (s.away) why.push(`${COMPANIONS[s.away.id].name} уже в пути`);
    if (id === 'kid') why.push('Лиза слишком мала');
    if (s.mode !== 'camp') why.push('только из лагеря');
    if (L.req?.item && !this.count(L.req.item, 'stash')) why.push(`нужен ${ITEMS[L.req.item].name.toLowerCase()} в схроне`);
    if (L.minDay && s.day < L.minDay) why.push(`с ${L.minDay}-го дня`);
    const skill = { hunter: 0.5, soldier: 0.55, dog: 0.7, engineer: 1, doctor: 1.1, trader: 0.9 }[id] ?? 1;
    const risk = Math.min(0.6, L.danger * 0.07 * skill + (this.isNight ? 0.05 : 0));
    const hours = L.travel * 2 + 6 + (WEATHER_MOD[s.weather]?.travel || 0) * 2;
    const n = 2 + (id === 'hunter' && loc === 'forest' ? 1 : 0) + (id === 'engineer' && loc === 'factory' ? 1 : 0) + (id === 'trader' && loc === 'supermarket' ? 1 : 0) - Math.min(2, s.depl[loc] || 0);
    return { ok: why.length === 0, why, risk, hours, n: Math.max(1, n) };
  }

  sendScout(id, loc) {
    const s = this.s;
    const st = this.scoutState(id, loc);
    if (!st.ok) return false;
    s.companions = s.companions.filter((c) => c !== id);
    s.away = { id, loc, back: s.hoursTotal + st.hours, risk: st.risk, n: st.n };
    s.stats_.scouts += 1;
    s.depl[loc] = Math.min(3, (s.depl[loc] || 0) + 1);
    this.save();
    this.emit('update', { log: [], quiet: true, scout: id });
    return true;
  }

  scoutReturn() {
    const s = this.s;
    const a = s.away;
    s.away = null;
    const c = COMPANIONS[a.id];
    const L = LOCATIONS[a.loc];
    this.log = [];
    const r = this.rand();
    let text, tone = 'good', success = true, icon = 'Footprints';
    if (r < a.risk * 0.35) {
      text = `${c.name} не вернулся из места «${L.name}». Только к вечеру вы понимаете, что ждать больше нечего.`;
      tone = 'danger'; success = false; icon = 'Skull';
      this.changeStat('sanity', -12);
      this.addLog({ t: 'stat', k: 'sanity', d: -12 });
      this.addLog({ t: 'comp', id: a.id, add: false });
    } else {
      s.companions.push(a.id);
      if (r < a.risk) {
        text = `${c.name} вернулся из места «${L.name}» хромая и с полупустым мешком. Нарвался на кого-то, но ушёл.`;
        tone = 'danger'; success = false;
        this.rollLoot(L.loot, Math.max(1, a.n - 1));
      } else {
        text = `${c.name} вернулся из места «${L.name}». Мешок тяжёлый, на лице — усталая улыбка.`;
        this.rollLoot(L.loot, a.n);
        if (this.rand() < 0.25) this.rollLoot('rare', 1);
      }
    }
    s.current = { t: 'result', title: icon === 'Skull' ? 'Пустое место у огня' : 'Разведка', text, icon, tone, log: this.log.slice(), success, scout: a.id };
  }

  // ---------- Предметы ----------
  useItem(id, from) {
    const s = this.s;
    const it = ITEMS[id];
    if (!it?.use || s.over) return false;
    const where = from || (s.mode === 'sortie' ? 'bag' : (s.stash[id] ? 'stash' : 'bag'));
    if (s.mode === 'sortie' && where !== 'bag') return false;
    if (!this.removeFrom(where, id, 1)) return false;
    this.log = [];
    const u = it.use;
    const mul = it.cat === 'med' ? this.char.medMul || 1 : 1;
    for (const k of STAT_KEYS) if (u[k]) {
      const real = this.changeStat(k, u[k] > 0 ? Math.round(u[k] * mul) : u[k], 'wound');
      if (real) this.addLog({ t: 'stat', k, d: real });
    }
    (u.cure || []).forEach((st) => { if (st in s.statuses) { delete s.statuses[st]; this.addLog({ t: 'status', id: st, add: false }); } });
    if (u.capacity) { s.capacity += u.capacity; this.addLog({ t: 'cap', d: u.capacity }); }
    if (it.risk && this.rand() < it.risk.p) {
      if (!(it.risk.status in s.statuses)) this.addLog({ t: 'status', id: it.risk.status, add: true });
      s.statuses[it.risk.status] = STATUSES[it.risk.status].dur;
    }
    this.checkDeath();
    this.save();
    this.emit('update', { log: this.log, used: id });
    return true;
  }

  moveItem(id, to, n = 1) {
    const s = this.s;
    if (s.mode === 'sortie') return false;
    const from = to === 'bag' ? 'stash' : 'bag';
    let k = Math.min(n, s[from][id] || 0);
    if (to === 'bag') {
      const w = ITEMS[id].w;
      if (w > 0) k = Math.min(k, Math.floor((s.capacity - this.bagWeight()) / w));
    }
    if (k <= 0) return false;
    this.removeFrom(from, id, k);
    this.addTo(to, id, k);
    this.save();
    this.emit('update', { log: [], quiet: true });
    return true;
  }

  // Быстрые сборы: оружие, патроны, снаряжение, аптечка, по 1-2 еды и воды
  autoPack() {
    const s = this.s;
    if (s.mode !== 'camp') return 0;
    let moved = 0;
    const take = (id, n) => { const before = s.bag[id] || 0; if (n > 0) this.moveItemQuiet(id, n); moved += (s.bag[id] || 0) - before; };
    const weapons = Object.keys(ITEMS).filter((id) => ITEMS[id].weapon && id !== 'molotov' && this.countAll(id) > 0).sort((a, b) => ITEMS[b].bonus.fight - ITEMS[a].bonus.fight);
    if (weapons[0] && !s.bag[weapons[0]]) take(weapons[0], 1);
    take('ammo', s.stash.ammo || 0);
    take('molotov', Math.min(2, s.stash.molotov || 0));
    for (const id of ['flashlight', 'gasmask', 'lockpick', 'map', 'binoculars', 'geiger', 'keycard']) if (!s.bag[id]) take(id, 1);
    const armor = ['armor', 'leather_armor'].find((id) => this.countAll(id) > 0);
    if (armor && !s.bag.armor && !s.bag.leather_armor) take(armor, 1);
    const bagHas = (cat) => Object.keys(s.bag).filter((id) => ITEMS[id].cat === cat).reduce((a, id) => a + s.bag[id], 0);
    const best = (cat, pref) => pref.find((id) => s.stash[id]);
    for (let i = bagHas('med'); i < 2; i++) { const id = best('med', ['bandage', 'medkit', 'painkillers']); if (id) take(id, 1); }
    for (let i = bagHas('water'); i < 2; i++) { const id = best('water', ['water', 'soda', 'tea', 'water_dirty']); if (id) take(id, 1); }
    for (let i = bagHas('food'); i < 2; i++) { const id = best('food', ['canned', 'meat_cooked', 'mre', 'chocolate', 'veggies', 'stew']); if (id) take(id, 1); }
    this.save();
    this.emit('update', { log: [], quiet: true });
    return moved;
  }

  moveItemQuiet(id, n) {
    const s = this.s;
    let k = Math.min(n, s.stash[id] || 0);
    const w = ITEMS[id].w;
    if (w > 0) k = Math.min(k, Math.floor((s.capacity - this.bagWeight()) / w));
    if (k <= 0) return;
    this.removeFrom('stash', id, k);
    this.addTo('bag', id, k);
  }

  dropItem(id) {
    const s = this.s;
    if (s.mode !== 'sortie') return false;
    this.removeFrom('bag', id, 1);
    this.save();
    this.emit('update', { log: [], quiet: true });
    return true;
  }

  // ---------- Крафт и постройки ----------
  recipeState(r) {
    const s = this.s;
    if (r.bp && !s.flags[r.bp]) return { hidden: true };
    const benchOk = (s.buildings.bench || 0) >= (r.bench || 0);
    const have = Object.fromEntries(Object.keys(r.in).map((id) => [id, this.countAll(id)]));
    const enough = Object.entries(r.in).every(([id, n]) => have[id] >= n);
    return { hidden: false, benchOk, enough, have, can: benchOk && enough && s.mode === 'camp' };
  }

  spend(cost) {
    for (const [id, n] of Object.entries(cost)) {
      let left = n;
      left -= this.removeFrom('stash', id, left);
      left -= this.removeFrom('bag', id, left);
      this.addLog({ t: 'item', id, n: -n, quiet: true });
    }
  }

  craft(rid) {
    const r = RECIPES.find((x) => x.id === rid);
    const st = this.recipeState(r);
    if (!st.can) return false;
    this.log = [];
    this.spend(r.in);
    for (const [id, n] of Object.entries(r.out)) { this.addTo('stash', id, n); this.addLog({ t: 'item', id, n }); }
    this.s.stats_.crafted += 1;
    this.passHours(r.hours || 1);
    this.save();
    this.emit('update', { log: this.log, crafted: rid });
    return true;
  }

  buildState(id) {
    const s = this.s;
    const b = BUILDINGS[id];
    const lvl = s.buildings[id] || 0;
    if (lvl >= b.levels.length) return { max: true, lvl };
    const cost = b.levels[lvl];
    const have = Object.fromEntries(Object.keys(cost).map((k) => [k, this.countAll(k)]));
    const enough = Object.entries(cost).every(([k, n]) => have[k] >= n);
    const benchOk = (s.buildings.bench || 0) >= (b.bench || 0);
    return { lvl, cost, have, enough, benchOk, can: enough && benchOk && s.mode === 'camp', hours: Math.ceil(b.hours * (this.char.buildMul || 1)) };
  }

  build(id) {
    const st = this.buildState(id);
    if (!st.can) return false;
    this.log = [];
    this.spend(st.cost);
    this.s.buildings[id] = st.lvl + 1;
    this.addLog({ t: 'build', id, d: 1 });
    this.passHours(st.hours);
    this.save();
    this.emit('update', { log: this.log, built: id });
    return true;
  }

  // ---------- Вылазки ----------
  // Находки, которые ждут в конце вылазки при возвращении домой
  sortieLootN() {
    const so = this.s.sortie;
    if (!so) return 0;
    return Math.max(0, 1 + Math.floor(so.cards / 2) - (so.depl || 0) + (so.first ? 1 : 0) + (so.night ? 1 : 0));
  }

  locationState(id) {
    const s = this.s;
    const L = LOCATIONS[id];
    if (L.req?.flag && !s.flags[L.req.flag]) return { hidden: true };
    const locked = [];
    if (L.minDay && s.day < L.minDay) locked.push(`с ${L.minDay}-го дня`);
    if (L.req?.item && !this.count(L.req.item, 'bag')) locked.push(`нужен ${ITEMS[L.req.item].name.toLowerCase()} в рюкзаке`);
    if (s.current?.id?.startsWith('horde_')) locked.push('орда у ворот');
    let travel = L.travel - (this.count('map', 'bag') ? 1 : 0) + (WEATHER_MOD[s.weather]?.travel || 0);
    if (s.buildings.car) travel = Math.ceil(travel / 2);
    travel = Math.max(1, travel);
    const depl = s.depl?.[id] || 0;
    const first = !s.visited?.[id];
    return { hidden: false, locked, travel, depl, first, ok: locked.length === 0 && s.mode === 'camp' };
  }

  startSortie(id) {
    const s = this.s;
    const st = this.locationState(id);
    if (!st.ok) return false;
    const L = LOCATIONS[id];
    this.log = [];
    s.current = null;
    s.mode = 'sortie';
    const night = this.isNight;
    s.sortie = { loc: id, left: randInt(s, L.length[0], L.length[1]), threat: Math.max(0, L.danger * 7 + (night ? 15 : 0) + (WEATHER_MOD[s.weather]?.threat || 0)), cards: 0, found: {}, travel: st.travel, startHour: s.hoursTotal, night, first: st.first, depl: st.depl };
    s.stats_.sorties += 1;
    if (id === 'military') s.flags.__visited_military = true;
    this.passHours(st.travel);
    if (this.isNight && s.sortie) s.sortie.threat = Math.min(100, s.sortie.threat + 10);
    this.nextCard();
    this.save();
    this.emit('update', { log: this.log, sortie: 'start' });
    return true;
  }

  retreat() {
    const s = this.s;
    if (s.mode !== 'sortie' || s.over) return;
    this.log = [];
    if (s.sortie.threat >= 60 && this.rand() < 0.4) {
      this.changeStat('health', -8, 'wound');
      s.lastDamageCtx = 'Погоня при отступлении';
      this.addLog({ t: 'stat', k: 'health', d: -8 });
    }
    this.finishSortie(true);
    this.checkDeath();
    this.save();
    this.emit('update', { log: this.log, sortie: 'end' });
  }

  finishSortie(fled = false) {
    const s = this.s;
    const sortie = s.sortie;
    if (!sortie) return;
    if (!fled) { const n = this.sortieLootN(); if (n > 0) this.rollLoot(LOCATIONS[sortie.loc].loot, n); }
    s.visited[sortie.loc] = (s.visited[sortie.loc] || 0) + 1;
    s.depl[sortie.loc] = Math.min(3, (s.depl[sortie.loc] || 0) + 1);
    this.passHours(sortie.travel);
    if (s.over) return;
    s.mode = 'camp';
    // разгрузка ресурсов и ценностей в схрон
    const unloaded = {};
    for (const [id, n] of Object.entries(s.bag)) {
      const cat = ITEMS[id].cat;
      if (cat === 'res' || cat === 'valuable' || id === 'backpack_big') { this.removeFrom('bag', id, n); this.addTo('stash', id, n); unloaded[id] = n; }
    }
    const found = sortie.found;
    const L = LOCATIONS[sortie.loc];
    s.sortie = null;
    const lines = [];
    const n = Object.values(found).reduce((a, b) => a + b, 0);
    lines.push(n ? `Вылазка в «${L.name}» окончена. Ресурсы перенесены в схрон.` : `Вы вернулись из «${L.name}» почти ни с чем.`);
    if (!fled && sortie.first) lines.push('Новое место — нетронутые углы.');
    if (!fled && (sortie.depl || 0) >= 2) lines.push('Здесь уже почти всё вынесли — стоит поискать другие места.');
    s.current = { t: 'result', title: 'Дома', text: lines.join(' '), icon: 'Tent', tone: 'good', log: Object.entries(found).map(([id, k]) => ({ t: 'item', id, n: k })), success: null, back: true };
    this.emit('sortie', 'end');
  }
}

function seasonLine(season) {
  return {
    autumn: 'Пришла осень. Дожди и короткие дни.',
    winter: 'Пришла зима. Без тепла долго не протянуть.',
    spring: 'Весна. Снег сходит, обнажая то, что спрятала зима.',
    summer: 'Лето. Жара — береги воду.',
  }[season];
}

export const game = new Game();
export { PERKS };
