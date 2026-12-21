// Интерфейс: экраны, свайп-карты, HUD, листы инвентаря/лагеря/карты, меню.
import { game, STAT_INFO, WEATHER, KIND_NAMES, WEATHER_MOD, DEPLETION_NAMES } from '../core/engine.js';
import { ITEMS, STATUSES, CATEGORIES, CAT_ORDER } from '../data/items.js';
import { LOCATIONS, BUILDINGS, RECIPES, COMPANIONS, CHARACTERS, PERKS, ENDINGS, SEASONS, BLUEPRINTS } from '../data/world.js';
import { ALL_CARDS } from '../data/cards/index.js';
import { getMeta, saveMeta, buyPerk, unlockChar, finishRun, ACHIEVEMENTS, todayKey } from '../core/meta.js';
import { icon } from './icons.js';
import { itemArt } from './items-art.js';
const sico = (id, size = 18) => itemArt('st_' + id, size) || icon(STATUSES[id].icon, { size: Math.round(size * 0.7) });
const CAT_ART = { food: 'canned', water: 'water', med: 'medkit', mind: 'cigarettes', gear: 'knife', res: 'scrap', valuable: 'jewelry' };
const iico = (id, size = 24) => itemArt(id, size) || icon(ITEMS[id]?.icon || 'Package', { size: Math.round(size * 0.6) });
import { art, installArtDefs } from './art.js';
import { glyph, dial, tally, installNoise, statIcon } from './glyphs.js';
import { audio, haptic } from './audio.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pad = (n, k = 2) => String(n).padStart(k, '0');
const STAT_KEYS = ['health', 'food', 'water', 'sanity'];
const VOLUMES = [['volMaster', 'master', 'Volume2', 'Общая'], ['volMusic', 'music', 'Music', 'Музыка'], ['volSfx', 'sfx', 'Hand', 'Эффекты'], ['volAmb', 'amb', 'CloudRain', 'Окружение']];
const lastVol = {}; // куда вернуть ползунок после выключения иконкой
const STAT_C = { health: 'var(--health)', food: 'var(--food)', water: 'var(--water)', sanity: 'var(--sanity)' };
const CAT_COLOR = { food: '#dc9640', water: '#5eaccb', med: '#e0503f', mind: '#a08ade', gear: '#e8763a', res: '#a99c86', valuable: '#e2b55a' };
const TONE = {
  neutral: ['#e8763a', 'Событие'], danger: ['#e0503f', 'Опасность'], good: ['#b7bf7c', 'Удача'], mystic: ['#ad98e4', 'Знак'],
  trade: ['#e2b55a', 'Сделка'], people: ['#8fb2ba', 'Люди'], nature: ['#a9b86a', 'Природа'],
};
const DANGER_C = ['', '#a3ab6c', '#e2b55a', '#e8763a', '#e0503f', '#b0281c'];
const CARD_NO = Object.fromEntries(ALL_CARDS.map((c, i) => [c.id, i + 1]));
const VERSION = '1.1';

// портреты/иллюстрации для неигровых карт
const BUILD_ART = { bench: 'workbench', collector: 'water', garden: 'tree', traps: 'wolves', walls: 'house', bed: 'tent', stove: 'fire', radio: 'radio', car: 'car' };
const COMP_ART = { dog: ['dog', 'camp'], doctor: ['medic', 'camp'], hunter: ['gunman', 'forest'], engineer: ['workbench', 'industrial'], soldier: ['soldier', 'road'], kid: ['child', 'camp'], trader: ['trader', 'road'] };
const CHAR_ART = { drifter: ['walker', 'road', 'neutral'], medic: ['medic', 'city', 'people'], soldier: ['soldier', 'industrial', 'danger'], mechanic: ['workbench', 'industrial', 'trade'], hunter: ['wolves', 'forest', 'nature'] };
const LOC_SCENE = { suburbs: 'suburbs', supermarket: 'city', forest: 'forest', hospital: 'city', factory: 'industrial', police: 'city', metro: 'tunnel', military: 'industrial', tower: 'field' };
const LOC_ART = { suburbs: 'house', supermarket: 'building', forest: 'tree', hospital: 'building', factory: 'gear', police: 'carLights', metro: 'train', military: 'hazard', tower: 'tower' };
// координаты на карте местности (viewBox 340×230)
const MAP_POS = { camp: [168, 128], suburbs: [112, 92], supermarket: [236, 98], forest: [58, 168], hospital: [268, 54], factory: [292, 160], police: [196, 40], metro: [126, 36], military: [42, 52], tower: [262, 206] };

const MAP_SHORT = { police: 'Участок', military: 'Военная база' };
// ступени угрозы: с 60% при отступлении может догнать погоня, на 100% — засада
const THREAT_TIERS = [
  { at: 0, name: 'тихо', c: 'var(--olive)' },
  { at: 30, name: 'настороже', c: 'var(--gold)' },
  { at: 60, name: 'опасно', c: 'var(--ember)', warn: 'Угроза высокая: при отступлении может догнать погоня' },
  { at: 85, name: 'засада близко', c: 'var(--blood)', warn: 'Угроза почти 100%: дальше — засада' },
];
const threatTier = (t) => THREAT_TIERS.reduce((a, x, i) => (t >= x.at ? i : a), 0);
let lastThreat = null;

let world = null;
let app = null;
let busy = false;
let cardKey = '';
let sheet = null;
let lastMode = null;
let lastArt = { id: 'start', icon: 'Flame', deck: 'camp' };

export function initApp(w) {
  world = w;
  app = $('#app');
  installNoise();
  installArtDefs();
  const m = getMeta();
  for (const [k, ch] of VOLUMES) audio.setVolume(ch, m.settings[k]);
  audio.prewarm();
  game.on('update', onUpdate);
  window.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
  // при низком здоровье сердце стучит восемь раз, потом лишь изредка напоминает о себе
  let beats = 0;
  setInterval(() => {
    if (!game.s || game.s.over || !$('.screen.game') || game.s.stats.health >= 25) { beats = 0; return; }
    if (beats++ < 8 || beats % 6 === 0) { audio.play('heart'); if (getMeta().settings.haptics) haptic([30, 120, 20]); }
  }, 1600);
  showMenu();
}

// =================== Главное меню ===================
function showMenu() {
  closeSheet(true);
  lastThreat = null;
  audio.setThreat(0);
  document.body.style.setProperty('--threat', '0');
  document.body.classList.remove('threat-high');
  const m = getMeta();
  const save = game.hasSave();
  const dk = todayKey();
  const dailyBest = m.daily[dk];
  world.setLocation('camp');
  world.setTime(19.6);
  world.setWeather('clear');
  world.setCamp({ buildings: { walls: 1, bench: 1 }, companions: [] });
  audio.setEnv({ mode: 'camp', weather: 'clear' });
  const seen = Object.keys(m.seen).length;
  const items = [];
  if (save) items.push(['continue', 'Продолжить', `день ${save.day}`, 'Play', true]);
  items.push(['new', 'Новый забег', `${Object.values(m.chars).filter(Boolean).length}/${Object.keys(CHARACTERS).length} выживших`, 'Footprints', !save]);
  items.push(['daily', 'Забег дня', dailyBest ? `рекорд ${dailyBest} дн.` : dk.split('-').reverse().slice(0, 2).join('.'), 'CalendarDays', false]);
  app.innerHTML = `
  <div class="screen menu">
    <div class="menu-head">
      <div class="label fade-in">Дневник выжившего · запись № ${pad(m.runs + 1, 3)}</div>
      <h1 class="title fade-in d1"><span>SURV</span><span class="t2">ME</span></h1>
      <div class="subtitle fade-in d2">каждый выбор — последний</div>
      <div class="menu-stats fade-in d3">
        <div><span class="label">Рекорд</span><b>${m.best.days}<small class="label"> дн.</small></b></div>
        <div><span class="label">Наследие</span><b class="gold" id="menu-points">${m.points}</b></div>
        <div><span class="label">Забегов</span><b>${m.runs}</b></div>
      </div>
    </div>
    <div>
      <div class="mlist">
        ${items.map(([a, nm, sub, ic, hot], i) => `<button class="mitem fade-in d${i + 3} ${hot ? 'hot' : ''}" data-a="${a}">${icon(ic, { size: 20 })}<span class="nm">${nm}</span><span class="sub">${sub}</span></button>`).join('')}
      </div>
      <div class="mrow fade-in d6">
        <button class="btn" data-a="legacy">${icon('Sparkles', { size: 17 })}Наследие</button>
        <button class="btn" data-a="ach">${icon('Trophy', { size: 17 })}Награды</button>
        <button class="btn" data-a="chron">${icon('ScrollText', { size: 17 })}Летопись</button>
      </div>
      <div class="menu-foot fade-in d6"><span>v${VERSION}</span><span>архив ${seen}/${ALL_CARDS.length}</span></div>
    </div>
  </div>`;
  app.querySelector('.menu').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    audio.unlock();
    audio.play('tap');
    const a = b.dataset.a;
    if (a === 'continue') { game.load(); enterGame(); }
    if (a === 'new') { if (save) return confirmSheet('Начать заново?', `Текущий забег (день ${save.day}) будет потерян.`, 'Начать', () => openCharSelect()); openCharSelect(); }
    if (a === 'daily') {
      const go = () => { game.newRun({ character: 'drifter', daily: true }); enterGame(); };
      if (save) return confirmSheet('Забег дня?', `Один мир для всех на сегодня. Текущий забег (день ${save.day}) будет потерян.`, 'Начать', go);
      go();
    }
    if (a === 'legacy') openLegacy();
    if (a === 'ach') openAchievements();
    if (a === 'chron') openChronicle();
  });
}

function confirmSheet(title, text, yes, onYes, danger = true) {
  openSheet({
    title,
    render: (body) => { body.innerHTML = `<div class="note">${icon('TriangleAlert', { size: 15 })}<span>${esc(text)}</span></div>`; },
    foot: () => `<div style="display:flex;gap:8px"><button class="btn big ghost" data-no>Отмена</button><button class="btn big ${danger ? 'danger' : 'primary'}" data-yes>${esc(yes)}</button></div>`,
    onFoot: (e) => {
      if (e.target.closest('[data-no]')) closeSheet();
      if (e.target.closest('[data-yes]')) { closeSheet(true); onYes(); }
    },
  });
}

function charArt(id) {
  const [subject, scene, tone] = CHAR_ART[id] || ['stranger', 'road', 'neutral'];
  return art({ id: 'char_' + id, subject, scene, tone });
}

function kitTags(start) {
  return Object.entries(start).map(([it, n], i) => `<span class="kt" style="--r:${((i * 37) % 9) - 4}deg">${iico(it, 40)}${n > 1 ? `<b>×${n}</b>` : ''}<em>${ITEMS[it].name}</em></span>`).join('');
}

function openCharSelect() {
  const ids = Object.keys(CHARACTERS);
  let sel = 'drifter';
  let built = false;
  openSheet({
    title: 'Кто вы?',
    sub: () => `<span class="hl">${icon('Sparkles', { size: 11 })} ${getMeta().points}</span> очков наследия`,
    render: (body) => {
      const m = getMeta();
      if (!built || body.dataset.v !== JSON.stringify(m.chars)) {
        built = true;
        body.dataset.v = JSON.stringify(m.chars);
        body.innerHTML = `<div class="chars">${ids.map((id, i) => {
          const c = CHARACTERS[id];
          const open = m.chars[id];
          return `<div class="pcard ${open ? '' : 'locked'}" data-c="${id}" style="--r:${[-1.2, 0.9, -0.6, 1.3, -0.9][i % 5]}deg">
            <div class="tape" style="--tr:${[-3, 2, -1, 3][i % 4]}deg"></div>
            <div class="photo">${charArt(id)}</div>
            ${open ? '' : `<div class="lock"><div class="stamp">${icon('Lock', { size: 15 })} ${c.cost}</div><small>очков наследия</small></div>`}
            <h3>${c.name}</h3><p>${c.desc}</p><div class="kit-h">в рюкзаке</div><div class="kit">${kitTags(c.start)}</div>
          </div>`;
        }).join('')}</div><div class="dots">${ids.map(() => '<i></i>').join('')}</div>`;
        const strip = body.querySelector('.chars');
        const update = () => {
          const mid = strip.scrollLeft + strip.clientWidth / 2;
          let best = 0, bd = 1e9;
          $$('.pcard', strip).forEach((el, i) => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
          if (ids[best] !== sel) { sel = ids[best]; audio.play('tap'); }
          $$('.dots i', body).forEach((d, i) => d.classList.toggle('on', i === best));
          $$('.pcard', strip).forEach((el, i) => el.classList.toggle('sel', i === best));
          refreshFoot();
        };
        strip.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
        requestAnimationFrame(() => {
          const el = strip.querySelector(`[data-c="${sel}"]`);
          strip.scrollLeft = el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2;
          update();
        });
        body.onclick = (e) => {
          const c = e.target.closest('[data-c]');
          if (c) c.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        };
      }
    },
    foot: () => {
      const m = getMeta();
      const c = CHARACTERS[sel];
      if (m.chars[sel]) return `<button class="btn big primary" style="width:100%" data-go>${icon('Footprints', { size: 18 })}Начать · ${c.name}</button>`;
      const can = m.points >= c.cost;
      return `<button class="btn big ${can ? 'primary' : ''}" style="width:100%" data-unlock ${can ? '' : 'disabled'}>${icon('Lock', { size: 17 })}Открыть за ${c.cost}${can ? '' : ` · нужно ещё ${c.cost - m.points}`}</button>`;
    },
    onFoot: (e) => {
      if (e.target.closest('[data-unlock]')) { if (unlockChar(sel)) { audio.play('good'); flash('good'); toast(`Открыт: ${CHARACTERS[sel].name}`, 'Sparkles', 'gold'); refreshSheet(); } return; }
      if (e.target.closest('[data-go]')) { closeSheet(true); game.newRun({ character: sel }); enterGame(); }
    },
  });
}

function openLegacy() {
  let tab = 'perks';
  openSheet({
    title: 'Наследие',
    sub: () => `<span class="hl">${icon('Sparkles', { size: 11 })} ${getMeta().points}</span> очков · даются за дни, награды и концовки`,
    tabs: [['perks', 'Навыки'], ['chars', 'Выжившие']],
    tab: () => tab,
    onTab: (t) => (tab = t),
    render: (body) => {
      const m = getMeta();
      if (tab === 'perks') {
        body.innerHTML = Object.entries(PERKS).map(([id, p], i) => {
          const l = m.perks[id] || 0;
          const max = l >= p.max;
          const cost = p.cost[l];
          return `<div class="perk" style="animation-delay:${i * 30}ms"><div class="slot" style="--c:${l ? '#e2b55a' : '#6e6558'}">${icon(p.icon, { size: 20 })}</div>
            <div class="main"><div class="nm">${p.name}<span class="pips">${Array.from({ length: p.max }, (_, k) => `<i class="${k < l ? 'on' : ''}"></i>`).join('')}</span></div>
            <div class="ds">${p.desc(max ? l : l + 1)}</div></div>
            ${max ? `<span class="tag ok">${icon('Check', { size: 12 })}макс.</span>` : `<button class="btn sm ${m.points >= cost ? 'primary' : ''}" data-perk="${id}" ${m.points >= cost ? '' : 'disabled'}>${icon('Sparkles', { size: 13 })}${cost}</button>`}
          </div>`;
        }).join('') + `<div class="note">${icon('Info', { size: 14 })}<span>Навыки не действуют в забеге дня: там все равны.</span></div>`;
      } else {
        body.innerHTML = Object.entries(CHARACTERS).map(([id, c], i) => `<div class="bcard" style="animation-delay:${i * 30}ms"><div class="thumb ${m.chars[id] ? '' : 'off'}">${charArt(id)}</div>
          <div class="main"><div class="name">${c.name}${m.chars[id] ? `<span class="tag ok">${icon('Check', { size: 12 })}открыт</span>` : ''}</div><div class="desc">${c.desc}</div>
          ${m.chars[id] ? '' : `<div class="row-end"><button class="btn sm ${m.points >= c.cost ? 'primary' : ''}" data-unlock="${id}" ${m.points >= c.cost ? '' : 'disabled'}>${icon('Sparkles', { size: 13 })}${c.cost}</button></div>`}</div></div>`).join('');
      }
      body.onclick = (e) => {
        const p = e.target.closest('[data-perk]');
        if (p && buyPerk(p.dataset.perk)) { audio.play('good'); haptic(15); refreshSheet(); refreshMenuPoints(); }
        const u = e.target.closest('[data-unlock]');
        if (u && unlockChar(u.dataset.unlock)) { audio.play('good'); refreshSheet(); refreshMenuPoints(); }
      };
    },
  });
}

function refreshMenuPoints() {
  const pts = $('#menu-points');
  if (pts) pts.textContent = getMeta().points;
}

function openAchievements() {
  openSheet({
    title: 'Награды',
    sub: () => `${Object.keys(getMeta().achievements).length} из ${Object.keys(ACHIEVEMENTS).length} получено`,
    render: (body) => {
      const m = getMeta();
      body.innerHTML = `<div class="achs">${Object.entries(ACHIEVEMENTS).map(([id, a], i) => `<div class="ach ${m.achievements[id] ? 'on' : 'off'} fade-in" style="animation-delay:${i * 25}ms">${icon(m.achievements[id] ? a.icon : 'Lock', { size: 20 })}<b>${a.name}</b><span>${a.desc}</span></div>`).join('')}</div>`;
    },
  });
}

function openChronicle() {
  openSheet({
    title: 'Летопись',
    sub: () => `Забегов: ${getMeta().runs} · лучший — ${getMeta().best.days} дн.`,
    render: (body) => {
      const m = getMeta();
      const seen = Object.keys(m.seen).length;
      const total = ALL_CARDS.filter((c) => !c.id.startsWith('tut_')).length;
      body.innerHTML = `
        <div class="sec">Концовки</div>
        <div class="achs">${Object.entries(ENDINGS).map(([id, e]) => `<div class="ach ${m.endings[id] ? 'on' : 'off'}">${icon(m.endings[id] ? e.icon : 'Lock', { size: 20 })}<b>${m.endings[id] ? e.name : '? ? ?'}</b><span>${m.endings[id] ? `достигнута ×${m.endings[id]}` : 'путь не найден'}</span></div>`).join('')}</div>
        <div class="sec">Архив событий</div>
        <div class="capbar"><span class="v">${seen} / ${total}</span></div>
        <div class="progress"><div style="width:${Math.min(100, (seen / total) * 100)}%"></div></div>
        <div class="sec">Последние записи</div>
        ${m.history.length ? m.history.map((h) => `<div class="hist"><span class="d">${h.days}<small class="label"> дн</small></span><span class="c">${h.ending ? '★ ' + ENDINGS[h.ending].name : esc(h.cause || '')}</span><span class="m">${CHARACTERS[h.char]?.name || ''}${h.daily ? ' · день' : ''}</span></div>`).join('') : `<div class="empty">${icon('Feather', { size: 26 })}<span class="hand">Страницы пусты.</span>История ещё не написана.</div>`}`;
    },
  });
}

// =================== Игровой экран ===================
function enterGame() {
  closeSheet(true);
  cardKey = '';
  lastMode = null;
  app.innerHTML = `
  <div class="screen game">
    <div class="hud">
      <div class="hud-top">
        <div class="day"><span class="label">День</span><b id="day">1</b></div>
        <div class="clock" id="clock"></div>
        <button class="menu-btn" data-a="menu" aria-label="Пауза">${icon('Menu', { size: 18 })}</button>
      </div>
      <div class="stats" id="stats">
        ${STAT_KEYS.map((k) => `<button class="stat" data-stat="${k}" aria-label="${STAT_INFO[k].name}"><span class="stat-dot"></span><div class="glyph" style="--c:${STAT_C[k]}">${glyph(k)}</div><span class="stat-val">0</span><span class="stat-delta"></span></button>`).join('')}
      </div>
      <div id="sortiebar"></div>
      <div class="statuses" id="statuses"></div>
    </div>
    <div class="stage">
      <div class="deck-wrap"><div class="deck" id="deck"><div class="edge e2"></div><div class="edge"></div></div></div>
      <div class="turn" id="turn"></div>
      <div class="opts" id="choices"></div>
    </div>
    <div class="dock" id="dock"></div>
  </div>`;
  $('.screen.game').addEventListener('click', onGameClick);
  stageRO?.observe($('.stage'));
  syncWorld(true);
  updateHud();
  renderCard(true);
}

function onGameClick(e) {
  const b = e.target.closest('[data-a],[data-stat],[data-hint],[data-status]');
  if (!b || busy) return;
  audio.unlock();
  if (b.dataset.hint) { commit(b.dataset.hint); return; }
  audio.play('tap');
  if (b.dataset.stat) return openQuickUse(b.dataset.stat, b);
  if (b.dataset.status) { const st = STATUSES[b.dataset.status]; return toast(`${st.name}: ${st.cure}`, sico(b.dataset.status, 24), 'bad'); }
  const a = b.dataset.a;
  if (a === 'menu') openGameMenu();
  if (a === 'bag') openInventory('bag');
  if (a === 'camp') openCamp();
  if (a === 'map') openMap();
  if (a === 'retreat') confirmRetreat();
  if (a === 'horde') openDefense();
}

// Оборона лагеря перед ордой: шанс отбиться и из чего он складывается
function openDefense() {
  openSheet({
    title: 'Оборона лагеря',
    sub: () => { const d = game.hordeIn(); return d <= 0 ? 'Орда придёт этой ночью' : `Орда придёт через ${d} ${plural(d, 'день', 'дня', 'дней')}, ночью`; },
    render: (body) => {
      const s = game.s;
      const odds = game.hordeOdds();
      const def = game.defense();
      const pct = Math.round((odds || 0) * 100);
      const weapon = game.bestWeapon();
      const wb = weapon ? ITEMS[weapon].bonus.fight : 0;
      const base = Math.round(((odds || 0) - def.add - wb) * 100);
      const rows = `<div class="def-row base"><span>Вы сами: навыки и удача</span><b>${base}%</b></div>` + def.items.map(([name, v]) => `<div class="def-row"><span>${esc(name)}</span><b>+${Math.round(v * 100)}%</b></div>`).join('');
      const missing = [];
      if (!s.buildings.walls) missing.push('укрепления (лагерь → постройки)');
      if (!s.buildings.traps) missing.push('ловушки');
      if (!weapon) missing.push('оружие в схроне или рюкзаке');
      ['horde_trench', 'horde_spikes', 'horde_bonfire'].forEach((f) => { if (!s.flags[f]) missing.push({ horde_trench: 'ров', horde_spikes: 'колья', horde_bonfire: 'кольцо костров' }[f]); });
      body.innerHTML = `<div class="def-odds" style="--oc:${oddsColor(odds || 0)}"><b>${pct}<small>%</small></b><span>шанс отбиться, если держать оборону</span><span class="meter-s big"><i style="width:${pct}%"></i></span></div>
        <div class="sec">Что помогает</div>
        ${rows}
        ${weapon ? `<div class="def-row"><span>${esc(ITEMS[weapon].name)}</span><b>+${Math.round(wb * 100)}%</b></div>` : ''}
        ${!def.items.length ? `<div class="note">${icon('Info', { size: 14 })}<span>Пока лагерь почти беззащитен.</span></div>` : ''}
        ${missing.length ? `<div class="sec">Чего не хватает</div><div class="note">${icon('Construction', { size: 14 })}<span>${missing.join(', ')}. Ров, колья и костры можно подготовить в событиях лагеря за пару дней до орды.</span></div>` : ''}
        <div class="note">${icon('Moon', { size: 14 })}<span>Можно и затаиться: тогда всё решает скрытность, а провал стоит части запасов. Коктейли Молотова (2 шт.) открывают третий путь.</span></div>`;
    },
  });
}

function updateHud() {
  const s = game.s;
  if (!s || !$('.screen.game')) return;
  const w = WEATHER[s.weather];
  const season = SEASONS[s.season];
  const dayInSeason = ((s.day - 1) % 10) + 1;
  $('#day').textContent = s.day;
  $('#clock').innerHTML = `${dial(s.hour)}<div class="clock-text"><span class="t">${pad(s.hour)}:00 · ${timeName(s.hour)}</span><span class="w">${itemArt('w_' + s.weather, 15) || icon(w.icon, { size: 11 })}${w.name} · ${season.name} ${dayInSeason}/10${s.daily ? ' · забег дня' : ''}</span></div>`;
  for (const k of STAT_KEYS) {
    const el = $(`[data-stat="${k}"]`);
    const v = s.stats[k];
    const max = k === 'health' ? s.maxHealth : 100;
    const g = el.querySelector('.glyph');
    g.style.setProperty('--lvl', Math.max(0.03, Math.min(1, v / max)));
    g.classList.toggle('low', v < 25);
    el.querySelector('.stat-val').innerHTML = `${Math.round(v)}${k === 'health' && max !== 100 ? `<small>/${max}</small>` : ''}`;
  }
  const hd = game.hordeIn();
  const hordeChip = s.horde && hd <= 3
    ? `<button class="status horde${hd <= 0 ? ' now' : ''}" data-a="horde" style="--c:${hd <= 0 ? '#e0503f' : hd === 1 ? '#e8763a' : '#e2b55a'}">${icon('Skull', { size: 14 })}${hd <= 0 ? 'Орда этой ночью' : `Орда через ${hd} ${plural(hd, 'день', 'дня', 'дней')}`}</button>`
    : '';
  $('#statuses').innerHTML = hordeChip + Object.keys(s.statuses).map((id) => {
    const st = STATUSES[id];
    return `<button class="status" data-status="${id}" style="--c:${st.color}">${sico(id, 18)}${st.name}</button>`;
  }).join('');
  const sb = $('#sortiebar');
  if (s.mode === 'sortie' && s.sortie) {
    const L = LOCATIONS[s.sortie.loc];
    const t = Math.round(s.sortie.threat);
    const ti = threatTier(t);
    const T = THREAT_TIERS[ti];
    const prev = lastThreat ?? t;
    const on = Math.round(t / 5), was = Math.round(prev / 5);
    sb.innerHTML = `<div class="sortie tier-${ti}" style="--c:${T.c}" role="meter" aria-label="Угроза" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${t}" aria-valuetext="${t}%, ${T.name}">
      <div class="sortie-top"><span class="where">${icon(L.icon, { size: 15 })}${L.name}</span><span class="tier">${T.name}</span><span class="bagw">${icon('Backpack', { size: 14 })}${game.bagWeight()}/${s.capacity}</span></div>
      <div class="threat"><span class="th-ic">${icon('Siren', { size: 18 })}</span><div class="meter">${Array.from({ length: 20 }, (_, i) => `<i class="${i < on ? 'on' : ''}${i >= was && i < on ? ' new' : ''}${i === 11 ? ' mark' : ''}"></i>`).join('')}</div><b class="tp">${t}<small>%</small></b>${t !== prev ? `<span class="th-d ${t > prev ? 'up' : 'down'}">${t > prev ? '+' : '−'}${Math.abs(t - prev)}</span>` : ''}</div></div>`;
    if (lastThreat !== null && ti !== threatTier(prev)) {
      if (ti > threatTier(prev)) { audio.play('threat'); if (getMeta().settings.haptics) haptic([30, 60, 30]); if (T.warn) toast(T.warn, 'Siren', 'bad'); }
      else audio.play('calm');
    }
    lastThreat = t;
    audio.setThreat(t);
    document.body.style.setProperty('--threat', (t / 100).toFixed(2));
    document.body.classList.toggle('threat-high', ti >= 3);
  } else {
    sb.innerHTML = '';
    lastThreat = null;
    audio.setThreat(0);
    document.body.style.setProperty('--threat', '0');
    document.body.classList.remove('threat-high');
  }
  const dock = $('#dock');
  if (s.mode === 'sortie') {
    dock.className = 'dock two';
    dock.innerHTML = `<button class="plate" data-a="bag">${itemArt('backpack_big', 30)}Рюкзак</button><button class="plate danger" data-a="retreat">${icon('Undo2', { size: 19 })}Отступить</button>`;
  } else {
    const canBuild = Object.keys(BUILDINGS).filter((b) => game.buildState(b).can).length;
    const lowSupplies = (s.stats.food < 30 && foodItems('food').length) || (s.stats.water < 30 && foodItems('water').length);
    dock.className = 'dock';
    const v = game.view();
    if (v && v.kind !== 'card' && v.kind !== 'sortie_end') dock.classList.add('quiet');
    dock.innerHTML = `<button class="plate" data-a="bag">${itemArt('backpack_big', 30)}Запасы${lowSupplies ? '<span class="badge warn">!</span>' : ''}</button>
      <button class="plate" data-a="camp">${itemArt('ui_tent', 30)}Лагерь${canBuild ? `<span class="badge">${canBuild}</span>` : ''}</button>
      <button class="plate primary" data-a="map">${itemArt('map', 30)}Вылазка</button>`;
  }
}

function timeName(h) {
  if (h < 6) return 'ночь';
  if (h < 12) return 'утро';
  if (h < 18) return 'день';
  if (h < 21) return 'вечер';
  return 'ночь';
}

function syncWorld(instant = false) {
  const s = game.s;
  if (!s) return;
  world.setTime(s.hour + 0.5, instant);
  world.setWeather(s.weather);
  world.setSeason(s.season);
  world.setCamp({ buildings: s.buildings, companions: s.companions });
  audio.setEnv({ mode: s.mode, weather: s.weather, night: game.isNight });
  const sceneId = s.mode === 'sortie' && s.sortie ? LOCATIONS[s.sortie.loc].scene : 'camp';
  const variant = s.mode === 'sortie' && s.sortie ? s.sortie.loc : null;
  if (lastMode !== null && lastMode !== sceneId + variant && !instant) {
    const fade = $('#fx-fade');
    const to = s.mode === 'sortie' && s.sortie ? LOCATIONS[s.sortie.loc] : null;
    fade.innerHTML = `<div class="travel">${to ? `В пути · ${s.sortie.travel} ч` : 'Возвращение'}<b>${to ? to.name : 'Лагерь'}</b></div>`;
    fade.classList.add('on');
    setTimeout(() => { world.setLocation(sceneId, variant); fade.classList.remove('on'); }, 900);
  } else world.setLocation(sceneId, variant);
  lastMode = sceneId + variant;
}

// ---------- Карта события ----------
const LOOT_NAME = { house: 'быт', food: 'провизия', medical: 'медицина', forest: 'лес', industrial: 'детали', police: 'оружейка', metro: 'ценности', military: 'армейское', junk: 'хлам', rare: 'редкое' };
const FRAME_NAME = { photo: '', metal: 'Опасность', dossier: 'Люди', ticket: 'Сделка', tarot: 'Знак', letter: 'История', diary: 'Дневник', map: 'Маршрут' };
let lastFrame = 'photo';

function frameFor(v) {
  if (v.kind === 'report') return 'diary';
  if (v.kind === 'sortie_end') return 'map';
  if (v.kind === 'result') return v.back ? 'photo' : lastFrame;
  if (v.id?.startsWith('horde_')) return 'metal';
  if (v.deck === 'story' || v.id?.startsWith('tut_') || v.id?.startsWith('intro_')) return 'letter';
  return { danger: 'metal', people: 'dossier', trade: 'ticket', mystic: 'tarot' }[v.tone] || 'photo';
}

function cardArtFor(v) {
  const s = game.s;
  const env = { weather: s.weather, night: game.isNight };
  if (v.kind === 'card') {
    lastArt = { id: v.id, icon: v.icon, deck: v.deck };
    return art({ id: v.id, icon: v.icon, deck: v.deck, tone: v.tone, ...env });
  }
  if (v.kind === 'result' && v.back) return art({ id: 'home' + s.day, subject: 'tent', scene: 'camp', tone: 'good', ...env });
  if (v.kind === 'result' && v.scout) { const [subject] = COMP_ART[v.scout] || ['stranger']; return art({ id: 'scout' + v.scout + s.day, subject, scene: 'camp', tone: v.tone, ...env }); }
  if (v.kind === 'result') return art({ ...lastArt, tone: v.tone, ...env });
  if (v.kind === 'report') return art({ id: 'dawn' + s.day, subject: s.weather === 'snow' ? 'snow' : s.weather === 'storm' ? 'storm' : 'sky', scene: 'camp', tone: s.season === 'winter' ? 'people' : 'good', weather: s.weather });
  if (v.kind === 'sortie_end') return art({ id: 'end' + s.sortie.loc + s.day, subject: 'walker', scene: LOC_SCENE[s.sortie.loc], tone: 'neutral', ...env });
  return art({ id: 'x', tone: v.tone });
}

function deckName(v) {
  const s = game.s;
  if (v.kind === 'result') return v.back ? 'Возвращение' : v.scout ? 'Разведка' : 'Последствия';
  if (v.kind === 'report') return 'Рассвет';
  if (v.kind === 'sortie_end') return LOCATIONS[s.sortie.loc].name;
  if (v.id?.startsWith('horde_')) return 'Орда';
  if (v.deck === 'story') return 'История';
  if (LOCATIONS[v.deck]) return LOCATIONS[v.deck].name;
  if (v.deck === 'sortie') return 'Дорога';
  return 'Лагерь';
}

// Одна плашка эффекта: иконка + значение, цвет — хорошо/плохо
function fxChip(e, { big = false } = {}) {
  const sz = big ? 14 : 12;
  const chip = (cls, ic, val, name = '', color = '') => `<span class="ef ${cls}"${color ? ` style="--fc:${color}"` : ''}>${ic}${val !== '' ? `<b>${val}</b>` : ''}${name ? `<em>${esc(name)}</em>` : ''}</span>`;
  const sign = (d) => (d > 0 ? '+' : '−') + Math.abs(d);
  switch (e.k) {
    case 'stat': if (!e.d) return ''; return chip(e.d > 0 ? 'up' : 'down', statIcon(e.s, sz + 7), sign(e.d), '', STAT_C[e.s]);
    case 'item': return chip(`${e.n > 0 ? 'up' : 'down'} it`, iico(e.id, big ? 32 : 28), sign(e.n), ITEMS[e.id].name);
    case 'loot': return chip('up', itemArt('ui_crate', sz + 9), e.n > 1 ? `×${e.n}` : '', LOOT_NAME[e.table] || e.table);
    case 'status': return chip('down', sico(e.id, sz + 8), '', STATUSES[e.id].name);
    case 'cure': return chip(e.active ? 'up' : 'flat', sico(e.id, sz + 8), '', `лечит: ${STATUSES[e.id].name.toLowerCase()}`);
    case 'comp': return chip('gold', icon(COMPANIONS[e.id].icon, { size: sz }), '', COMPANIONS[e.id].name);
    case 'lose': return chip('down', icon('UserMinus', { size: sz }), '', e.id === 'random' ? 'потеря спутника' : COMPANIONS[e.id]?.name || 'спутник');
    case 'build': return chip('down', icon('Hammer', { size: sz }), '', 'урон лагерю');
    case 'raid': return chip('down', icon('Archive', { size: sz }), `−${e.n}`, 'из схрона');
    case 'threat': return chip(e.d > 0 ? 'down' : 'up', icon('Siren', { size: sz }), sign(e.d), 'угроза');
    case 'extend': return chip('flat', icon('Layers', { size: sz }), `+${e.n}`, 'событие');
    case 'bp': return chip('gold', icon('ScrollText', { size: sz }), '', 'чертёж');
    case 'home': return chip('flat', icon('House', { size: sz }), '', 'домой');
    case 'hours': return chip('flat', icon('Clock', { size: sz }), `${e.h} ч`, '');
    case 'story': return chip('flat', icon('BookOpen', { size: sz }), '', 'продолжение');
    case 'ending': return chip('gold', icon('Crown', { size: sz }), '', 'финал');
    case 'death': return chip('death', icon('Skull', { size: sz }), '', 'смерть');
    default: return '';
  }
}
const fxList = (list, o) => (list || []).map((e) => fxChip(e, o)).join('');

function renderCard(force = false) {
  const v = game.view();
  const s = game.s;
  if (!v) return;
  const key = JSON.stringify([s.current, s.cardCount, s.mode]);
  if (!force && key === cardKey) { updateCardMeta(v); return; }
  cardKey = key;
  const frame = frameFor(v);
  if (v.kind === 'card') lastFrame = frame;
  const [toneColor, toneName] = TONE[v.tone] || TONE.neutral;
  const deck = $('#deck');
  $$('.card', deck).forEach((c) => c.remove());
  const el = document.createElement('div');
  el.className = `card flip-in frame-${frame} kind-${v.kind}`;
  el.style.setProperty('--tilt', `${((s.cardCount || 0) % 3 - 1) * 0.7}deg`);
  el.style.setProperty('--tone', toneColor);
  let stamp = '';
  if (v.kind === 'result' && v.success === true) stamp = `<div class="stamp" style="--sc:#8f9a4a">Удача</div>`;
  if (v.kind === 'result' && v.success === false) stamp = `<div class="stamp" style="--sc:#c9402f">Провал</div>`;
  if (v.kind === 'result' && v.back) stamp = `<div class="stamp" style="--sc:#b98a2a">Дома</div>`;
  let ledger = '';
  if (v.kind === 'result') ledger = resultLedger(v.log || []);
  if (v.kind === 'report') ledger = Object.keys(v.gains).length ? `<div class="ledger"><span class="lh">${icon('Sunrise', { size: 12 })}за ночь</span>${Object.entries(v.gains).map(([id, n]) => fxChip({ k: 'item', id, n }, { big: true })).join('')}</div>` : '';
  const no = v.kind === 'card' ? `№ ${pad(CARD_NO[v.id] || 0, 3)}` : `${pad(s.hour)}:00`;
  const dn = deckName(v);
  const sub = v.kind === 'card' ? FRAME_NAME[frame] || toneName : '';
  const kick = `${esc(dn)}${sub && sub !== dn ? `<span class="sub"> · ${sub}</span>` : ''}`;
  el.innerHTML = `
    <div class="face front">
      <i class="deco d1"></i><i class="deco d2"></i><i class="deco d3"></i>
      <div class="c-head"><span class="kick"><i class="mark"></i>${kick}</span><span class="no">${no}</span></div>
      <div class="window">${cardArtFor(v)}
        <div class="flag left"><span></span></div><div class="flag right"><span></span></div>
        ${stamp}
      </div>
      <div class="c-body"><h2>${esc(v.title)}</h2><p>${esc(v.text)}</p>${ledger}</div>
    </div>
    <div class="face back"><div class="seal">SURV<br>ME</div></div>`;
  deck.appendChild(el);
  cardRO?.observe(el);
  el.addEventListener('animationend', (e) => { if (e.animationName === 'flipIn') el.classList.remove('flip-in'); });
  updateCardMeta(v);
  fitCard(el); // после вариантов: от их высоты зависит высота карты
  attachSwipe(el);
  audio.play('flip');
  world.setLean(0);
  maybeSwipeHint(v);
}

// Длинный текст и много эффектов: сначала ужимаем картинку, потом шрифт — но ничего не обрезаем
function fitCard(el = $('.card')) {
  const front = el?.querySelector('.front');
  if (!front) return;
  const kick = front.querySelector('.kick');
  if (kick.scrollWidth > kick.clientWidth) kick.querySelector('.sub')?.remove(); // длинному месту хватит цветной метки
  el.classList.remove('tight', 'tighter', 'noart');
  const fits = (fz) => { el.style.setProperty('--fz', fz.toFixed(2)); return front.scrollHeight <= front.clientHeight + 1; };
  if (fits(1)) return;
  // ступени: картинка меньше → текст мельче; совсем длинный текст остаётся крупным, но без картинки
  for (const [cls, from, to] of [['tight', 1, 0.88], ['tighter', 0.88, 0.8], ['noart', 1, 0.56]]) {
    el.classList.add(cls);
    for (let fz = from; fz > to - 0.01; fz -= 0.04) if (fits(fz)) return;
  }
}
// Варианты не должны отъедать карту: если панели выше бюджета, ужимаем их по ступеням
// d1 — без подписей у плашек с числом, d2 — мельче плашки и без помощников, d3 — самые компактные плашки.
// Если и так не влезло, панель становится выше: текст важнее, ничего не обрезаем
function fitOpts() {
  const h = $('#choices');
  const stage = $('.stage');
  if (!h || !stage) return;
  h.classList.remove('d1', 'd2', 'd3');
  if (h.classList.contains('single')) return;
  // панели и пустые занимают min-height: пока текст в неё влезает, мельчить незачем
  const budget = Math.max(parseFloat(getComputedStyle(h).minHeight) || 0, Math.round(stage.clientHeight * 0.29));
  // высота содержимого: у панелей overflow:hidden, поэтому меряем их scrollHeight, а не контейнера
  const need = () => Math.max(0, ...[...h.children].map((c) => c.scrollHeight));
  for (const d of ['d1', 'd2', 'd3']) {
    if (need() <= budget + 1) break;
    h.classList.add(d);
  }
}
const stageRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => fitOpts()) : null;
// размер карты меняется вместе с HUD, панелями вариантов и окном — подгоняем заново
const cardRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver((list) => list.forEach((e) => e.target.isConnected && fitCard(e.target))) : null;

function resultLedger(log) {
  const stats = {}, items = {};
  const other = [];
  for (const e of log) {
    if (e.t === 'stat') stats[e.k] = (stats[e.k] || 0) + e.d;
    if (e.t === 'item' && !e.quiet) items[e.id] = (items[e.id] || 0) + e.n;
    if (e.t === 'status' && !e.quiet) other.push(e.add ? { k: 'status', id: e.id } : { k: 'cure', id: e.id, active: true });
    if (e.t === 'comp') other.push(e.add ? { k: 'comp', id: e.id } : { k: 'lose', id: e.id });
    if (e.t === 'bp') other.push({ k: 'bp' });
    if (e.t === 'threat') other.push({ k: 'threat', d: e.d });
    if (e.t === 'build' && e.d < 0) other.push({ k: 'build' });
  }
  const list = [
    ...STAT_KEYS.filter((k) => Math.round(stats[k] || 0)).map((k) => ({ k: 'stat', s: k, d: Math.round(stats[k]) })),
    ...Object.entries(items).filter(([, n]) => n).map(([id, n]) => ({ k: 'item', id, n })),
    ...other,
  ];
  const drops = log.filter((e) => e.t === 'drop');
  if (!list.length && !drops.length) return `<div class="ledger empty"><span class="lh">${icon('Minus', { size: 12 })}без последствий</span></div>`;
  return `<div class="ledger">${list.map((e) => fxChip(e, { big: true })).join('')}${drops.map((d) => `<span class="ef down">${icon('Backpack', { size: 14 })}<em>${ITEMS[d.id].name} не влез</em></span>`).join('')}</div>`;
}

function oddsColor(p) { return p >= 0.65 ? '#b7bf7c' : p >= 0.4 ? '#e2b55a' : '#e0503f'; }

function optPanel(c, side) {
  const roll = c.chance !== undefined;
  const pct = roll ? Math.round(c.chance * 100) : 0;
  let html = `<div class="opt-h">${side === 'left' ? icon('ChevronLeft', { size: 16 }) : ''}<span>${esc(c.label)}</span>${side === 'right' ? icon('ChevronRight', { size: 16 }) : ''}</div>`;
  if (c.gated) html += `<span class="opt-sp">${icon('Sparkles', { size: 11 })}особый путь</span>`;
  const now = fxList(c.now);
  if (now) html += `<div class="opt-fx">${now}</div>`;
  if (roll) {
    html += `<div class="opt-roll" style="--oc:${oddsColor(c.chance)}"><span class="meter-s"><i style="width:${pct}%"></i></span><b>${pct}%</b><span class="k">${KIND_NAMES[c.kind] || ''}${c.helpers?.length ? ` · ${esc(c.helpers.slice(0, 2).join(', '))}` : ''}</span></div>`;
    const ok = fxList(c.ok), fail = fxList(c.fail);
    html += `<div class="opt-br ok"><span class="mk">${icon('Check', { size: 11, stroke: 3 })}</span>${ok || '<span class="ef flat wide"><em>ничего</em></span>'}</div>`;
    html += `<div class="opt-br fail"><span class="mk">${icon('X', { size: 11, stroke: 3 })}</span>${fail || '<span class="ef flat wide"><em>обошлось</em></span>'}</div>`;
  }
  if (!now && !roll && !c.gated) html += `<div class="opt-fx"><span class="ef flat wide"><em>без последствий</em></span></div>`;
  return html;
}

function updateCardMeta(v) {
  const el = $('.card');
  if (!el) return;
  for (const side of ['left', 'right']) {
    const f = el.querySelector(`.flag.${side} span`);
    if (f) f.textContent = v[side].label;
  }
  const single = v.kind !== 'card' && v.kind !== 'sortie_end';
  const h = $('#choices');
  h.className = 'opts' + (single ? ' single' : '');
  $('#dock')?.classList.toggle('quiet', single);
  if (single) {
    const label = v.right.label;
    h.innerHTML = `<button class="opt next" data-hint="right"><div class="opt-h"><span>${esc(label)}</span>${icon('ArrowRight', { size: 16 })}</div></button>`;
  } else {
    h.innerHTML = `<button class="opt left" data-hint="left">${optPanel(v.left, 'left')}</button><button class="opt right" data-hint="right">${optPanel(v.right, 'right')}</button>`;
  }
  fitOpts();
  const t = $('#turn');
  if (t) t.innerHTML = v.kind === 'card' && v.hours ? `${icon('Clock', { size: 11 })}ход: ${v.hours} ч` : '';
}

function setPreview(dx, width) {
  const v = game.view();
  if (!v) return;
  const side = dx < 0 ? 'left' : 'right';
  const o = Math.max(0, Math.min(1, (Math.abs(dx) - 10) / (width * 0.2)));
  const card = $('.card');
  if (!card) return;
  const single = v.kind !== 'card' && v.kind !== 'sortie_end';
  const showSide = single ? 'right' : side;
  card.querySelector('.flag.left').style.opacity = !single && showSide === 'left' ? o : 0;
  card.querySelector('.flag.right').style.opacity = !single && showSide === 'right' ? o : 0;
  const pv = o > 0.3 ? v[showSide].preview || {} : {};
  const s = game.s;
  for (const k of STAT_KEYS) {
    const st = $(`[data-stat="${k}"]`);
    const g = st.querySelector('.glyph');
    const dl = st.querySelector('.stat-delta');
    const p = pv[k];
    if (!p) { g.classList.remove('proj-up', 'proj-down'); dl.innerHTML = ''; dl.classList.remove('on'); continue; }
    const max = k === 'health' ? s.maxHealth : 100;
    const cur = s.stats[k];
    const worst = p.fail !== undefined ? Math.min(p.now, p.fail, p.ok) : p.now;
    const best = p.ok !== undefined ? Math.max(p.now, p.ok, p.fail) : p.now;
    const target = worst < 0 ? worst : best;
    const proj = Math.max(0, Math.min(max, cur + target));
    g.style.setProperty('--proj', Math.max(0.02, proj / max));
    g.classList.toggle('proj-up', target > 0);
    g.classList.toggle('proj-down', target < 0);
    const fmt = (d) => `<b class="${d > 0 ? 'pos' : d < 0 ? 'neg' : ''}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}</b>`;
    dl.innerHTML = p.ok !== undefined && p.ok !== p.fail ? `${fmt(p.ok)}<i>/</i>${fmt(p.fail)}` : fmt(p.now);
    dl.classList.add('on');
  }
  $$('.opt').forEach((hn) => {
    const act = o > 0.3 && (single || hn.dataset.hint === side);
    hn.classList.toggle('active', act);
    hn.classList.toggle('dim', o > 0.3 && !act);
  });
}

function clearPreview() {
  $$('.glyph').forEach((g) => g.classList.remove('proj-up', 'proj-down'));
  $$('.stat-delta').forEach((d) => { d.classList.remove('on'); d.innerHTML = ''; });
  $$('.card .flag').forEach((l) => (l.style.opacity = 0));
  $$('.opt').forEach((h) => h.classList.remove('active', 'dim'));
}

// Подсказка жеста для новичков
function maybeSwipeHint(v) {
  const m = getMeta();
  if (v.kind !== 'card' || (m.hints?.swipe || 0) >= 3) return;
  setTimeout(() => {
    const deck = $('#deck');
    if (!deck || $('.swipe-hint', deck) || busy) return;
    const h = document.createElement('div');
    h.className = 'swipe-hint';
    h.innerHTML = `<div class="hand">${icon('Hand', { size: 30, stroke: 1.6 })}</div><span>тяните карту влево или вправо</span>`;
    deck.appendChild(h);
    const kill = () => h.remove();
    deck.addEventListener('pointerdown', kill, { once: true });
    setTimeout(kill, 5200);
  }, 1300);
  m.hints = m.hints || {};
  m.hints.swipe = (m.hints.swipe || 0) + 1;
  saveMeta();
}

function attachSwipe(el) {
  let sx = 0, sy = 0, dx = 0, dy = 0, t0 = 0, active = false, crossed = false, pid = null;
  const width = () => el.offsetWidth || 300;
  const tilt = getComputedStyle(el).getPropertyValue('--tilt') || '0deg';
  el.addEventListener('pointerdown', (e) => {
    if (busy) return;
    active = true; crossed = false; pid = e.pointerId;
    sx = e.clientX; sy = e.clientY; dx = dy = 0; t0 = performance.now();
    el.classList.remove('flip-in');
    try { el.setPointerCapture(pid); } catch { /* синтетические события */ }
    el.classList.add('dragging');
    el.style.transition = 'none';
  });
  el.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== pid) return;
    dx = e.clientX - sx;
    dy = (e.clientY - sy) * 0.25;
    const w = width();
    el.style.transform = `translate(${dx}px, ${dy + Math.abs(dx) * 0.06}px) rotate(calc(${tilt} + ${dx * 0.05}deg))`;
    setPreview(dx, w);
    world.setLean(dx / w);
    const over = Math.abs(dx) > w * 0.3;
    if (over !== crossed) { crossed = over; if (over) { audio.play('edge'); if (getMeta().settings.haptics) haptic(8); } }
  });
  const end = (e) => {
    if (!active || e.pointerId !== pid) return;
    active = false;
    el.classList.remove('dragging');
    const w = width();
    const vel = dx / Math.max(1, performance.now() - t0);
    if (Math.abs(dx) > w * 0.3 || (Math.abs(vel) > 0.6 && Math.abs(dx) > 40)) commit(dx < 0 ? 'left' : 'right');
    else {
      el.style.transition = 'transform .55s cubic-bezier(.34,1.56,.64,1)';
      el.style.transform = '';
      clearPreview();
      world.setLean(0);
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

function commit(side) {
  if (busy || !game.s?.current) return;
  const v = game.view();
  const single = v && v.kind !== 'card' && v.kind !== 'sortie_end';
  busy = true;
  const el = $('.card');
  const dir = side === 'left' ? -1 : 1;
  if (single) side = 'right';
  audio.whoosh(dir);
  if (getMeta().settings.haptics) haptic(12);
  if (el) {
    setPreview(dir * 200, 300);
    el.style.transition = 'transform .4s cubic-bezier(.55,0,.75,.4), opacity .4s';
    el.style.transform = `translate(${dir * window.innerWidth * 1.1}px, 70px) rotate(${dir * 26}deg)`;
    el.style.opacity = '0.15';
  }
  setTimeout(() => {
    clearPreview();
    world.setLean(0);
    busy = false;
    game.choose(side);
  }, 320);
}

function onKey(e) {
  if (!$('.screen.game') || sheet) { if (e.key === 'Escape') closeSheet(); return; }
  if (e.key === 'ArrowLeft' || e.key === 'a') commit('left');
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'Enter' || e.key === ' ') commit('right');
}

// ---------- Обработка обновлений ----------
function onUpdate(ev = {}) {
  const s = game.s;
  if (!s || !$('.screen.game')) return;
  const log = ev.log || [];
  const resultShown = s.current?.t === 'result' && !ev.quiet && ev.result !== undefined;
  processLog(log, { skipItems: resultShown && s.current.log?.length, used: ev.used });
  if (ev.result?.success === true) audio.play('good');
  if (ev.result?.success === false) { audio.play('bad'); world.hit(0.8); }
  syncWorld();
  updateHud();
  if (sheet) refreshSheet();
  if (s.over) { setTimeout(() => showOver(), 800); return; }
  renderCard();
}

function processLog(log, { skipItems = false, used } = {}) {
  const deltas = {};
  let damage = 0, heal = 0;
  for (const e of log) if (e.t === 'stat') { deltas[e.k] = (deltas[e.k] || 0) + e.d; if (e.k === 'health') { if (e.d < 0) damage -= e.d; else heal += e.d; } }
  for (const [k, d] of Object.entries(deltas)) {
    if (!d || Math.abs(d) < 0.5) continue;
    const st = $(`[data-stat="${k}"]`);
    if (!st) continue;
    const g = st.querySelector('.glyph');
    g.classList.remove('up', 'down');
    void g.offsetWidth;
    g.classList.add(d > 0 ? 'up' : 'down');
    const f = document.createElement('span');
    f.className = `stat-float ${d > 0 ? 'pos' : 'neg'}`;
    f.textContent = (d > 0 ? '+' : '−') + Math.abs(Math.round(d));
    st.appendChild(f);
    setTimeout(() => f.remove(), 1400);
  }
  if (damage >= 5) { flash('bad'); world.hit(Math.min(1.2, damage / 20)); if (getMeta().settings.haptics) haptic([20, 40, 30]); }
  else if (heal >= 10) flash('good');
  if (used) audio.play({ food: 'eat', water: 'drink' }[ITEMS[used].cat] || 'use');
  let itemSound = false;
  for (const e of log) {
    if (e.t === 'item' && !e.quiet && !skipItems) { toast(`${e.n > 0 ? '+' : '−'}${Math.abs(e.n)} ${ITEMS[e.id].name}${e.raid ? ' · украдено' : ''}`, iico(e.id, 26), e.n > 0 ? 'good' : 'bad'); if (e.n > 0) itemSound = true; }
    if (e.t === 'drop') toast(`Рюкзак полон: ${ITEMS[e.id].name} ×${e.n} брошено`, 'Backpack', 'bad');
    if (e.t === 'status' && !e.quiet) toast(e.add ? `${STATUSES[e.id].name}!` : `Прошло: ${STATUSES[e.id].name.toLowerCase()}`, sico(e.id, 24), e.add ? 'bad' : 'good');
    if (e.t === 'comp') toast(e.add ? `${COMPANIONS[e.id].name} теперь с вами` : `${COMPANIONS[e.id].name} больше не с вами`, COMPANIONS[e.id].icon, e.add ? 'gold' : 'bad');
    if (e.t === 'build') toast(e.d > 0 ? `Построено: ${BUILDINGS[e.id].name} · ур. ${game.s.buildings[e.id]}` : `Разрушено: ${BUILDINGS[e.id].name}`, BUILDINGS[e.id].icon, e.d > 0 ? 'gold' : 'bad');
    if (e.t === 'bp') toast(`Чертёж: ${BLUEPRINTS[e.id]}`, 'ScrollText', 'gold');
    if (e.t === 'cap') toast(`Рюкзак: +${e.d} места`, 'Backpack', 'gold');
    if (e.t === 'day') audio.play('day');
  }
  if (itemSound) audio.play('item');
}

function logChips(log) {
  const items = {};
  const out = [];
  for (const e of log) {
    if (e.t === 'item' && !e.quiet) items[e.id] = (items[e.id] || 0) + e.n;
    if (e.t === 'status' && !e.quiet) out.push(`<span class="tag ${e.add ? 'neg' : 'pos'}">${sico(e.id, 18)}<b>${STATUSES[e.id].name}</b></span>`);
    if (e.t === 'comp') out.push(`<span class="tag ${e.add ? 'pos' : 'neg'}">${icon(COMPANIONS[e.id].icon, { size: 12 })}<b>${COMPANIONS[e.id].name}</b></span>`);
    if (e.t === 'bp') out.push(`<span class="tag pos">${icon('ScrollText', { size: 12 })}<b>Чертёж</b></span>`);
    if (e.t === 'drop') out.push(`<span class="tag neg">${icon('Backpack', { size: 12 })}<b>не влезло</b></span>`);
  }
  return Object.entries(items).filter(([, n]) => n).map(([id, n]) => itemChip(id, n)).join('') + out.join('');
}

function itemChip(id, n) {
  return `<span class="tag ${n > 0 ? 'pos' : 'neg'}">${iico(id, 18)}${ITEMS[id].name} <b>${n > 0 ? '+' : '−'}${Math.abs(n)}</b></span>`;
}

function flash(kind) {
  const f = $('#fx-flash');
  f.className = 'fx on' + (kind === 'good' ? ' good' : '');
  requestAnimationFrame(() => requestAnimationFrame(() => (f.className = 'fx' + (kind === 'good' ? ' good' : ''))));
}

const toastBox = () => $('.toasts') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toasts' }));
function toast(text, ic = 'Info', kind = '') {
  const box = toastBox();
  // в игре — сразу под HUD, чтобы не закрывать показатели в момент изменения
  const hud = !sheet && $('.screen.game .hud');
  box.style.top = hud ? `${Math.round(hud.getBoundingClientRect().bottom + 8)}px` : '';
  if (box.children.length > 3) box.firstChild.remove();
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.innerHTML = `${ic.startsWith('<') ? ic : icon(ic, { size: 15 })}<span>${esc(text)}</span>`;
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 350); }, 2400);
}

// =================== Листы ===================
function openSheet(cfg) {
  closeSheet(true);
  $('.pop')?.remove();
  const bd = document.createElement('div');
  bd.className = 'sheet-backdrop';
  const sh = document.createElement('div');
  sh.className = 'sheet';
  sh.innerHTML = `<div class="sheet-grip"></div><div class="sheet-head"><div class="grow"><div class="sheet-title"></div><div class="sheet-sub"></div></div><button class="x-btn" data-close aria-label="Закрыть">${icon('X', { size: 17 })}</button></div><div class="tabs-wrap"></div><div class="sheet-body"></div><div class="sheet-foot-wrap"></div>`;
  document.body.append(bd, sh);
  sheet = { cfg, el: sh, bd };
  bd.addEventListener('click', () => closeSheet());
  sh.querySelector('[data-close]').addEventListener('click', () => { audio.play('tap'); closeSheet(); });
  sh.querySelector('.tabs-wrap').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) { cfg.onTab(b.dataset.tab); audio.play('tap'); refreshSheet(true); }
  });
  sh.querySelector('.sheet-foot-wrap').addEventListener('click', (e) => cfg.onFoot?.(e));
  let sy = 0, dy = 0, drag = false;
  [sh.querySelector('.sheet-grip'), sh.querySelector('.sheet-head')].forEach((h) => {
    h.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = true; sy = e.clientY; dy = 0; sh.classList.add('dragging'); try { h.setPointerCapture(e.pointerId); } catch { /* */ } });
    h.addEventListener('pointermove', (e) => { if (!drag) return; dy = Math.max(0, e.clientY - sy); sh.style.transform = `translate(-50%, ${dy}px)`; });
    const up = () => { if (!drag) return; drag = false; sh.classList.remove('dragging'); sh.style.transform = ''; if (dy > 90) closeSheet(); };
    h.addEventListener('pointerup', up);
    h.addEventListener('pointercancel', up);
  });
  refreshSheet(true);
  requestAnimationFrame(() => { bd.classList.add('on'); sh.classList.add('on'); });
}

function refreshFoot() {
  if (!sheet) return;
  const foot = sheet.cfg.foot?.();
  sheet.el.querySelector('.sheet-foot-wrap').innerHTML = foot ? `<div class="sheet-foot">${foot}</div>` : '';
}

function refreshSheet(resetScroll = false) {
  if (!sheet) return;
  const { cfg, el } = sheet;
  const body = el.querySelector('.sheet-body');
  const scroll = body.scrollTop;
  el.querySelector('.sheet-title').textContent = typeof cfg.title === 'function' ? cfg.title() : cfg.title;
  el.querySelector('.sheet-sub').innerHTML = typeof cfg.sub === 'function' ? cfg.sub() : cfg.sub || '';
  const tabs = typeof cfg.tabs === 'function' ? cfg.tabs() : cfg.tabs;
  el.querySelector('.tabs-wrap').innerHTML = tabs ? `<div class="tabs">${tabs.map(([id, name, extra]) => `<button data-tab="${id}" class="${cfg.tab() === id ? 'on' : ''}">${name}${extra !== undefined && extra !== '' ? `<span class="n">${extra}</span>` : ''}</button>`).join('')}</div>` : '';
  cfg.render(body);
  refreshFoot();
  body.scrollTop = resetScroll ? 0 : scroll;
}

function closeSheet(instant = false) {
  if (!sheet) return;
  const { el, bd } = sheet;
  sheet = null;
  if (instant) { el.remove(); bd.remove(); return; }
  el.classList.remove('on');
  bd.classList.remove('on');
  setTimeout(() => { el.remove(); bd.remove(); }, 480);
}

// ---------- Инвентарь ----------
function useTags(it, compact = false) {
  const out = [];
  const u = it.use || {};
  for (const k of STAT_KEYS) if (u[k]) out.push(`<span class="tag ${u[k] > 0 ? '' : 'no'}" style="${u[k] > 0 ? `color:${CAT_COLOR[{ health: 'med', food: 'food', water: 'water', sanity: 'mind' }[k]]}` : ''}">${statIcon(k, 17)}${u[k] > 0 ? '+' : ''}${u[k]}</span>`);
  (u.cure || []).forEach((c) => out.push(`<span class="tag ok">${sico(c, 17)}${STATUSES[c].name.toLowerCase()}</span>`));
  if (u.capacity) out.push(`<span class="tag ok">${icon('Backpack', { size: 11 })}+${u.capacity} места</span>`);
  if (compact) return out.join('');
  if (it.weapon) out.push(`<span class="tag">${icon('Swords', { size: 11 })}бой +${Math.round(it.weapon * 100)}%${it.ammo ? ' · патроны' : ''}</span>`);
  if (it.armor) out.push(`<span class="tag">${icon('Shield', { size: 11 })}броня ${Math.round(it.armor * 100)}%</span>`);
  if (it.bonus) for (const [k, v] of Object.entries(it.bonus)) out.push(`<span class="tag">${KIND_NAMES[k] || k} +${Math.round(v * 100)}%</span>`);
  if (it.risk) out.push(`<span class="tag no">${icon('TriangleAlert', { size: 11 })}риск ${Math.round(it.risk.p * 100)}%</span>`);
  out.push(`<span class="tag">${icon('Weight', { size: 11 })}${it.w === 0 ? 'без веса' : `вес ${it.w}`}</span>`);
  return out.join('');
}

function slotHtml(id, n, sel, i = 0) {
  const it = ITEMS[id];
  return `<button class="slot ${sel ? 'sel' : ''}" data-item="${id}" style="--c:${CAT_COLOR[it.cat]};animation-delay:${Math.min(i, 16) * 14}ms" aria-label="${it.name}, ${n} шт.">${it.w === 0 ? `<span class="w0">${icon('Feather', { size: 10 })}</span>` : ''}${iico(id, 44)}<span class="q">${n}</span><span class="nm">${it.name}</span></button>`;
}

function openInventory(start = 'bag') {
  let tab = game.s.mode === 'sortie' ? 'bag' : start;
  let filter = 'all';
  let sel = null;
  const box = () => (tab === 'bag' ? game.s.bag : game.s.stash);
  openSheet({
    title: () => (game.s.mode === 'sortie' ? 'Рюкзак' : 'Запасы'),
    sub: () => (game.s.mode === 'sortie' ? 'Схрон далеко. Только то, что с собой.' : 'Схрон — дома, рюкзак — с собой на вылазку'),
    tabs: () => (game.s.mode === 'sortie' ? null : [['bag', 'Рюкзак', `${game.bagWeight()}/${game.s.capacity}`], ['stash', 'Схрон', Object.values(game.s.stash).reduce((a, b) => a + b, 0)]]),
    tab: () => tab,
    onTab: (t) => { tab = t; sel = null; filter = 'all'; },
    render: (body) => {
      const s = game.s;
      const b = box();
      const ids = Object.keys(b).filter((id) => b[id] > 0);
      if (sel && !b[sel]) sel = null;
      const cats = CAT_ORDER.filter((c) => ids.some((id) => ITEMS[id].cat === c));
      if (filter !== 'all' && !cats.includes(filter)) filter = 'all';
      let html = '';
      if (tab === 'bag') {
        const w = game.bagWeight();
        const cap = s.capacity;
        html += `<div class="capbar ${w >= cap ? 'full' : ''}"><span class="label">Вес</span><div class="cells" style="grid-template-columns:repeat(${cap},1fr)">${Array.from({ length: cap }, (_, i) => `<i class="${i < w ? 'on' : ''}"></i>`).join('')}</div><span class="v">${w}/${cap}</span></div>`;
      }
      if (cats.length > 1) html += `<div class="filters"><button data-f="all" class="${filter === 'all' ? 'on' : ''}">Всё <span>${ids.length}</span></button>${cats.map((c) => `<button data-f="${c}" class="${filter === c ? 'on' : ''}">${itemArt(CAT_ART[c], 20)}${CATEGORIES[c].name}</button>`).join('')}</div>`;
      const list = ids.filter((id) => filter === 'all' || ITEMS[id].cat === filter).sort((a, c) => CAT_ORDER.indexOf(ITEMS[a].cat) - CAT_ORDER.indexOf(ITEMS[c].cat));
      if (!ids.length) html += `<div class="empty">${icon(tab === 'bag' ? 'Backpack' : 'Archive', { size: 30, stroke: 1.4 })}<span class="hand">${tab === 'bag' ? 'Пусто, только крошки.' : 'Полки голые.'}</span>${tab === 'bag' ? 'Возьмите еду, воду и оружие перед вылазкой.' : 'Пора на вылазку.'}</div>`;
      else html += `<div class="grid">${list.map((id, i) => slotHtml(id, b[id], sel === id, i)).join('')}${Array.from({ length: (4 - (list.length % 4)) % 4 }, () => '<div class="slot ghost"></div>').join('')}</div>`;
      body.innerHTML = html;
      body.onclick = (e) => {
        const f = e.target.closest('[data-f]');
        if (f) { filter = f.dataset.f; audio.play('tap'); refreshSheet(); return; }
        const it = e.target.closest('[data-item]');
        if (it) { sel = sel === it.dataset.item ? null : it.dataset.item; audio.play('tap'); refreshSheet(); }
      };
    },
    foot: () => {
      const s = game.s;
      if (!sel || !box()[sel]) return `<div class="note" style="padding:2px 2px">${icon('Info', { size: 14 })}<span>Нажмите на предмет, чтобы узнать о нём и использовать.</span></div>`;
      const it = ITEMS[sel];
      const n = box()[sel];
      const canUse = !!it.use && (s.mode === 'camp' || tab === 'bag');
      const to = tab === 'bag' ? 'stash' : 'bag';
      let actions = '';
      if (canUse) actions += `<button class="btn good" data-use>${icon('Hand', { size: 15 })}Использовать</button>`;
      if (s.mode === 'camp') {
        actions += `<button class="btn" data-move="1">${icon(to === 'bag' ? 'Backpack' : 'Archive', { size: 15 })}${to === 'bag' ? 'В рюкзак' : 'В схрон'}</button>`;
        if (n > 1) actions += `<button class="btn all" data-move="all" aria-label="${to === 'bag' ? 'Взять все' : 'Убрать все'}: ${n} шт."><small>все</small>×${n}</button>`;
      } else actions += `<button class="btn ghost" data-drop>${icon('Trash2', { size: 15 })}Бросить</button>`;
      return `<div class="detail"><div class="slot big-slot" style="--c:${CAT_COLOR[it.cat]};animation:none">${iico(sel, 62)}<span class="q">${n}</span></div>
        <div style="flex:1;min-width:0"><h3>${it.name}<small>${CATEGORIES[it.cat].name.toLowerCase()}</small></h3><p>${it.desc || ''}</p><div class="efx">${useTags(it)}</div></div></div>
        <div class="detail-actions">${actions}</div>`;
    },
    onFoot: (e) => {
      if (!sel) return;
      if (e.target.closest('[data-use]')) { game.useItem(sel, tab); return; }
      const m = e.target.closest('[data-move]');
      if (m) {
        const to = tab === 'bag' ? 'stash' : 'bag';
        if (!game.moveItem(sel, to, m.dataset.move === 'all' ? 999 : 1)) toast('Рюкзак переполнен', 'Backpack', 'bad');
        else { audio.play('item'); haptic(10); }
        return;
      }
      if (e.target.closest('[data-drop]')) { game.dropItem(sel); audio.play('tap'); }
    },
  });
}

function foodItems(stat) {
  const s = game.s;
  const pool = s.mode === 'sortie' ? { ...s.bag } : { ...s.stash };
  if (s.mode === 'camp') for (const [k, v] of Object.entries(s.bag)) pool[k] = (pool[k] || 0) + v;
  return Object.keys(pool).filter((id) => {
    const u = ITEMS[id].use;
    if (!u || !pool[id]) return false;
    if (stat === 'health') return u.health > 0 || (u.cure || []).some((c) => c in s.statuses);
    return u[stat] > 0;
  }).sort((a, b) => (ITEMS[b].use[stat] || 0) - (ITEMS[a].use[stat] || 0));
}

function openQuickUse(stat, anchor) {
  const was = $('.pop');
  if (was) { was.remove(); if (was.dataset.stat === stat) return; }
  const info = STAT_INFO[stat];
  const pop = document.createElement('div');
  pop.className = 'pop';
  pop.dataset.stat = stat;
  const render = () => {
    const ids = foodItems(stat);
    const s = game.s;
    const max = stat === 'health' ? s.maxHealth : 100;
    pop.innerHTML = `<div class="pop-head" style="color:${STAT_C[stat]}">${statIcon(stat, 24)}${info.name}<span class="v">${Math.round(s.stats[stat])} / ${max}</span></div>` + (ids.length ? ids.slice(0, 5).map((id) => {
      const it = ITEMS[id];
      return `<div class="qrow"><div class="slot" style="--c:${CAT_COLOR[it.cat]}">${iico(id, 34)}<span class="q">${game.count(id)}</span></div><div class="nm">${it.name}<div class="efx">${useTags(it, true)}</div></div><button class="btn sm good" data-q="${id}">Исп.</button></div>`;
    }).join('') : `<div class="empty" style="padding:14px 6px">${icon('PackageOpen', { size: 22, stroke: 1.5 })}${s.mode === 'sortie' ? 'В рюкзаке нечего использовать.' : 'Нечего использовать. Нужна вылазка.'}</div>`);
  };
  render();
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect();
  const pw = pop.offsetWidth;
  pop.style.top = `${r.bottom + 10}px`;
  pop.style.left = `${Math.max(10, Math.min(window.innerWidth - pw - 10, r.left + r.width / 2 - pw / 2))}px`;
  pop.addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]');
    if (b && game.useItem(b.dataset.q)) render();
  });
  const close = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', close, true); } };
  setTimeout(() => document.addEventListener('pointerdown', close, true), 0);
}

// ---------- Лагерь ----------
function costTags(cost, have) {
  return Object.entries(cost).map(([id, n]) => `<span class="tag ${have[id] >= n ? 'ok' : 'no'}">${iico(id, 18)}${ITEMS[id].name} <b>${Math.min(have[id], n)}/${n}</b></span>`).join('');
}

function openCamp() {
  let tab = 'build';
  openSheet({
    title: 'Лагерь',
    sub: () => `${CHARACTERS[game.s.character].name} · построек ${Object.values(game.s.buildings).filter((l) => l > 0).length}/${Object.keys(BUILDINGS).length}`,
    tabs: () => [['build', 'Постройки'], ['craft', 'Верстак'], ['people', 'Люди', game.s.companions.length + 1]],
    tab: () => tab,
    onTab: (t) => (tab = t),
    render: (body) => {
      const s = game.s;
      const campOnly = s.mode !== 'camp' ? `<div class="note">${icon('Lock', { size: 14 })}<span>Доступно только в лагере.</span></div>` : '';
      if (tab === 'craft') {
        let html = campOnly;
        let hidden = 0;
        let lastGroup = '';
        RECIPES.forEach((r, i) => {
          const st = game.recipeState(r);
          if (st.hidden) { hidden++; return; }
          if (r.group !== lastGroup) { html += `<div class="sec">${r.group}</div>`; lastGroup = r.group; }
          const [outId, outN] = Object.entries(r.out)[0];
          const it = ITEMS[outId];
          html += `<div class="recipe ${st.can ? '' : 'off'}" style="animation-delay:${Math.min(i, 14) * 15}ms"><div class="out">${iico(outId, 44)}${outN > 1 ? `<span class="q">×${outN}</span>` : ''}</div>
            <div class="main"><div class="name">${it.name}</div><div class="ins">${costTags(r.in, st.have)}<span class="tag">${icon('Clock', { size: 11 })}${r.hours} ч</span>${!st.benchOk ? `<span class="tag no">${icon('Hammer', { size: 11 })}верстак ${r.bench}</span>` : ''}</div></div>
            <button class="btn sm sq" data-craft="${r.id}" ${st.can ? '' : 'disabled'} aria-label="Создать">${icon('Hammer', { size: 15 })}</button></div>`;
        });
        if (hidden) html += `<div class="note" style="color:#7fa6bd">${icon('ScrollText', { size: 14 })}<span>Ещё ${hidden} рецепт${hidden > 4 ? 'ов' : hidden > 1 ? 'а' : ''} — ищите чертежи на вылазках.</span></div>`;
        body.innerHTML = `<div class="blueprint">${html}</div>`;
      } else if (tab === 'build') {
        body.innerHTML = campOnly + Object.entries(BUILDINGS).map(([id, b], i) => {
          const st = game.buildState(id);
          const lvl = s.buildings[id] || 0;
          const desc = st.max ? b.desc[b.desc.length - 1] : b.desc[Math.min(lvl, b.desc.length - 1)];
          return `<div class="bcard" style="animation-delay:${i * 25}ms"><div class="thumb ${lvl ? '' : 'off'}">${art({ id: 'b_' + id, subject: BUILD_ART[id], scene: 'camp', tone: lvl ? 'good' : 'neutral' })}</div>
            <div class="main"><div class="name">${b.name}<span class="pips">${b.levels.map((_, k) => `<i class="${k < lvl ? 'on' : ''}"></i>`).join('')}</span></div><div class="desc">${desc}</div>
            ${st.max ? `<span class="tag ok">${icon('Check', { size: 11 })}готово</span>` : `<div class="costs">${costTags(st.cost, st.have)}${!st.benchOk ? `<span class="tag no">${icon('Hammer', { size: 11 })}верстак ${b.bench}</span>` : ''}</div>
            <div class="row-end"><button class="btn sm ${st.can ? 'primary' : ''}" data-build="${id}" ${st.can ? '' : 'disabled'}>${lvl ? 'Улучшить' : 'Построить'}<span class="cost">${st.hours} ч</span></button></div>`}</div></div>`;
        }).join('');
      } else {
        const ch = CHARACTERS[s.character];
        body.innerHTML = `<div class="sec">Вы</div><div class="bcard"><div class="thumb">${charArt(s.character)}</div><div class="main"><div class="name">${ch.name}</div><div class="desc">${ch.desc}</div></div></div>
          ${s.companions.length || !s.away ? '<div class="sec">Спутники</div>' : ''}` + (s.companions.length ? s.companions.map((id, i) => {
          const c = COMPANIONS[id];
          const [subject, scene] = COMP_ART[id] || ['stranger', 'camp'];
          const canScout = id !== 'kid' && !s.away && s.mode === 'camp';
          return `<div class="bcard" style="animation-delay:${i * 30}ms"><div class="thumb">${art({ id: 'c_' + id, subject, scene, tone: 'people' })}</div><div class="main"><div class="name">${c.name}<span class="tag">${c.role}</span></div><div class="desc">${c.desc}</div>
            ${id !== 'kid' ? `<div class="row-end"><button class="btn sm" data-scout="${id}" ${canScout ? '' : 'disabled'}>${icon('Footprints', { size: 15 })}На разведку</button></div>` : ''}</div></div>`;
        }).join('') + `<div class="note">${icon('Info', { size: 14 })}<span>Каждое утро спутники берут из схрона еду и воду. На разведку можно отправить одного: он принесёт добычу, но может не вернуться.</span></div>` : (s.away ? '' : `<div class="empty">${icon('UserRound', { size: 28, stroke: 1.4 })}<span class="hand">Вы одни. Пока что.</span>Люди встречаются на дорогах — не все с добром.</div>`));
        if (s.away) {
          const c = COMPANIONS[s.away.id];
          const [subject, scene] = COMP_ART[s.away.id] || ['stranger', 'camp'];
          const left = Math.max(1, s.away.back - s.hoursTotal);
          body.innerHTML += `<div class="sec">В пути</div><div class="bcard away"><div class="thumb off">${art({ id: 'c_' + s.away.id, subject, scene: LOC_SCENE[s.away.loc] || scene, tone: 'neutral' })}</div><div class="main"><div class="name">${c.name}<span class="tag">${LOCATIONS[s.away.loc].name}</span></div><div class="desc">Ушёл на разведку. Вернётся примерно через ${left} ${plural(left, 'час', 'часа', 'часов')}.</div></div></div>`;
        }
      }
      body.onclick = (e) => {
        const c = e.target.closest('[data-craft]');
        if (c && game.craft(c.dataset.craft)) { audio.play('craft'); haptic(15); }
        const b = e.target.closest('[data-build]');
        if (b && game.build(b.dataset.build)) { audio.play('build'); haptic([20, 50, 20]); flash('good'); }
        const sc = e.target.closest('[data-scout]');
        if (sc) { audio.play('tap'); openScout(sc.dataset.scout); }
      };
    },
  });
}

// Куда отправить спутника
function openScout(cid) {
  const c = COMPANIONS[cid];
  openSheet({
    title: `${c.name}: разведка`,
    sub: 'Пойдёт один. Вернётся с добычей — если вернётся.',
    render: (body) => {
      const visible = Object.keys(LOCATIONS).filter((id) => !game.locationState(id).hidden && id !== 'tower');
      body.innerHTML = visible.map((id) => {
        const L = LOCATIONS[id];
        const st = game.scoutState(cid, id);
        const dep = game.s.depl[id] || 0;
        const risk = Math.round(st.risk * 100);
        return `<button class="scout-row" data-to="${id}" ${st.ok ? '' : 'disabled'}><span class="lic" style="color:${DANGER_C[L.danger]}">${icon(L.icon, { size: 20 })}</span>
          <span class="main"><b>${L.name}</b><span class="meta"><span class="tag">${icon('Clock', { size: 11 })}${st.hours} ч</span><span class="tag ${risk >= 25 ? 'no' : ''}">${icon('Skull', { size: 11 })}риск ${risk}%</span><span class="tag">${icon('Package', { size: 11 })}×${st.n} ${LOOT_NAME[L.loot]}</span>${dep ? `<span class="tag no">${DEPLETION_NAMES[dep]}</span>` : ''}${st.why.map((w) => `<span class="tag no">${icon('Lock', { size: 10 })}${w}</span>`).join('')}</span></span>
          <span class="go">${icon('ChevronRight', { size: 18 })}</span></button>`;
      }).join('') + `<div class="note">${icon('Info', { size: 14 })}<span>Пока спутник в пути, он не ест из схрона, но и не помогает: ни бонусов, ни защиты лагеря.</span></div>`;
      body.onclick = (e) => {
        const b = e.target.closest('[data-to]');
        if (!b || b.disabled) return;
        const st = game.scoutState(cid, b.dataset.to);
        if (!st.ok) return;
        closeSheet();
        if (game.sendScout(cid, b.dataset.to)) {
          audio.play('depart');
          toast(`${c.name} ушёл: ${LOCATIONS[b.dataset.to].name}. Вернётся через ${st.hours} ч`, 'Footprints', 'good');
        }
      };
    },
  });
}

// ---------- Карта местности ----------
function mapSvg(sel, visible) {
  const r = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  let contours = '';
  for (const [cx, cy, k] of [[70, 60, 5], [290, 190, 4], [230, 40, 3], [40, 190, 3]]) {
    for (let i = 1; i <= k; i++) {
      let d = '';
      for (let a = 0; a <= 24; a++) {
        const t = (a / 24) * Math.PI * 2;
        const rr = i * 11 + Math.sin(t * 3 + i) * 3 + r() * 2;
        d += `${a ? 'L' : 'M'}${(cx + Math.cos(t) * rr * 1.3).toFixed(1)} ${(cy + Math.sin(t) * rr).toFixed(1)} `;
      }
      contours += `<path d="${d}Z" fill="none" stroke="rgba(232,220,194,.07)" stroke-width="1"/>`;
    }
  }
  const [cx, cy] = MAP_POS.camp;
  let roads = '';
  let pins = '';
  for (const id of visible) {
    const [x, y] = MAP_POS[id];
    const st = game.locationState(id);
    const locked = st.locked.length > 0;
    const mx = (cx + x) / 2 + (y - cy) * 0.15, my = (cy + y) / 2 - (x - cx) * 0.15;
    roads += `<path d="M${cx} ${cy} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x} ${y}" fill="none" stroke="${sel === id ? '#e8763a' : 'rgba(232,220,194,.16)'}" stroke-width="${sel === id ? 1.8 : 1}" ${sel === id ? 'class="route"' : 'stroke-dasharray="2 4"'}/>`;
    const L = LOCATIONS[id];
    const col = locked ? '#6e6558' : DANGER_C[L.danger];
    const dep = game.s.depl?.[id] || 0;
    pins += `<g class="pin ${sel === id ? 'sel' : ''}" data-loc="${id}" transform="translate(${x} ${y})">
      <circle r="22" fill="transparent"/>
      ${sel === id ? `<circle class="pulse" r="13" fill="none" stroke="${col}" stroke-width="1.5"/>` : ''}
      <circle r="13" fill="#161310" stroke="${col}" stroke-width="${sel === id ? 2.2 : 1.4}"/>
      <g transform="translate(-7 -7)" color="${locked ? '#6e6558' : '#e9dfc9'}">${icon(locked ? 'Lock' : L.icon, { size: 14, stroke: 1.8 })}</g>
      <text y="26" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" letter-spacing=".04em" fill="${sel === id ? '#ffad6b' : locked ? 'rgba(232,220,194,.5)' : 'rgba(232,220,194,.82)'}">${(MAP_SHORT[id] || L.name).toUpperCase()}</text>
      ${!locked && dep ? `<g transform="translate(10 -16)">${[0, 1, 2].map((k) => `<circle cx="${k * 5}" r="1.8" fill="${k < 3 - dep ? '#b7bf7c' : 'rgba(232,220,194,.2)'}"/>`).join('')}</g>` : ''}
      ${!locked && !game.s.visited?.[id] ? `<circle cx="11" cy="-11" r="3.2" fill="#e2b55a" stroke="#161310" stroke-width="1.2"/>` : ''}
    </g>`;
  }
  return `<svg class="map" viewBox="0 0 340 236" xmlns="http://www.w3.org/2000/svg">
    <defs><pattern id="mapgrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(232,220,194,.045)"/></pattern></defs>
    <rect width="340" height="236" fill="#1b1713"/><rect width="340" height="236" fill="url(#mapgrid)"/>
    ${contours}
    <path d="M-10 120 C 40 110 70 140 110 132 S 170 100 200 150 S 280 130 350 100" fill="none" stroke="rgba(94,172,203,.28)" stroke-width="5" stroke-linecap="round"/>
    <path d="M-10 120 C 40 110 70 140 110 132 S 170 100 200 150 S 280 130 350 100" fill="none" stroke="rgba(94,172,203,.5)" stroke-width="1"/>
    ${roads}
    <g transform="translate(${cx} ${cy})"><circle r="30" fill="rgba(232,118,58,.06)"/><path d="M0 -12 L10 7 L-10 7 Z" fill="#e8763a"/><circle r="2.2" cy="2" fill="#1d0e05"/>
      <text y="22" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#e8763a" letter-spacing=".1em">ЛАГЕРЬ</text></g>
    ${pins}
    <g transform="translate(312 26)" stroke="rgba(232,220,194,.4)" fill="none"><circle r="11"/><path d="M0 -15 L3 0 L0 15 L-3 0 Z" fill="rgba(232,220,194,.25)"/></g>
    <text x="312" y="8" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7" fill="rgba(232,220,194,.5)">С</text>
    <g transform="translate(14 222)" fill="rgba(232,220,194,.5)" font-family="JetBrains Mono, monospace" font-size="7"><path d="M0 0H40" stroke="rgba(232,220,194,.5)"/><path d="M0 -3V3M20 -2V2M40 -3V3" stroke="rgba(232,220,194,.5)"/><text x="46" y="2.5">1 ЧАС ПУТИ</text></g>
    <rect x="0.5" y="0.5" width="339" height="235" fill="none" stroke="rgba(232,220,194,.14)"/>
  </svg>`;
}

function openMap() {
  let sel = null;
  openSheet({
    title: 'Вылазка',
    sub: () => (game.isNight ? 'Ночь: угроза выше, но добычи больше' : `${pad(game.s.hour)}:00 · куда идём?`),
    render: (body) => {
      const visible = Object.keys(LOCATIONS).filter((id) => !game.locationState(id).hidden);
      const unknown = Object.keys(LOCATIONS).length - visible.length;
      let info = '';
      if (sel) {
        const L = LOCATIONS[sel];
        const st = game.locationState(sel);
        info = `<div class="locinfo fade-in"><h3><span style="color:${DANGER_C[L.danger]}">${icon(L.icon, { size: 20 })}</span>${L.name}</h3><p>${L.desc}</p>
          <div class="meta"><span class="tag">Опасность <span class="pips red">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= L.danger ? 'on' : ''}"></i>`).join('')}</span></span><span class="tag">${icon('Clock', { size: 11 })}${st.travel} ч пути</span><span class="tag">${icon('Layers', { size: 11 })}${L.length[0]}–${L.length[1]} событий</span>
          ${L.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
          ${st.first ? `<span class="tag ok">${icon('Sparkles', { size: 11 })}впервые: +1 находка</span>` : ''}
          ${!st.first || st.depl ? `<span class="tag ${st.depl >= 2 ? 'no' : st.depl ? 'warn' : 'ok'}">${icon('Package', { size: 11 })}${DEPLETION_NAMES[st.depl]}</span>` : ''}
          ${game.isNight ? `<span class="tag ok">${icon('Moon', { size: 11 })}ночь: +1 находка</span>` : ''}
          ${st.locked.map((l) => `<span class="tag no">${icon('Lock', { size: 10 })}${l}</span>`).join('')}</div>
          ${WEATHER_MOD[game.s.weather]?.note ? `<div class="note wx">${itemArt('w_' + game.s.weather, 18) || icon(WEATHER[game.s.weather].icon, { size: 14 })}<span>${WEATHER_MOD[game.s.weather].note}</span></div>` : ''}</div>`;
      } else info = `<div class="note">${icon('MapPin', { size: 14 })}<span>Выберите точку на карте.${unknown ? ` Есть места, о которых вы пока не знаете (${unknown}).` : ''}</span></div>`;
      body.innerHTML = `<div class="mapwrap">${mapSvg(sel, visible)}</div>${info}`;
      body.onclick = (e) => {
        const c = e.target.closest('[data-loc]');
        if (!c) return;
        sel = c.dataset.loc;
        audio.play('tap');
        haptic(6);
        refreshSheet();
      };
    },
    foot: () => {
      const s = game.s;
      const st = sel ? game.locationState(sel) : { ok: false };
      const warns = [];
      const bag = s.bag;
      const has = (cat) => Object.keys(bag).some((id) => ITEMS[id].cat === cat && bag[id] > 0);
      if (!Object.keys(bag).some((id) => ITEMS[id].weapon && bag[id] > 0)) warns.push(['Swords', 'нет оружия']);
      if (!has('food')) warns.push(['Soup', 'нет еды']);
      if (!has('water')) warns.push(['Droplet', 'нет воды']);
      if (!has('med')) warns.push(['Bandage', 'нет лекарств']);
      if (game.isNight) warns.push(['Moon', 'ночь']);
      if (s.stats.health < 40) warns.push(['Heart', 'вы ранены']);
      const w = game.bagWeight();
      return `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px">${warns.length ? warns.map(([ic, t]) => `<span class="tag no">${icon(ic, { size: 11 })}${t}</span>`).join('') : `<span class="tag ok">${icon('Check', { size: 11 })}готовы к выходу</span>`}</div>
        <div style="display:flex;gap:6px"><button class="btn big" data-auto style="flex:none;padding:0 14px" aria-label="Собрать рюкзак">${icon('Sparkles', { size: 17 })}Собрать</button><button class="btn big" data-pack style="flex:none;padding:0 12px">${icon('Backpack', { size: 17 })}<span class="cost">${w}/${s.capacity}</span></button>
        <button class="btn big primary" data-go ${st.ok ? '' : 'disabled'}>${icon('Footprints', { size: 17 })}Выйти</button></div>`;
    },
    onFoot: (e) => {
      if (e.target.closest('[data-pack]')) { openInventory('stash'); return; }
      if (e.target.closest('[data-auto]')) { const n = game.autoPack(); audio.play(n ? 'item' : 'tap'); toast(n ? `Собрано в рюкзак: ${n}` : 'Нечего добавить', 'Backpack', n ? 'good' : ''); refreshSheet(); return; }
      if (e.target.closest('[data-go]') && sel) { closeSheet(); audio.play('depart'); game.startSortie(sel); }
    },
  });
}

function confirmRetreat() {
  const s = game.s;
  openSheet({
    title: 'Отступить?',
    sub: `Дорога домой: ${s.sortie.travel} ч`,
    render: (body) => {
      body.innerHTML = s.sortie.threat >= 60
        ? `<div class="note" style="color:#f0a796">${icon('TriangleAlert', { size: 15 })}<span>Угроза высока — по пути могут догнать. Бонусной добычи при отступлении не будет.</span></div>`
        : `<div class="note">${icon('Check', { size: 15 })}<span>Путь назад свободен. Бонусной добычи при отступлении не будет.</span></div>`;
    },
    foot: () => `<div style="display:flex;gap:8px"><button class="btn big ghost" data-no>Остаться</button><button class="btn big danger" data-yes>${icon('Undo2', { size: 17 })}Домой</button></div>`,
    onFoot: (e) => {
      if (e.target.closest('[data-no]')) closeSheet();
      if (e.target.closest('[data-yes]')) { closeSheet(); game.retreat(); }
    },
  });
}

function openGameMenu() {
  openSheet({
    title: 'Пауза',
    sub: () => `${CHARACTERS[game.s.character].name} · день ${game.s.day}${game.s.daily ? ' · забег дня' : ''}`,
    render: (body) => {
      const st = getMeta().settings;
      const s = game.s;
      const vol = ([k, , ic, name]) => `<div class="setting vol ${st[k] ? '' : 'off'}" data-vol="${k}"><button class="mute" aria-label="${name}: ${st[k] ? 'выключить' : 'включить'}">${icon(st[k] ? ic : 'VolumeX', { size: 19 })}</button><span class="nm">${name}</span><input type="range" min="0" max="100" step="5" value="${st[k]}" style="--v:${st[k]}%" aria-label="Громкость: ${name}"><output>${st[k]}</output></div>`;
      body.innerHTML = `<div class="sec">Громкость</div>` + VOLUMES.map(vol).join('') +
        `<div class="setting" data-set="haptics"><span class="mute">${icon('Vibrate', { size: 19 })}</span><span class="nm">Вибрация</span><div class="switch ${st.haptics ? 'on' : ''}"></div></div>` +
        `<div class="sec">Этот забег</div>
        <div class="runstats">
          <div><b>${s.stats_.cards}</b><span>${plural(s.stats_.cards, 'событие', 'события', 'событий')}</span></div>
          <div><b>${s.stats_.sorties}</b><span>${plural(s.stats_.sorties, 'вылазка', 'вылазки', 'вылазок')}</span></div>
          <div><b>${s.stats_.crafted}</b><span>создано</span></div>
          ${s.stats_.hordes ? `<div><b>${s.stats_.hordesWon || 0}/${s.stats_.hordes}</b><span>орд отбито</span></div>` : ''}
        </div>
        <div class="note">${icon('Info', { size: 14 })}<span>Свайп или стрелки ← → для выбора. Прогресс сохраняется автоматически.</span></div>`;
      const setVol = (row, v) => {
        const [k, ch, ic, name] = VOLUMES.find((x) => x[0] === row.dataset.vol);
        const was = st[k];
        if (was) lastVol[k] = was;
        st[k] = v;
        audio.setVolume(ch, v);
        const inp = row.querySelector('input');
        inp.value = v;
        inp.style.setProperty('--v', `${v}%`);
        row.querySelector('output').textContent = v;
        if (!was === !v) return;
        row.classList.toggle('off', !v);
        const b = row.querySelector('.mute');
        b.innerHTML = icon(v ? ic : 'VolumeX', { size: 19 });
        b.setAttribute('aria-label', `${name}: ${v ? 'выключить' : 'включить'}`);
      };
      const chOf = (row) => VOLUMES.find((x) => x[0] === row.dataset.vol)[1];
      body.oninput = (e) => { const row = e.target.closest('[data-vol]'); if (row) setVol(row, +e.target.value); };
      body.onchange = (e) => { const row = e.target.closest('[data-vol]'); if (row) { saveMeta(); audio.preview(chOf(row)); } };
      body.onclick = (e) => {
        const mute = e.target.closest('button.mute');
        if (mute) {
          const row = mute.closest('[data-vol]'), k = row.dataset.vol;
          setVol(row, st[k] ? 0 : lastVol[k] || (k === 'volMaster' ? 100 : 70));
          saveMeta();
          audio.preview(chOf(row));
          return;
        }
        const r = e.target.closest('[data-set]');
        if (!r) return;
        const k = r.dataset.set;
        const m = getMeta();
        m.settings[k] = !m.settings[k];
        saveMeta();
        if (k === 'haptics' && m.settings.haptics) haptic(20);
        audio.play('tap');
        refreshSheet();
      };
    },
    foot: () => `<div style="display:flex;gap:8px"><button class="btn big" data-home>${icon('House', { size: 17 })}В меню</button><button class="btn big danger" data-quit>${icon('Skull', { size: 17 })}Сдаться</button></div>`,
    onFoot: (e) => {
      if (e.target.closest('[data-home]')) { closeSheet(true); showMenu(); }
      if (e.target.closest('[data-quit]')) {
        confirmSheet('Закончить забег?', 'Очки наследия будут начислены за прожитые дни.', 'Сдаться', () => {
          game.s.over = { type: 'death', cause: 'quit', text: 'Вы сели у костра и больше не встали. Иногда сил просто не остаётся.' };
          game.save();
          showOver();
        });
      }
    },
  });
}

// =================== Финал ===================
const CAUSE_ART = { hunger: 'quiet', thirst: 'quiet', sanity: 'eye', quit: 'fire', event: 'body', wound: 'body', cold: 'snow' };

function showOver() {
  const s = game.s;
  if (!s?.over || $('.screen.over')) return;
  closeSheet(true);
  $('.pop')?.remove();
  const res = finishRun(s);
  game.clearSave();
  const win = s.over.type === 'ending';
  const E = win ? ENDINGS[s.over.ending] : null;
  audio.play(win ? 'win' : 'death');
  const ch = CHARACTERS[s.character];
  const photo = win
    ? art({ id: 'end_' + s.over.ending, subject: { ark: 'ship', settlement: 'group', warlord: 'warlord', pilgrim: 'tower' }[s.over.ending] || 'sky', scene: 'field', tone: 'good' })
    : art({ id: 'death' + s.day, subject: CAUSE_ART[s.over.cause] || 'body', scene: s.mode === 'sortie' && s.sortie ? LOC_SCENE[s.sortie.loc] : 'camp', tone: 'danger' });
  app.innerHTML = `
  <div class="screen over">
    <div class="obit">
      <div class="tape"></div>
      ${res.record ? `<div class="record">Новый рекорд</div>` : ''}
      <div class="label">${win ? 'Конец истории' : 'Последняя запись'} · ${esc(ch.name)}</div>
      <h2>${win ? E.name : 'Конец пути'}</h2>
      <div class="photo">${photo}</div>
      <div class="stamp">${win ? 'Выжил' : 'Погиб'}</div>
      <div class="days"><b>${res.days}</b><span>${plural(res.days, 'день', 'дня', 'дней')}<br>${tally(res.days)}</span></div>
      ${s.over.lastText && !win ? `<p class="last">«${esc(s.over.lastText)}»</p>` : ''}
      <p class="cause">${esc(s.over.text)}</p>
      <dl>
        <dt>Очки</dt><dd>${res.score}</dd>
        <dt>Вылазок</dt><dd>${s.stats_.sorties}</dd>
        <dt>Спутников</dt><dd>${s.companions.length}</dd>
        <dt>Наследие</dt><dd class="gold">+${res.points}</dd>
      </dl>
      ${res.newAch.length ? `<div class="ach-new">${res.newAch.map((a) => `<span class="tag">${icon(ACHIEVEMENTS[a].icon, { size: 12 })}${ACHIEVEMENTS[a].name}</span>`).join('')}</div>` : ''}
    </div>
    <div class="over-actions fade-in d5">
      <button class="btn big ghost" data-a="menu">${icon('House', { size: 17 })}Меню</button>
      <button class="btn big primary" data-a="again">${icon('RotateCcw', { size: 17 })}Ещё раз</button>
    </div>
  </div>`;
  app.querySelector('.over').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    audio.play('tap');
    if (b.dataset.a === 'menu') showMenu();
    if (b.dataset.a === 'again') { showMenu(); openCharSelect(); }
  });
}

function plural(n, one, few, many) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}
