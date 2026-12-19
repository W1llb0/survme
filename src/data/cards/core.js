// Служебные карты: обучение, вступления, запасные карты, засада.
const ok = (label = 'Понятно') => ({ label });

export default [
  // ---------- Обучение ----------
  {
    id: 'tut_1', deck: 'story', title: 'Пепел', icon: 'Flame', tone: 'mystic',
    text: 'Два года назад мир сгорел. Вы — один из тех, кто остался. Тяните карту влево или вправо, чтобы сделать выбор.',
    left: ok('Влево'), right: ok('Вправо'),
  },
  {
    id: 'tut_2', deck: 'story', title: 'Четыре нити', icon: 'HeartPulse', tone: 'neutral',
    text: 'Здоровье, сытость, вода и рассудок. Точки над ними при свайпе подскажут, что изменит выбор. Ноль здоровья или рассудка — конец.',
    left: ok(), right: ok(),
  },
  {
    id: 'tut_3', deck: 'story', title: 'Схрон и рюкзак', icon: 'Backpack', tone: 'neutral',
    text: 'Еда и вода тают каждый час. Нажмите на показатель, чтобы быстро поесть или попить. В схроне — запасы, на верстаке — крафт и постройки.',
    left: ok(), right: ok(),
  },
  {
    id: 'tut_4', deck: 'story', title: 'Вылазки', icon: 'Map', tone: 'good',
    text: 'Запасы сами себя не найдут. Кнопка «Вылазка» ведёт за стены. Чем дальше и опаснее место — тем лучше добыча. Удачи. Она понадобится.',
    left: ok('Начать'), right: ok('Начать'),
  },
  // ---------- Вступления ----------
  {
    id: 'intro_1', deck: 'story', title: 'Ещё один рассвет', icon: 'Sunrise', tone: 'mystic',
    text: 'Вы просыпаетесь в старом гараже на окраине. Пепел сыплется сквозь дыру в крыше. Пора обживаться.',
    left: { label: 'Осмотреться', fx: { give: { wood: 1 } } }, right: { label: 'Проверить запасы', fx: { give: { cloth: 1 } } },
  },
  {
    id: 'intro_2', deck: 'story', title: 'Новое место', icon: 'Tent', tone: 'mystic',
    text: 'Прошлый лагерь сожгли. Вы нашли пустую автомастерскую: стены целы, крыша почти. Сойдёт.',
    left: { label: 'Укрепить вход', fx: { give: { scrap: 1 } } }, right: { label: 'Развести огонь', fx: { sanity: 5 } },
  },
  {
    id: 'intro_3', deck: 'story', title: 'Тишина', icon: 'Moon', tone: 'mystic',
    text: 'Никого вокруг. Только ветер гоняет пепел по пустой улице. Тишина — лучший сосед. Пока что.',
    left: { label: 'Прислушаться', fx: { sanity: 3 } }, right: { label: 'Заняться делом', fx: { give: { wood: 1 } } },
  },
  // ---------- Запасные карты лагеря ----------
  {
    id: 'core_quiet', deck: 'camp', title: 'Тихие часы', icon: 'Hourglass', tone: 'neutral', weight: 0.4, cooldown: 2,
    text: 'Ничего не происходит. Ветер, пепел, далёкий лай. Можно отдохнуть — или поискать что-то рядом.',
    left: { label: 'Отдохнуть', fx: { sanity: 4, health: 2 } },
    right: { label: 'Пошарить рядом', roll: { chance: 0.6, kind: 'survival', ok: { text: 'В соседнем дворе нашлось кое-что полезное.', fx: { loot: 'junk' } }, fail: { text: 'Пусто. Только сбитые ноги.', fx: { food: -3 } } } },
  },
  {
    id: 'core_fire', deck: 'camp', title: 'У огня', icon: 'Flame', tone: 'good', weight: 0.4, cooldown: 3,
    text: 'Огонь потрескивает. Можно посидеть, глядя в пламя, или заняться починкой вещей.',
    left: { label: 'Смотреть в огонь', fx: { sanity: 6, water: -2 } },
    right: { label: 'Чинить', fx: { give: { scrap: 1 }, sanity: -2 } },
  },
  {
    id: 'core_watch', deck: 'camp', title: 'Дежурство', icon: 'Eye', tone: 'neutral', weight: 0.3, cooldown: 3, cond: { time: ['night'] },
    text: 'Ночь. За забором что-то шуршит. Спать или караулить?',
    left: { label: 'Спать', roll: { chance: 0.7, kind: 'luck', ok: { text: 'Вы спали без снов. Редкая роскошь.', fx: { sanity: 6, health: 3 } }, fail: { text: 'Утром не досчитались части запасов.', fx: { raid: 1 } } } },
    right: { label: 'Караулить', fx: { sanity: -4, health: -1 } },
  },
  // ---------- Запасные карты вылазок ----------
  {
    id: 'core_road', deck: 'sortie', title: 'Пустые улицы', icon: 'Route', tone: 'neutral', weight: 0.4, cooldown: 2,
    text: 'Заброшенные дома смотрят пустыми окнами. Обыскать быстро или тщательно?',
    left: { label: 'Быстро', fx: { loot: 'junk' } },
    right: { label: 'Тщательно', roll: { chance: 0.6, kind: 'stealth', ok: { text: 'Терпение окупилось.', fx: { loot: { table: 'junk', n: 2 }, threat: 5 } }, fail: { text: 'Шум привлёк внимание. Пора уходить.', fx: { threat: 20 } } } },
  },
  {
    id: 'core_ambush', deck: 'story', title: 'Окружение', icon: 'Skull', tone: 'danger',
    text: 'Вы слишком долго шумели. Тени смыкаются со всех сторон. Прорываться с боем или бросить часть добычи и бежать?',
    left: { label: 'Бросить добычу', fx: { threat: -50, endSortie: true, take: { canned: 1, water: 1, scrap: 2, cloth: 1 } }, text: 'Вы бросили рюкзак с частью добычи и ушли переулками.' },
    right: { label: 'Прорываться', roll: { chance: 0.45, kind: 'fight', ok: { text: 'Вы прорвались. Сердце колотится, но вы целы.', fx: { threat: -45, health: -6 } }, fail: { text: 'Прорвались — но дорогой ценой.', fx: { threat: -40, health: -25, status: ['bleeding'] } } } },
  },
];
