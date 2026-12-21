// Мета-прогрессия: наследие, навыки, достижения, рекорды, настройки.
import { PERKS, CHARACTERS, ENDINGS } from '../data/world.js';

const KEY = 'survme_meta_v1';

export const ACHIEVEMENTS = {
  day7: { name: 'Первая неделя', icon: 'Calendar', desc: 'Прожить 7 дней' },
  day15: { name: 'Закалённый', icon: 'Flame', desc: 'Прожить 15 дней' },
  day30: { name: 'Месяц в пепле', icon: 'Mountain', desc: 'Прожить 30 дней' },
  day50: { name: 'Старожил', icon: 'Crown', desc: 'Прожить 50 дней' },
  winter: { name: 'Пережить зиму', icon: 'Snowflake', desc: 'Дожить до весны' },
  companions3: { name: 'Не один', icon: 'Users', desc: 'Собрать троих спутников' },
  builder: { name: 'Прораб', icon: 'Construction', desc: 'Построить 6 разных построек' },
  crafter: { name: 'Мастер', icon: 'Hammer', desc: 'Создать 15 предметов за забег' },
  stalker: { name: 'Сталкер', icon: 'Footprints', desc: 'Совершить 10 вылазок за забег' },
  horde: { name: 'Стена', icon: 'Castle', desc: 'Отбить орду' },
  horde3: { name: 'Волнолом', icon: 'Shield', desc: 'Отбить три орды за забег' },
  scout: { name: 'Разведчик', icon: 'Footprints', desc: 'Трижды отправить спутника на разведку' },
  explorer: { name: 'Картограф', icon: 'Map', desc: 'Побывать в 7 разных местах за забег' },
  military: { name: 'Запретная зона', icon: 'ShieldAlert', desc: 'Побывать на военной базе' },
  broken: { name: 'Сломленный', icon: 'Brain', desc: 'Потерять рассудок' },
  daily: { name: 'Ежедневник', icon: 'CalendarDays', desc: 'Сыграть ежедневный забег' },
  chronicler: { name: 'Летописец', icon: 'ScrollText', desc: 'Увидеть 120 разных событий' },
  ending_ark: { name: 'Ковчег', icon: 'Ship', desc: 'Добраться до Ковчега' },
  ending_settlement: { name: 'Новый дом', icon: 'House', desc: 'Основать поселение' },
  ending_warlord: { name: 'Король пустоши', icon: 'Crown', desc: 'Возглавить Стаю' },
  ending_pilgrim: { name: 'Свет за горизонтом', icon: 'Sunrise', desc: 'Уйти за светом' },
};

const defaults = () => ({
  points: 0,
  totalPoints: 0,
  perks: {},
  chars: { drifter: true },
  achievements: {},
  endings: {},
  seen: {},
  runs: 0,
  best: { days: 0, score: 0 },
  history: [],
  daily: {},
  tutorial: false,
  settings: { volMaster: 100, volMusic: 70, volAmb: 70, volSfx: 70, haptics: true, quality: 'auto' },
});

let meta = null;

export function loadMeta() {
  try {
    const raw = localStorage.getItem(KEY);
    meta = raw ? { ...defaults(), ...JSON.parse(raw) } : defaults();
    // раньше были выключатели: выключенное становится нулевой громкостью
    const { sound, music, ambience, ...st } = meta.settings;
    meta.settings = { ...defaults().settings, ...(sound === false && { volMaster: 0 }), ...(music === false && { volMusic: 0 }), ...(ambience === false && { volAmb: 0 }), ...st };
  } catch {
    meta = defaults();
  }
  return meta;
}

export const getMeta = () => meta || loadMeta();

export function saveMeta() {
  try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch { /* квота */ }
}

export const perkLevel = (id) => getMeta().perks[id] || 0;

export function buyPerk(id) {
  const m = getMeta();
  const p = PERKS[id];
  const lvl = m.perks[id] || 0;
  if (lvl >= p.max) return false;
  const cost = p.cost[lvl];
  if (m.points < cost) return false;
  m.points -= cost;
  m.perks[id] = lvl + 1;
  saveMeta();
  return true;
}

export function unlockChar(id) {
  const m = getMeta();
  const c = CHARACTERS[id];
  if (m.chars[id] || m.points < c.cost) return false;
  m.points -= c.cost;
  m.chars[id] = true;
  saveMeta();
  return true;
}

export function markSeen(cardId) {
  const m = getMeta();
  if (!m.seen[cardId]) {
    m.seen[cardId] = 1;
    return true;
  }
  return false;
}

export function unlockAchievement(id, list) {
  const m = getMeta();
  if (m.achievements[id]) return false;
  m.achievements[id] = Date.now();
  list?.push(id);
  return true;
}

export const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Подсчёт итогов забега. Возвращает объект для экрана финала.
export function finishRun(state) {
  const m = getMeta();
  const newAch = [];
  const days = state.day;
  const ending = state.over?.type === 'ending' ? state.over.ending : null;
  const buildingsBuilt = Object.values(state.buildings).filter((l) => l > 0).length;
  const score = Math.round(days * 10 + state.companions.length * 15 + Object.values(state.buildings).reduce((a, b) => a + b, 0) * 8 + state.stats_.sorties * 5 + (ending ? 300 : 0));

  if (days >= 7) unlockAchievement('day7', newAch);
  if (days >= 15) unlockAchievement('day15', newAch);
  if (days >= 30) unlockAchievement('day30', newAch);
  if (days >= 50) unlockAchievement('day50', newAch);
  if (state.flags.__survived_winter) unlockAchievement('winter', newAch);
  if (state.stats_.maxCompanions >= 3) unlockAchievement('companions3', newAch);
  if (buildingsBuilt >= 6) unlockAchievement('builder', newAch);
  if (state.stats_.crafted >= 15) unlockAchievement('crafter', newAch);
  if (state.stats_.sorties >= 10) unlockAchievement('stalker', newAch);
  if (state.flags.__visited_military) unlockAchievement('military', newAch);
  if ((state.stats_.hordesWon || 0) >= 1) unlockAchievement('horde', newAch);
  if ((state.stats_.hordesWon || 0) >= 3) unlockAchievement('horde3', newAch);
  if ((state.stats_.scouts || 0) >= 3) unlockAchievement('scout', newAch);
  if (Object.keys(state.visited || {}).length >= 7) unlockAchievement('explorer', newAch);
  if (state.over?.cause === 'sanity') unlockAchievement('broken', newAch);
  if (state.daily) unlockAchievement('daily', newAch);
  if (Object.keys(m.seen).length >= 120) unlockAchievement('chronicler', newAch);
  if (ending) {
    unlockAchievement('ending_' + ending, newAch);
    m.endings[ending] = (m.endings[ending] || 0) + 1;
  }

  const points = Math.round(days * 1.5 + (ending ? ENDINGS[ending].bonus : 0) + newAch.length * 5 + state.stats_.sorties);
  m.points += points;
  m.totalPoints += points;
  m.runs += 1;
  const record = days > m.best.days || score > m.best.score;
  m.best.days = Math.max(m.best.days, days);
  m.best.score = Math.max(m.best.score, score);
  m.history.unshift({ days, score, char: state.character, ending, cause: state.over?.text?.slice(0, 80), date: Date.now(), daily: !!state.daily });
  m.history = m.history.slice(0, 20);
  if (state.daily) {
    const k = state.dailyKey;
    m.daily[k] = Math.max(m.daily[k] || 0, days);
  }
  saveMeta();
  return { days, score, points, newAch, record, ending };
}
