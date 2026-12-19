// Интерфейс: экраны, свайп-карты, HUD, листы инвентаря/лагеря/карты, меню.
import { game, STAT_INFO, TIME_NAMES, WEATHER, KIND_NAMES } from '../core/engine.js';
import { ITEMS, STATUSES, CATEGORIES, CAT_ORDER } from '../data/items.js';
import { LOCATIONS, BUILDINGS, RECIPES, COMPANIONS, CHARACTERS, PERKS, ENDINGS, SEASONS, BLUEPRINTS } from '../data/world.js';
import { ALL_CARDS } from '../data/cards/index.js';
import { getMeta, saveMeta, buyPerk, unlockChar, finishRun, ACHIEVEMENTS, todayKey } from '../core/meta.js';
import { icon } from './icons.js';
import { audio, haptic } from './audio.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const STAT_KEYS = ['health', 'food', 'water', 'sanity'];
const CAT_COLOR = { food: '#ffb547', water: '#4fc3ff', med: '#ff5a6a', mind: '#b48cff', gear: '#ff8a3d', res: '#b9b2a6', valuable: '#f2c14e' };
const TONES = {
  neutral: ['#ff8a3d', 'linear-gradient(160deg,#2e2b2c 0%,#141317 100%)', 'Событие'],
  danger: ['#ff4d5e', 'linear-gradient(160deg,#4d161c 0%,#18090c 100%)', 'Опасность'],
  good: ['#5be3a0', 'linear-gradient(160deg,#173f30 0%,#0a1611 100%)', 'Удача'],
  mystic: ['#a98bff', 'linear-gradient(160deg,#30225a 0%,#100c1d 100%)', 'Знак'],
  trade: ['#f2c14e', 'linear-gradient(160deg,#4a3b19 0%,#18130a 100%)', 'Сделка'],
  people: ['#6cc4ff', 'linear-gradient(160deg,#183650 0%,#09131b 100%)', 'Люди'],
  nature: ['#8fd46b', 'linear-gradient(160deg,#273d1d 0%,#0c150a 100%)', 'Природа'],
};
const VERSION = '1.0';

let world = null;
let app = null;
let busy = false;
let cardKey = '';
let sheet = null;
let lastMode = null;
let heartTimer = null;

export function initApp(w) {
  world = w;
  app = $('#app');
  const m = getMeta();
  audio.enabled = m.settings.sound;
  audio.music = m.settings.music;
  game.on('update', onUpdate);
  window.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', () => audio.unlock(), { once: false, passive: true });
  heartTimer = setInterval(() => {
    if (game.s && !game.s.over && $('.screen.game') && game.s.stats.health < 25) { audio.play('heart'); if (getMeta().settings.haptics) haptic([30, 120, 20]); }
  }, 1300);
  showMenu();
}

// =================== Главное меню ===================
function showMenu() {
  closeSheet(true);
  const m = getMeta();
  const save = game.hasSave();
  const dk = todayKey();
  const dailyBest = m.daily[dk];
  world.setLocation('camp');
  world.setTime(21.5);
  world.setWeather('clear');
  world.setCamp({ buildings: {}, companions: [] });
  audio.setEnv({ mode: 'camp', weather: 'clear' });
  app.innerHTML = `
  <div class="screen menu">
    <div class="logo fade-in">
      <div class="logo-mark">${icon('Flame', { size: 38, stroke: 1.6 })}</div>
      <h1>SURVME</h1>
      <p>Каждый выбор — последний</p>
      <div class="menu-stats">
        <span class="pill glass"><span class="points">${icon('Sparkles', { size: 15 })}${m.points}</span><span class="muted">наследие</span></span>
        <span class="pill glass">${icon('Trophy', { size: 15 })}<span class="day">${m.best.days}</span><span class="muted">дн. рекорд</span></span>
      </div>
    </div>
    <div class="menu-actions">
      ${save ? `<button class="btn big primary fade-in d1" data-a="continue">${icon('Play', { size: 18 })}Продолжить · день ${save.day}</button>` : ''}
      <button class="btn big ${save ? '' : 'primary'} fade-in d2" data-a="new">${icon('Footprints', { size: 18 })}Новый забег</button>
      <button class="btn big daily-btn fade-in d3" data-a="daily"><span style="display:flex;align-items:center;gap:8px">${icon('CalendarDays', { size: 18 })}Забег дня</span><small>${dailyBest ? `лучший: ${dailyBest} дн.` : dk.split('-').reverse().slice(0, 2).join('.')}</small></button>
      <div class="menu-row fade-in d4">
        <button class="btn" data-a="legacy">${icon('Sparkles', { size: 20 })}Наследие</button>
        <button class="btn" data-a="ach">${icon('Trophy', { size: 20 })}Достижения</button>
        <button class="btn" data-a="chron">${icon('ScrollText', { size: 20 })}Летопись</button>
      </div>
      <div class="version">v${VERSION} · ${ALL_CARDS.length} событий</div>
    </div>
  </div>`;
  app.querySelector('.menu').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    audio.unlock();
    audio.play('tap');
    const a = b.dataset.a;
    if (a === 'continue') { game.load(); enterGame(); }
    if (a === 'new') { if (save && !confirm('Начать заново? Текущий забег будет потерян.')) return; openCharSelect(); }
    if (a === 'daily') { if (save && !confirm('Начать забег дня? Текущий забег будет потерян.')) return; game.newRun({ character: 'drifter', daily: true }); enterGame(); }
    if (a === 'legacy') openLegacy();
    if (a === 'ach') openAchievements();
    if (a === 'chron') openChronicle();
  });
}

function openCharSelect() {
  let sel = 'drifter';
  openSheet({
    title: 'Кто вы?',
    sub: 'Выберите выжившего',
    render: (body) => {
      const m = getMeta();
      body.innerHTML = Object.entries(CHARACTERS).map(([id, c], i) => {
        const open = m.chars[id];
        return `<div class="char-card ${sel === id ? 'sel' : ''} ${open ? '' : 'locked'}" data-c="${id}" style="animation-delay:${i * 40}ms">
          <div class="tile" style="--c:var(--accent)">${icon(c.icon, { size: 22 })}</div>
          <div class="row-main"><div class="row-name">${c.name}</div><div class="row-desc">${c.desc}</div>
          <div class="row-fx">${Object.entries(c.start).map(([it, n]) => `<span class="mini">${icon(ITEMS[it].icon, { size: 12 })}${ITEMS[it].name}${n > 1 ? ' ×' + n : ''}</span>`).join('')}</div></div>
          ${open ? '' : `<button class="btn ${m.points >= c.cost ? 'primary' : ''}" data-unlock="${id}" ${m.points >= c.cost ? '' : 'disabled'}>${icon('Sparkles', { size: 14 })}${c.cost}</button>`}
        </div>`;
      }).join('');
      body.onclick = (e) => {
        const u = e.target.closest('[data-unlock]');
        if (u) { if (unlockChar(u.dataset.unlock)) { audio.play('good'); toast(`Открыт: ${CHARACTERS[u.dataset.unlock].name}`, 'Sparkles', 'gold'); sel = u.dataset.unlock; } refreshSheet(); return; }
        const c = e.target.closest('[data-c]');
        if (c && getMeta().chars[c.dataset.c]) { sel = c.dataset.c; audio.play('tap'); refreshSheet(); }
      };
    },
    foot: () => `<button class="btn big primary" data-go>${icon('Play', { size: 18 })}Начать</button>`,
    onFoot: (e) => { if (e.target.closest('[data-go]')) { closeSheet(true); game.newRun({ character: sel }); enterGame(); } },
  });
}

function openLegacy() {
  let tab = 'perks';
  openSheet({
    title: 'Наследие',
    sub: () => `<span class="points">${icon('Sparkles', { size: 14 })}${getMeta().points}</span> — очки за прожитые дни, достижения и концовки`,
    tabs: [['perks', 'Навыки'], ['chars', 'Персонажи']],
    tab: () => tab,
    onTab: (t) => (tab = t),
    render: (body) => {
      const m = getMeta();
      if (tab === 'perks') {
        body.innerHTML = Object.entries(PERKS).map(([id, p], i) => {
          const l = m.perks[id] || 0;
          const max = l >= p.max;
          const cost = p.cost[l];
          return `<div class="row" style="animation-delay:${i * 30}ms"><div class="tile" style="--c:var(--accent-2)">${icon(p.icon, { size: 20 })}</div>
            <div class="row-main"><div class="row-name">${p.name}<span class="lvl-dots">${Array.from({ length: p.max }, (_, k) => `<i class="${k < l ? 'on' : ''}"></i>`).join('')}</span></div>
            <div class="row-desc">${p.desc(max ? l : l + 1)}</div></div>
            ${max ? `<span class="mini ok">${icon('Check', { size: 12 })}макс.</span>` : `<button class="btn ${m.points >= cost ? 'primary' : ''}" data-perk="${id}" ${m.points >= cost ? '' : 'disabled'}>${icon('Sparkles', { size: 14 })}${cost}</button>`}
          </div>`;
        }).join('') + `<div class="locked-note">${icon('Info', { size: 14 })}Навыки не действуют в забеге дня.</div>`;
      } else {
        body.innerHTML = Object.entries(CHARACTERS).map(([id, c]) => `<div class="char-card ${m.chars[id] ? '' : 'locked'}"><div class="tile" style="--c:var(--accent)">${icon(c.icon, { size: 22 })}</div><div class="row-main"><div class="row-name">${c.name}</div><div class="row-desc">${c.desc}</div></div>
          ${m.chars[id] ? `<span class="mini ok">${icon('Check', { size: 12 })}открыт</span>` : `<button class="btn ${m.points >= c.cost ? 'primary' : ''}" data-unlock="${id}" ${m.points >= c.cost ? '' : 'disabled'}>${icon('Sparkles', { size: 14 })}${c.cost}</button>`}</div>`).join('');
      }
      body.onclick = (e) => {
        const p = e.target.closest('[data-perk]');
        if (p && buyPerk(p.dataset.perk)) { audio.play('good'); haptic(15); refreshSheet(); refreshMenuIfOpen(); }
        const u = e.target.closest('[data-unlock]');
        if (u && unlockChar(u.dataset.unlock)) { audio.play('good'); refreshSheet(); refreshMenuIfOpen(); }
      };
    },
  });
}

function refreshMenuIfOpen() {
  const pts = $('.menu .points');
  if (pts) pts.innerHTML = `${icon('Sparkles', { size: 15 })}${getMeta().points}`;
}

function openAchievements() {
  openSheet({
    title: 'Достижения',
    sub: () => `${Object.keys(getMeta().achievements).length} из ${Object.keys(ACHIEVEMENTS).length}`,
    render: (body) => {
      const m = getMeta();
      body.innerHTML = `<div class="ach-grid">${Object.entries(ACHIEVEMENTS).map(([id, a]) => `<div class="ach ${m.achievements[id] ? 'on' : 'off'}">${icon(a.icon, { size: 20, cls: '' })}<b>${a.name}</b><span>${a.desc}</span></div>`).join('')}</div>`;
    },
  });
}

function openChronicle() {
  openSheet({
    title: 'Летопись',
    sub: () => `Забегов: ${getMeta().runs}`,
    render: (body) => {
      const m = getMeta();
      const seen = Object.keys(m.seen).length;
      const total = ALL_CARDS.filter((c) => !c.id.startsWith('tut_')).length;
      body.innerHTML = `
        <div class="group-title">Концовки</div>
        <div class="ach-grid">${Object.entries(ENDINGS).map(([id, e]) => `<div class="ach ${m.endings[id] ? 'on' : 'off'}">${icon(m.endings[id] ? e.icon : 'Lock', { size: 20 })}<b>${m.endings[id] ? e.name : '???'}</b><span>${m.endings[id] ? `достигнута ×${m.endings[id]}` : 'не найдена'}</span></div>`).join('')}</div>
        <div class="group-title">Архив событий</div>
        <div class="row"><div class="tile" style="--c:var(--mystic)">${icon('ScrollText', { size: 20 })}</div><div class="row-main"><div class="row-name">${seen} / ${total}</div><div class="row-desc">Разных событий увидено</div>
        <div class="threat-track" style="margin-top:8px"><div class="threat-fill" style="width:${Math.min(100, (seen / total) * 100)}%;background:linear-gradient(90deg,#6cc4ff,#a98bff)"></div></div></div></div>
        <div class="group-title">Последние забеги</div>
        ${m.history.length ? m.history.map((h) => `<div class="hist"><span class="d">${h.days} дн.</span><span class="c">${h.ending ? '★ ' + ENDINGS[h.ending].name : esc(h.cause || '')}</span><span class="mini">${CHARACTERS[h.char]?.name || ''}${h.daily ? ' · день' : ''}</span></div>`).join('') : `<div class="empty">${icon('Hourglass', { size: 28 })}История ещё не написана</div>`}`;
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
    <div class="topbar">
      <div class="pill glass" id="clock"></div>
      <div class="grow"></div>
      <button class="icon-btn glass" data-a="menu" aria-label="Меню">${icon('Menu', { size: 18 })}</button>
    </div>
    <div class="stats glass" id="stats">
      ${STAT_KEYS.map((k) => `<button class="stat" data-stat="${k}" aria-label="${STAT_INFO[k].name}"><span class="stat-dot"></span><div class="stat-orb" style="--c:${STAT_INFO[k].color}">${icon(STAT_INFO[k].icon, { size: 20 })}</div><span class="stat-val">0</span></button>`).join('')}
    </div>
    <div class="statuses" id="statuses"></div>
    <div id="sortiebar"></div>
    <div class="stage">
      <div class="prompt" id="prompt"><div class="prompt-title"></div><div class="prompt-text"></div></div>
      <div class="card-wrap" id="cardwrap"><div class="card-under u2"></div><div class="card-under"></div></div>
      <div class="hints" id="hints"></div>
    </div>
    <div class="dock glass" id="dock"></div>
  </div>`;
  const scr = $('.screen.game');
  scr.addEventListener('click', onGameClick);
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
  if (b.dataset.status) { const st = STATUSES[b.dataset.status]; return toast(`${st.name}: ${st.cure}`, st.icon); }
  const a = b.dataset.a;
  if (a === 'menu') openGameMenu();
  if (a === 'bag') openInventory('bag');
  if (a === 'camp') openCamp();
  if (a === 'map') openMap();
  if (a === 'retreat') confirmRetreat();
}

function updateHud() {
  const s = game.s;
  if (!s || !$('.screen.game')) return;
  const w = WEATHER[s.weather];
  const tod = game.tod;
  $('#clock').innerHTML = `${icon('Calendar', { size: 15 })}<span class="day">День ${s.day}</span><span class="sep"></span>${icon(tod === 'night' ? 'Moon' : tod === 'evening' ? 'Sunset' : tod === 'morning' ? 'Sunrise' : 'Sun', { size: 15 })}<span class="muted">${String(s.hour).padStart(2, '0')}:00</span><span class="sep"></span>${icon(w.icon, { size: 15 })}<span class="sep"></span>${icon(SEASONS[s.season].icon, { size: 15 })}<span class="muted">${SEASONS[s.season].name}</span>${s.daily ? `<span class="sep"></span>${icon('CalendarDays', { size: 14 })}` : ''}`;
  for (const k of STAT_KEYS) {
    const el = $(`[data-stat="${k}"]`);
    const v = s.stats[k];
    const max = k === 'health' ? s.maxHealth : 100;
    const orb = el.querySelector('.stat-orb');
    orb.style.setProperty('--lvl', Math.max(0.02, v / max));
    orb.classList.toggle('low', v < 25);
    el.querySelector('.stat-val').textContent = Math.round(v);
  }
  $('#statuses').innerHTML = Object.keys(s.statuses).map((id) => {
    const st = STATUSES[id];
    return `<button class="status-chip" data-status="${id}" style="--c:${st.color}">${icon(st.icon, { size: 13 })}${st.name}</button>`;
  }).join('');
  // вылазка
  const sb = $('#sortiebar');
  if (s.mode === 'sortie' && s.sortie) {
    const L = LOCATIONS[s.sortie.loc];
    sb.innerHTML = `<div class="sortie-bar glass"><div class="loc">${icon(L.icon, { size: 18 })}${L.name}</div>
      <div class="threat"><div class="threat-label"><span>Угроза</span><span>${Math.round(s.sortie.threat)}%</span></div><div class="threat-track"><div class="threat-fill" style="width:${s.sortie.threat}%"></div></div></div>
      <span class="mini">${icon('Backpack', { size: 12 })}${game.bagWeight()}/${s.capacity}</span></div>`;
  } else sb.innerHTML = '';
  // док
  const dock = $('#dock');
  if (s.mode === 'sortie') {
    dock.className = 'dock glass';
    dock.style.gridTemplateColumns = '1fr 1fr';
    dock.innerHTML = `<button class="dock-btn" data-a="bag">${icon('Backpack', { size: 22 })}Рюкзак</button><button class="dock-btn danger" data-a="retreat">${icon('Undo2', { size: 22 })}Отступить</button>`;
  } else {
    const canBuild = Object.keys(BUILDINGS).filter((b) => game.buildState(b).can).length;
    const lowSupplies = (s.stats.food < 30 && foodItems('food').length) || (s.stats.water < 30 && foodItems('water').length);
    dock.className = 'dock glass three';
    dock.style.gridTemplateColumns = '';
    dock.innerHTML = `<button class="dock-btn" data-a="bag">${icon('Backpack', { size: 22 })}Запасы${lowSupplies ? '<span class="badge warn">!</span>' : ''}</button>
      <button class="dock-btn" data-a="camp">${icon('Hammer', { size: 22 })}Лагерь${canBuild ? `<span class="badge">${canBuild}</span>` : ''}</button>
      <button class="dock-btn primary" data-a="map">${icon('Map', { size: 22 })}Вылазка</button>`;
  }
}

function syncWorld(instant = false) {
  const s = game.s;
  if (!s) return;
  world.setTime(s.hour + 0.5, instant);
  world.setWeather(s.weather);
  world.setSeason(s.season);
  world.setCamp({ buildings: s.buildings, companions: s.companions });
  audio.setEnv({ mode: s.mode, weather: s.weather });
  const sceneId = s.mode === 'sortie' && s.sortie ? LOCATIONS[s.sortie.loc].scene : 'camp';
  const variant = s.mode === 'sortie' && s.sortie ? s.sortie.loc : null;
  if (lastMode !== null && lastMode !== sceneId + variant && !instant) {
    const fade = $('#fx-fade');
    fade.classList.add('on');
    setTimeout(() => { world.setLocation(sceneId, variant); fade.classList.remove('on'); }, 550);
  } else world.setLocation(sceneId, variant);
  lastMode = sceneId + variant;
}

// ---------- Карта ----------
function renderCard(force = false) {
  const v = game.view();
  const s = game.s;
  if (!v) return;
  const key = JSON.stringify([s.current, s.cardCount, s.mode]);
  if (!force && key === cardKey) { updateCardMeta(v); return; }
  cardKey = key;
  const [toneColor, toneBg, toneName] = TONES[v.tone] || TONES.neutral;
  const prompt = $('#prompt');
  prompt.style.setProperty('--tone', toneColor);
  prompt.classList.remove('swap');
  void prompt.offsetWidth;
  prompt.classList.add('swap');
  prompt.querySelector('.prompt-title').innerHTML = `${esc(v.title)}`;
  prompt.querySelector('.prompt-text').textContent = v.text;

  const wrap = $('#cardwrap');
  $$('.card', wrap).forEach((c) => c.remove());
  const el = document.createElement('div');
  el.className = `card flip-in ${v.kind !== 'card' ? 'result' : ''}`;
  el.style.setProperty('--tone', toneColor);
  el.style.setProperty('--card-bg', toneBg);
  let badge = toneName;
  if (v.kind === 'card' && s.mode === 'sortie' && v.deck !== 'sortie' && LOCATIONS[v.deck]) badge = LOCATIONS[v.deck].name;
  if (v.kind === 'result') badge = v.success === false ? 'Неудача' : v.success ? 'Успех' : v.back ? 'Возвращение' : 'Итог';
  if (v.kind === 'report') badge = `${v.weather.name}`;
  if (v.kind === 'sortie_end') badge = 'Решение';
  if (v.deck === 'story') badge = 'История';
  const chips = v.kind === 'result' ? logChips(v.log || []) : v.kind === 'report' ? Object.entries(v.gains).map(([id, n]) => itemChip(id, n)).join('') : '';
  el.innerHTML = `
    <div class="card-face card-front">
      <div class="card-art"><div class="rings"></div><div class="card-icon">${icon(v.icon, { size: 104, stroke: 1.15 })}</div></div>
      <div class="card-badge">${esc(badge)}</div>
      ${v.kind === 'report' ? `<div class="card-corner">${icon(v.weather.icon, { size: 20 })}</div>` : ''}
      <div class="card-log">${chips}</div>
      <div class="choice-label left"></div><div class="choice-label right"></div>
    </div>
    <div class="card-face card-back">${icon('Flame', { size: 56, stroke: 1.2 })}</div>`;
  wrap.appendChild(el);
  el.addEventListener('animationend', (e) => { if (e.animationName === 'flipIn') el.classList.remove('flip-in'); });
  updateCardMeta(v);
  attachSwipe(el);
  audio.play('flip');
  world.setLean(0);
}

function oddsClass(p) { return p >= 0.65 ? 'hi' : p >= 0.4 ? 'mid' : 'lo'; }

function choiceMeta(c) {
  let m = '';
  if (c.chance !== undefined) m += `<span class="odds ${oddsClass(c.chance)}">${icon('Dices', { size: 12 })}${Math.round(c.chance * 100)}% · ${KIND_NAMES[c.kind]}</span>`;
  if (c.cost) m += Object.entries(c.cost).map(([id, n]) => `<span class="cost">${icon(ITEMS[id].icon, { size: 12 })}−${n} ${ITEMS[id].name}</span>`).join('');
  if (c.gated) m += `<span class="odds hi">${icon('Sparkles', { size: 12 })}особый вариант</span>`;
  if (c.risk) m += `<span class="cost">${icon('TriangleAlert', { size: 12 })}+угроза</span>`;
  return m;
}

function updateCardMeta(v) {
  const el = $('.card');
  if (!el) return;
  for (const side of ['left', 'right']) {
    const c = v[side];
    el.querySelector(`.choice-label.${side}`).innerHTML = `${esc(c.label)}<div class="meta">${choiceMeta(c)}</div>`;
  }
  const single = v.kind !== 'card' && v.kind !== 'sortie_end';
  const h = $('#hints');
  const mini = (c) => (c.chance !== undefined ? `<span class="odds-mini">${Math.round(c.chance * 100)}%</span>` : '');
  h.innerHTML = single
    ? `<button class="hint glass single" data-hint="right"><span>${esc(v.right.label)}</span>${icon('ChevronRight', { size: 16 })}</button>`
    : `<button class="hint glass left" data-hint="left">${icon('ChevronLeft', { size: 16 })}<span>${esc(v.left.label)}</span>${mini(v.left)}</button>
       <button class="hint glass right" data-hint="right">${mini(v.right)}<span>${esc(v.right.label)}</span>${icon('ChevronRight', { size: 16 })}</button>`;
}

function setPreview(dx, width) {
  const v = game.view();
  if (!v) return;
  const side = dx < 0 ? 'left' : 'right';
  const o = Math.max(0, Math.min(1, (Math.abs(dx) - 12) / (width * 0.18)));
  const card = $('.card');
  if (!card) return;
  card.querySelector('.choice-label.left').style.opacity = side === 'left' ? o : 0;
  card.querySelector('.choice-label.right').style.opacity = side === 'right' ? o : 0;
  const pv = o > 0.35 ? v[side].preview : {};
  for (const k of STAT_KEYS) {
    const dot = $(`[data-stat="${k}"] .stat-dot`);
    const p = pv[k];
    dot.className = 'stat-dot' + (p ? ' on' + (p.mag > 9 ? ' big' : '') + (p.dir === 1 ? ' pos' : p.dir === -1 ? ' neg' : p.dir === 2 ? ' mix' : '') : '');
  }
  $$('.hint').forEach((hn) => hn.classList.toggle('active', o > 0.35 && hn.dataset.hint === side));
}

function clearPreview() {
  $$('.stat-dot').forEach((d) => (d.className = 'stat-dot'));
  $$('.choice-label').forEach((l) => (l.style.opacity = 0));
  $$('.hint').forEach((h) => h.classList.remove('active'));
}

function attachSwipe(el) {
  let sx = 0, sy = 0, dx = 0, dy = 0, t0 = 0, active = false, crossed = false, pid = null;
  const width = () => el.offsetWidth || 300;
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
    el.style.transform = `translate(${dx}px, ${dy + Math.abs(dx) * 0.06}px) rotate(${dx * 0.055}deg)`;
    setPreview(dx, w);
    world.setLean(dx / w);
    const over = Math.abs(dx) > w * 0.3;
    if (over !== crossed) { crossed = over; if (over && getMeta().settings.haptics) haptic(8); }
  });
  const end = (e) => {
    if (!active || e.pointerId !== pid) return;
    active = false;
    el.classList.remove('dragging');
    const w = width();
    const vel = dx / Math.max(1, performance.now() - t0);
    if (Math.abs(dx) > w * 0.3 || (Math.abs(vel) > 0.6 && Math.abs(dx) > 40)) commit(dx < 0 ? 'left' : 'right');
    else {
      el.style.transition = 'transform .5s cubic-bezier(.34,1.56,.64,1)';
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
  if (v && v.kind !== 'card' && v.kind !== 'sortie_end') side = 'right';
  busy = true;
  const el = $('.card');
  const dir = side === 'left' ? -1 : 1;
  audio.whoosh(dir);
  if (getMeta().settings.haptics) haptic(12);
  if (el) {
    setPreview(dir * 200, 300);
    el.style.transition = 'transform .38s cubic-bezier(.55,0,.75,.4), opacity .38s';
    el.style.transform = `translate(${dir * window.innerWidth * 1.1}px, 60px) rotate(${dir * 28}deg)`;
    el.style.opacity = '0.2';
  }
  setTimeout(() => {
    clearPreview();
    world.setLean(0);
    busy = false;
    game.choose(side);
  }, 300);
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
  if (s.over) {
    setTimeout(() => showOver(), 700);
    return;
  }
  renderCard();
}

function processLog(log, { skipItems = false, used } = {}) {
  const deltas = {};
  let damage = 0, heal = 0;
  for (const e of log) {
    if (e.t === 'stat') { deltas[e.k] = (deltas[e.k] || 0) + e.d; if (e.k === 'health') { if (e.d < 0) damage -= e.d; else heal += e.d; } }
  }
  for (const [k, d] of Object.entries(deltas)) {
    if (!d) continue;
    const st = $(`[data-stat="${k}"]`);
    if (!st) continue;
    const orb = st.querySelector('.stat-orb');
    orb.classList.remove('up', 'down');
    void orb.offsetWidth;
    orb.classList.add(d > 0 ? 'up' : 'down');
    const f = document.createElement('span');
    f.className = `stat-float ${d > 0 ? 'pos' : 'neg'}`;
    f.textContent = (d > 0 ? '+' : '') + Math.round(d);
    st.appendChild(f);
    setTimeout(() => f.remove(), 1300);
  }
  if (damage >= 5) { flash('bad'); world.hit(Math.min(1.2, damage / 20)); if (getMeta().settings.haptics) haptic([20, 40, 30]); }
  else if (heal >= 10) flash('good');
  if (used) audio.play('use');
  let itemSound = false;
  for (const e of log) {
    if (e.t === 'item' && !e.quiet && !skipItems) { toast(`${e.n > 0 ? '+' : '−'}${Math.abs(e.n)} ${ITEMS[e.id].name}${e.raid ? ' (украдено)' : ''}`, ITEMS[e.id].icon, e.n > 0 ? 'good' : 'bad'); if (e.n > 0) itemSound = true; }
    if (e.t === 'drop') toast(`Рюкзак полон: ${ITEMS[e.id].name} ×${e.n} брошено`, 'Backpack', 'bad');
    if (e.t === 'status' && !e.quiet) toast(e.add ? `${STATUSES[e.id].name}!` : `Вылечено: ${STATUSES[e.id].name.toLowerCase()}`, STATUSES[e.id].icon, e.add ? 'bad' : 'good');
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
    if (e.t === 'status' && !e.quiet) out.push(`<span class="chip ${e.add ? 'neg' : 'pos'}">${icon(STATUSES[e.id].icon, { size: 14 })}${STATUSES[e.id].name}</span>`);
    if (e.t === 'comp') out.push(`<span class="chip ${e.add ? 'pos' : 'neg'}">${icon(COMPANIONS[e.id].icon, { size: 14 })}${COMPANIONS[e.id].name}</span>`);
    if (e.t === 'bp') out.push(`<span class="chip warn">${icon('ScrollText', { size: 14 })}Чертёж</span>`);
    if (e.t === 'drop') out.push(`<span class="chip warn">${icon('Backpack', { size: 14 })}не влезло</span>`);
  }
  return Object.entries(items).filter(([, n]) => n).map(([id, n]) => itemChip(id, n)).join('') + out.join('');
}

function itemChip(id, n) {
  return `<span class="chip ${n > 0 ? 'pos' : 'neg'}">${icon(ITEMS[id].icon, { size: 14 })}${ITEMS[id].name}<span class="n">${n > 0 ? '+' : '−'}${Math.abs(n)}</span></span>`;
}

function flash(kind) {
  const f = $('#fx-flash');
  f.className = 'fx on' + (kind === 'good' ? ' good' : '');
  requestAnimationFrame(() => requestAnimationFrame(() => (f.className = 'fx' + (kind === 'good' ? ' good' : ''))));
}

const toastBox = () => $('.toasts') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toasts' }));
function toast(text, ic = 'Info', kind = '') {
  const box = toastBox();
  if (box.children.length > 4) box.firstChild.remove();
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.innerHTML = `${icon(ic, { size: 16 })}<span>${esc(text)}</span>`;
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 350); }, 2300);
}

// =================== Листы ===================
function openSheet(cfg) {
  closeSheet(true);
  const bd = document.createElement('div');
  bd.className = 'sheet-backdrop';
  const sh = document.createElement('div');
  sh.className = 'sheet';
  sh.innerHTML = `<div class="sheet-grip"></div><div class="sheet-head"><div class="row-main"><div class="sheet-title"></div><div class="sheet-sub"></div></div><button class="icon-btn" data-close aria-label="Закрыть">${icon('X', { size: 18 })}</button></div><div class="seg-wrap"></div><div class="sheet-body"></div><div class="sheet-foot-wrap"></div>`;
  document.body.append(bd, sh);
  sheet = { cfg, el: sh, bd };
  bd.addEventListener('click', () => closeSheet());
  sh.querySelector('[data-close]').addEventListener('click', () => closeSheet());
  sh.querySelector('.seg-wrap').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) { cfg.onTab(b.dataset.tab); audio.play('tap'); refreshSheet(true); }
  });
  sh.querySelector('.sheet-foot-wrap').addEventListener('click', (e) => cfg.onFoot?.(e));
  // свайп вниз для закрытия
  let sy = 0, dy = 0, drag = false;
  const head = [sh.querySelector('.sheet-grip'), sh.querySelector('.sheet-head')];
  head.forEach((h) => {
    h.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = true; sy = e.clientY; dy = 0; sh.classList.add('dragging'); h.setPointerCapture(e.pointerId); });
    h.addEventListener('pointermove', (e) => { if (!drag) return; dy = Math.max(0, e.clientY - sy); sh.style.transform = `translate(-50%, ${dy}px)`; });
    const up = () => { if (!drag) return; drag = false; sh.classList.remove('dragging'); sh.style.transform = ''; if (dy > 90) closeSheet(); };
    h.addEventListener('pointerup', up);
    h.addEventListener('pointercancel', up);
  });
  refreshSheet(true);
  requestAnimationFrame(() => { bd.classList.add('on'); sh.classList.add('on'); });
}

function refreshSheet(resetScroll = false) {
  if (!sheet) return;
  const { cfg, el } = sheet;
  const body = el.querySelector('.sheet-body');
  const scroll = body.scrollTop;
  el.querySelector('.sheet-title').textContent = typeof cfg.title === 'function' ? cfg.title() : cfg.title;
  el.querySelector('.sheet-sub').innerHTML = typeof cfg.sub === 'function' ? cfg.sub() : cfg.sub || '';
  const tabs = typeof cfg.tabs === 'function' ? cfg.tabs() : cfg.tabs;
  el.querySelector('.seg-wrap').innerHTML = tabs ? `<div class="seg">${tabs.map(([id, name, extra]) => `<button data-tab="${id}" class="${cfg.tab() === id ? 'on' : ''}">${name}${extra ? `<span class="cnt">${extra}</span>` : ''}</button>`).join('')}</div>` : '';
  cfg.render(body);
  const foot = cfg.foot?.();
  el.querySelector('.sheet-foot-wrap').innerHTML = foot ? `<div class="sheet-foot">${foot}</div>` : '';
  body.scrollTop = resetScroll ? 0 : scroll;
}

function closeSheet(instant = false) {
  if (!sheet) return;
  const { el, bd } = sheet;
  sheet = null;
  if (instant) { el.remove(); bd.remove(); return; }
  el.classList.remove('on');
  bd.classList.remove('on');
  setTimeout(() => { el.remove(); bd.remove(); }, 450);
}

// ---------- Инвентарь ----------
function useMinis(it) {
  const out = [];
  const u = it.use || {};
  for (const k of STAT_KEYS) if (u[k]) out.push(`<span class="mini" style="--c:${u[k] > 0 ? STAT_INFO[k].color : 'var(--danger)'}">${icon(STAT_INFO[k].icon, { size: 11 })}${u[k] > 0 ? '+' : ''}${u[k]}</span>`);
  (u.cure || []).forEach((c) => out.push(`<span class="mini ok">${icon(STATUSES[c].icon, { size: 11 })}лечит</span>`));
  if (u.capacity) out.push(`<span class="mini ok">${icon('Backpack', { size: 11 })}+${u.capacity}</span>`);
  if (it.risk) out.push(`<span class="mini no">${icon('TriangleAlert', { size: 11 })}риск ${Math.round(it.risk.p * 100)}%</span>`);
  if (it.w === 0) out.push(`<span class="mini">${icon('Feather', { size: 11 })}без веса</span>`);
  return out.join('');
}

function itemRows(box, where) {
  const s = game.s;
  const ids = Object.keys(box).filter((id) => box[id] > 0);
  if (!ids.length) return '';
  let html = '';
  let i = 0;
  for (const cat of CAT_ORDER) {
    const list = ids.filter((id) => ITEMS[id].cat === cat);
    if (!list.length) continue;
    html += `<div class="group-title">${icon(CATEGORIES[cat].icon, { size: 13 })}${CATEGORIES[cat].name}</div>`;
    for (const id of list) {
      const it = ITEMS[id];
      const n = box[id];
      const canUse = !!it.use && (s.mode === 'camp' || where === 'bag');
      let actions = '';
      if (canUse) actions += `<button class="btn good" data-use="${id}" data-from="${where}">Исп.</button>`;
      if (s.mode === 'camp') actions += `<button class="btn sq" data-move="${id}" data-to="${where === 'bag' ? 'stash' : 'bag'}" aria-label="Перенести">${icon(where === 'bag' ? 'Archive' : 'Backpack', { size: 16 })}</button>`;
      else actions += `<button class="btn sq ghost" data-drop="${id}" aria-label="Выбросить">${icon('Trash2', { size: 16 })}</button>`;
      html += `<div class="row" style="animation-delay:${Math.min(i++, 12) * 18}ms"><div class="tile" style="--c:${CAT_COLOR[cat]}">${icon(it.icon, { size: 20 })}<span class="qty">${n}</span></div>
        <div class="row-main"><div class="row-name">${it.name}</div>${it.use ? `<div class="row-fx">${useMinis(it)}</div>` : `<div class="row-desc">${it.desc}</div>`}</div>
        <div class="row-actions">${actions}</div></div>`;
    }
  }
  return html;
}

function openInventory(start = 'bag') {
  let tab = game.s.mode === 'sortie' ? 'bag' : start;
  let holdTimer = null, held = false;
  openSheet({
    title: () => (game.s.mode === 'sortie' ? 'Рюкзак' : 'Запасы'),
    sub: () => (game.s.mode === 'sortie' ? 'Схрон далеко. Только то, что с собой.' : 'Удерживайте перенос, чтобы переложить всё'),
    tabs: () => (game.s.mode === 'sortie' ? null : [['bag', 'Рюкзак', `${game.bagWeight()}/${game.s.capacity}`], ['stash', 'Схрон', Object.values(game.s.stash).reduce((a, b) => a + b, 0)]]),
    tab: () => tab,
    onTab: (t) => (tab = t),
    render: (body) => {
      const s = game.s;
      const box = tab === 'bag' ? s.bag : s.stash;
      const w = game.bagWeight();
      const cap = tab === 'bag' ? `<div class="cap-bar ${w >= s.capacity ? 'full' : ''}" style="margin:0 4px 10px"><div style="width:${Math.min(100, (w / s.capacity) * 100)}%"></div></div>` : '';
      const rows = itemRows(box, tab);
      body.innerHTML = cap + (rows || `<div class="empty">${icon(tab === 'bag' ? 'Backpack' : 'Archive', { size: 30 })}${tab === 'bag' ? 'Рюкзак пуст. Возьмите еду, воду и оружие перед вылазкой.' : 'Схрон пуст. Пора на вылазку.'}</div>`);
      body.onpointerdown = (e) => {
        const b = e.target.closest('[data-move]');
        if (!b) return;
        held = false;
        holdTimer = setTimeout(() => { held = true; game.moveItem(b.dataset.move, b.dataset.to, 999); audio.play('item'); haptic(15); }, 450);
      };
      body.onpointerup = body.onpointercancel = () => clearTimeout(holdTimer);
      body.onclick = (e) => {
        const u = e.target.closest('[data-use]');
        if (u) { game.useItem(u.dataset.use, u.dataset.from); return; }
        const m = e.target.closest('[data-move]');
        if (m && !held) { if (!game.moveItem(m.dataset.move, m.dataset.to, 1)) toast('Рюкзак переполнен', 'Backpack', 'bad'); else audio.play('tap'); }
        const d = e.target.closest('[data-drop]');
        if (d) { game.dropItem(d.dataset.drop); audio.play('tap'); }
      };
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
  $('.pop')?.remove();
  const info = STAT_INFO[stat];
  const pop = document.createElement('div');
  pop.className = 'pop';
  const render = () => {
    const ids = foodItems(stat);
    const s = game.s;
    pop.innerHTML = `<div class="pop-title" style="color:${info.color}">${icon(info.icon, { size: 16 })}${info.name}: ${Math.round(s.stats[stat])}</div>` + (ids.length ? ids.slice(0, 6).map((id) => {
      const it = ITEMS[id];
      return `<div class="row"><div class="tile" style="--c:${CAT_COLOR[it.cat]}">${icon(it.icon, { size: 18 })}<span class="qty">${game.count(id)}</span></div><div class="row-main"><div class="row-name">${it.name}</div><div class="row-fx">${useMinis(it)}</div></div><button class="btn good" data-q="${id}">Исп.</button></div>`;
    }).join('') : `<div class="empty" style="padding:14px">${icon('PackageOpen', { size: 22 })}${s.mode === 'sortie' ? 'В рюкзаке нечего использовать' : 'Нечего использовать. Нужна вылазка.'}</div>`);
  };
  render();
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect();
  const pw = pop.offsetWidth;
  pop.style.top = `${r.bottom + 8}px`;
  pop.style.left = `${Math.max(10, Math.min(window.innerWidth - pw - 10, r.left + r.width / 2 - pw / 2))}px`;
  const onUse = (e) => {
    const b = e.target.closest('[data-q]');
    if (b) { const ok = game.useItem(b.dataset.q); if (ok) render(); }
  };
  pop.addEventListener('click', onUse);
  const close = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', close, true); } };
  setTimeout(() => document.addEventListener('pointerdown', close, true), 0);
}

// ---------- Лагерь ----------
function costMinis(cost, have) {
  return Object.entries(cost).map(([id, n]) => `<span class="mini ${have[id] >= n ? 'ok' : 'no'}">${icon(ITEMS[id].icon, { size: 11 })}${ITEMS[id].name} ${Math.min(have[id], n)}/${n}</span>`).join('');
}

function openCamp() {
  let tab = 'build';
  openSheet({
    title: 'Лагерь',
    sub: () => `${CHARACTERS[game.s.character].name} · верстак ${game.s.buildings.bench || 0} ур.`,
    tabs: () => [['build', 'Постройки'], ['craft', 'Крафт'], ['people', 'Люди', game.s.companions.length || '']],
    tab: () => tab,
    onTab: (t) => (tab = t),
    render: (body) => {
      const s = game.s;
      const campOnly = s.mode !== 'camp' ? `<div class="locked-note">${icon('Lock', { size: 14 })}Доступно только в лагере.</div>` : '';
      if (tab === 'craft') {
        let html = campOnly;
        let hidden = 0;
        let lastGroup = '';
        RECIPES.forEach((r, i) => {
          const st = game.recipeState(r);
          if (st.hidden) { hidden++; return; }
          if (r.group !== lastGroup) { html += `<div class="group-title">${r.group}</div>`; lastGroup = r.group; }
          const [outId, outN] = Object.entries(r.out)[0];
          const it = ITEMS[outId];
          html += `<div class="row" style="animation-delay:${Math.min(i, 14) * 15}ms"><div class="tile" style="--c:${CAT_COLOR[it.cat]}">${icon(it.icon, { size: 20 })}${outN > 1 ? `<span class="qty">${outN}</span>` : ''}</div>
            <div class="row-main"><div class="row-name">${it.name}</div><div class="row-fx">${costMinis(r.in, st.have)}<span class="mini">${icon('Clock', { size: 11 })}${r.hours} ч</span>${!st.benchOk ? `<span class="mini no">${icon('Hammer', { size: 11 })}верстак ${r.bench}</span>` : ''}</div></div>
            <button class="btn ${st.can ? 'primary' : ''}" data-craft="${r.id}" ${st.can ? '' : 'disabled'}>${icon('Hammer', { size: 15 })}</button></div>`;
        });
        if (hidden) html += `<div class="locked-note">${icon('ScrollText', { size: 14 })}Ещё ${hidden} рецепт${hidden > 1 ? 'а' : ''} — ищите чертежи на вылазках.</div>`;
        body.innerHTML = html;
      } else if (tab === 'build') {
        body.innerHTML = campOnly + Object.entries(BUILDINGS).map(([id, b], i) => {
          const st = game.buildState(id);
          const lvl = s.buildings[id] || 0;
          const desc = st.max ? b.desc[b.desc.length - 1] : b.desc[Math.min(lvl, b.desc.length - 1)];
          return `<div class="build-card" style="animation-delay:${i * 25}ms"><div class="build-top"><div class="tile" style="--c:${lvl ? 'var(--accent)' : '#8a857d'}">${icon(b.icon, { size: 22 })}</div>
            <div class="row-main"><div class="row-name">${b.name}<span class="lvl-dots">${b.levels.map((_, k) => `<i class="${k < lvl ? 'on' : ''}"></i>`).join('')}</span></div><div class="row-desc">${desc}</div></div></div>
            ${st.max ? '' : `<div class="build-foot"><div class="costs">${costMinis(st.cost, st.have)}${!st.benchOk ? `<span class="mini no">${icon('Hammer', { size: 11 })}верстак ${b.bench}</span>` : ''}</div>
            <button class="btn ${st.can ? 'primary' : ''}" data-build="${id}" ${st.can ? '' : 'disabled'}>${lvl ? 'Улучшить' : 'Построить'} · ${st.hours} ч</button></div>`}</div>`;
        }).join('');
      } else {
        const ch = CHARACTERS[s.character];
        body.innerHTML = `<div class="group-title">Вы</div><div class="row"><div class="tile" style="--c:var(--accent)">${icon(ch.icon, { size: 20 })}</div><div class="row-main"><div class="row-name">${ch.name}</div><div class="row-desc">${ch.desc}</div></div></div>
          <div class="group-title">Спутники</div>` + (s.companions.length ? s.companions.map((id) => {
          const c = COMPANIONS[id];
          return `<div class="row"><div class="tile" style="--c:var(--people)">${icon(c.icon, { size: 20 })}</div><div class="row-main"><div class="row-name">${c.name} <span class="mini">${c.role}</span></div><div class="row-desc">${c.desc}</div></div></div>`;
        }).join('') + `<div class="locked-note">${icon('Info', { size: 14 })}Каждое утро спутники берут из схрона еду и воду.</div>` : `<div class="empty">${icon('UserRound', { size: 30 })}Вы одни. Пока что.</div>`);
      }
      body.onclick = (e) => {
        const c = e.target.closest('[data-craft]');
        if (c && game.craft(c.dataset.craft)) { audio.play('craft'); haptic(15); }
        const b = e.target.closest('[data-build]');
        if (b && game.build(b.dataset.build)) { audio.play('build'); haptic([20, 50, 20]); flash('good'); }
      };
    },
  });
}

// ---------- Карта вылазок ----------
function openMap() {
  let sel = null;
  openSheet({
    title: 'Вылазка',
    sub: () => (game.isNight ? 'Ночь: угроза выше, но и тени гуще' : 'Куда идём?'),
    render: (body) => {
      const s = game.s;
      let unknown = 0;
      body.innerHTML = Object.entries(LOCATIONS).map(([id, L], i) => {
        const st = game.locationState(id);
        if (st.hidden) { unknown++; return ''; }
        const locked = st.locked.length > 0;
        return `<div class="loc-card ${locked ? 'locked' : ''} ${sel === id ? 'sel' : ''}" data-loc="${id}" style="animation-delay:${i * 30}ms">
          <div class="tile" style="--c:${['', '#5be3a0', '#f2c14e', '#ff8a3d', '#ff6a4d', '#ff4d5e'][L.danger]}">${icon(L.icon, { size: 24 })}</div>
          <div class="row-main"><div class="row-name">${L.name}</div><div class="row-desc">${L.desc}</div>
            <div class="loc-meta"><span class="danger-pips">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= L.danger ? 'on' : ''}"></i>`).join('')}</span><span>${icon('Clock', { size: 12 })}${st.travel} ч пути</span><span>${icon('Layers', { size: 12 })}${L.length[0]}–${L.length[1]} событий</span></div>
            <div class="tags">${L.tags.map((t) => `<span class="tag">${t}</span>`).join('')}${locked ? st.locked.map((l) => `<span class="tag" style="color:#ffadb5">${icon('Lock', { size: 10 })} ${l}</span>`).join('') : ''}</div>
          </div></div>`;
      }).join('') + (unknown ? `<div class="locked-note">${icon('MapPin', { size: 14 })}Есть места, о которых вы пока не знаете.</div>` : '');
      body.onclick = (e) => {
        const c = e.target.closest('[data-loc]');
        if (!c) return;
        sel = c.dataset.loc;
        audio.play('tap');
        refreshSheet();
      };
    },
    foot: () => {
      if (!sel) return `<div class="locked-note" style="padding:4px">${icon('Info', { size: 14 })}Выберите место. Перед выходом соберите рюкзак.</div>`;
      const s = game.s;
      const st = game.locationState(sel);
      const warns = [];
      const bag = s.bag;
      const has = (cat) => Object.keys(bag).some((id) => ITEMS[id].cat === cat && bag[id] > 0);
      if (!game.bestWeapon() || !Object.keys(bag).some((id) => ITEMS[id].weapon)) warns.push(['Swords', 'Нет оружия в рюкзаке']);
      if (!has('food')) warns.push(['Soup', 'Нет еды с собой']);
      if (!has('water')) warns.push(['Droplet', 'Нет воды с собой']);
      if (!has('med')) warns.push(['Bandage', 'Нет медикаментов']);
      if (game.isNight) warns.push(['Moon', 'Ночь — угроза выше']);
      if (s.stats.health < 40) warns.push(['Heart', 'Вы ранены']);
      const w = game.bagWeight();
      const html = `<div style="width:100%"><div class="row-fx" style="margin:0 0 10px">${warns.length ? warns.map(([ic, t]) => `<span class="mini no">${icon(ic, { size: 11 })}${t}</span>`).join('') : `<span class="mini ok">${icon('Check', { size: 11 })}Готовы к выходу</span>`}</div>
        <div style="display:flex;gap:8px"><button class="btn big" data-auto style="flex:none;padding:0 14px">${icon('Sparkles', { size: 18 })}Собрать</button><button class="btn big" data-pack style="flex:none;padding:0 14px">${icon('Backpack', { size: 18 })}${w}/${s.capacity}</button>
        <button class="btn big primary" data-go ${st.ok ? '' : 'disabled'}>${icon('Footprints', { size: 18 })}Выйти</button></div></div>`;
      return html;
    },
    onFoot: (e) => {
      if (e.target.closest('[data-pack]')) { openInventory('stash'); return; }
      if (e.target.closest('[data-auto]')) { const n = game.autoPack(); audio.play(n ? 'item' : 'tap'); toast(n ? `Собрано в рюкзак: ${n}` : 'Нечего добавить', 'Backpack', n ? 'good' : ''); refreshSheet(); return; }
      if (e.target.closest('[data-go]') && sel) {
        closeSheet();
        audio.play('depart');
        game.startSortie(sel);
      }
    },
  });
}

function confirmRetreat() {
  const s = game.s;
  openSheet({
    title: 'Отступить?',
    sub: `Дорога домой: ${s.sortie.travel} ч`,
    render: (body) => {
      body.innerHTML = `<div class="warn-list">${s.sortie.threat >= 60 ? `<div class="warn-item">${icon('TriangleAlert', { size: 15 })}Угроза высока — могут догнать.</div>` : `<div class="warn-item ok">${icon('Check', { size: 15 })}Путь назад свободен.</div>`}</div>`;
    },
    foot: () => `<button class="btn big" data-no>Остаться</button><button class="btn big danger" data-yes>${icon('Undo2', { size: 18 })}Домой</button>`,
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
      const sw = (k, ic, name) => `<div class="row" data-set="${k}"><div class="tile">${icon(ic, { size: 18 })}</div><div class="row-main"><div class="row-name">${name}</div></div><div class="switch ${st[k] ? 'on' : ''}"></div></div>`;
      body.innerHTML = sw('sound', 'Volume2', 'Звук') + sw('music', 'Music', 'Музыка') + sw('haptics', 'Vibrate', 'Вибрация') +
        `<div class="group-title">Забег</div>
        <div class="row"><div class="tile">${icon('Activity', { size: 18 })}</div><div class="row-main"><div class="row-name">Событий: ${game.s.stats_.cards} · Вылазок: ${game.s.stats_.sorties}</div><div class="row-desc">Создано предметов: ${game.s.stats_.crafted}. Прогресс сохраняется автоматически.</div></div></div>`;
      body.onclick = (e) => {
        const r = e.target.closest('[data-set]');
        if (!r) return;
        const k = r.dataset.set;
        const m = getMeta();
        m.settings[k] = !m.settings[k];
        saveMeta();
        if (k === 'sound') audio.setEnabled(m.settings.sound);
        if (k === 'music') audio.setMusic(m.settings.music);
        if (k === 'haptics' && m.settings.haptics) haptic(20);
        refreshSheet();
      };
    },
    foot: () => `<button class="btn big" data-home>${icon('House', { size: 18 })}В меню</button><button class="btn big danger" data-quit>${icon('Skull', { size: 18 })}Сдаться</button>`,
    onFoot: (e) => {
      if (e.target.closest('[data-home]')) { closeSheet(true); showMenu(); }
      if (e.target.closest('[data-quit]') && confirm('Закончить забег? Очки наследия будут начислены.')) {
        game.s.over = { type: 'death', cause: 'quit', text: 'Вы сели у костра и больше не встали. Иногда сил просто не остаётся.' };
        game.save();
        closeSheet(true);
        showOver();
      }
    },
  });
}

// =================== Финал ===================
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
  app.innerHTML = `
  <div class="screen over">
    ${res.record ? `<div class="record">${icon('Trophy', { size: 14 })}Новый рекорд</div>` : ''}
    <div class="over-icon ${win ? 'win' : 'death'}">${icon(win ? E.icon : 'Skull', { size: 48, stroke: 1.4 })}</div>
    <h2 class="fade-in">${win ? E.name : 'Конец пути'}</h2>
    ${s.over.lastText && !win ? `<p class="cause fade-in d1" style="opacity:.7;font-size:13px;margin-bottom:8px">${esc(s.over.lastText)}</p>` : ''}
    <p class="cause fade-in d1">${esc(s.over.text)}</p>
    <div class="over-stats fade-in d2">
      <div class="over-stat glass"><b>${res.days}</b><span>дней</span></div>
      <div class="over-stat glass"><b>${res.score}</b><span>очков</span></div>
      <div class="over-stat glass"><b style="color:var(--accent-2)">+${res.points}</b><span>наследие</span></div>
    </div>
    <div class="over-ach fade-in d3">${res.newAch.map((a) => `<div class="row"><div class="tile" style="--c:var(--accent-2)">${icon(ACHIEVEMENTS[a].icon, { size: 18 })}</div><div class="row-main"><div class="row-name">${ACHIEVEMENTS[a].name}</div><div class="row-desc">${ACHIEVEMENTS[a].desc}</div></div><span class="mini ok">+5</span></div>`).join('')}</div>
    <div class="over-actions fade-in d4">
      <button class="btn big" data-a="menu">${icon('House', { size: 18 })}Меню</button>
      <button class="btn big primary" data-a="again">${icon('RotateCcw', { size: 18 })}Ещё раз</button>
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
