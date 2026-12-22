// Локации, лут, постройки, рецепты, спутники, персонажи, концовки.

// Лут-таблицы: [itemId, weight, [min,max]]
export const LOOT = {
  house: [['canned', 6, [1, 2]], ['water', 5, [1, 2]], ['water_dirty', 4, [1, 2]], ['cloth', 6, [1, 3]], ['wood', 5, [1, 2]], ['bandage', 3, [1, 1]], ['painkillers', 2, [1, 1]], ['book', 2, [1, 1]], ['cigarettes', 2, [1, 2]], ['alcohol', 2, [1, 1]], ['tape', 3, [1, 1]], ['batteries', 3, [1, 2]], ['jewelry', 2, [1, 1]], ['seeds', 2, [1, 1]], ['rope', 2, [1, 1]], ['knife', 1, [1, 1]], ['soda', 2, [1, 1]], ['chocolate', 1, [1, 1]], ['car_parts', 1, [1, 1]], ['radio_parts', 1, [1, 1]]],
  food: [['canned', 9, [1, 3]], ['water', 7, [1, 2]], ['soda', 5, [1, 2]], ['chocolate', 4, [1, 1]], ['mre', 1, [1, 1]], ['alcohol', 3, [1, 1]], ['cigarettes', 3, [1, 2]], ['batteries', 3, [1, 2]], ['tape', 2, [1, 1]], ['seeds', 2, [1, 2]], ['cloth', 2, [1, 1]], ['water_dirty', 2, [1, 2]]],
  medical: [['bandage', 8, [1, 3]], ['painkillers', 6, [1, 2]], ['antibiotics', 4, [1, 1]], ['medkit', 2, [1, 1]], ['antirad', 2, [1, 1]], ['alcohol', 4, [1, 2]], ['chem', 4, [1, 2]], ['splint', 2, [1, 1]], ['cloth', 3, [1, 2]], ['water', 2, [1, 1]]],
  forest: [['wood', 9, [2, 3]], ['herbs', 7, [1, 3]], ['berries', 7, [1, 3]], ['meat_raw', 4, [1, 2]], ['leather', 3, [1, 1]], ['water_dirty', 6, [1, 2]], ['rope', 1, [1, 1]], ['seeds', 2, [1, 1]]],
  industrial: [['scrap', 10, [2, 4]], ['electronics', 5, [1, 2]], ['chem', 5, [1, 2]], ['tape', 5, [1, 2]], ['fuel', 3, [1, 1]], ['rope', 4, [1, 2]], ['batteries', 4, [1, 2]], ['gunpowder', 1, [1, 1]], ['car_parts', 2, [1, 1]], ['radio_parts', 3, [1, 1]], ['wood', 3, [1, 2]]],
  police: [['ammo', 7, [2, 5]], ['bandage', 4, [1, 2]], ['painkillers', 3, [1, 1]], ['gunpowder', 3, [1, 2]], ['flashlight', 2, [1, 1]], ['batteries', 4, [1, 2]], ['canned', 3, [1, 1]], ['water', 3, [1, 1]], ['cigarettes', 3, [1, 2]], ['radio_parts', 3, [1, 1]], ['lockpick', 2, [1, 1]], ['binoculars', 1, [1, 1]], ['pistol', 1, [1, 1]], ['leather_armor', 1, [1, 1]]],
  metro: [['jewelry', 5, [1, 2]], ['electronics', 5, [1, 2]], ['batteries', 5, [1, 3]], ['canned', 4, [1, 2]], ['water', 3, [1, 1]], ['cloth', 3, [1, 2]], ['scrap', 4, [1, 3]], ['cigarettes', 3, [1, 2]], ['alcohol', 3, [1, 1]], ['antibiotics', 1, [1, 1]], ['radio_parts', 3, [1, 1]], ['map', 1, [1, 1]]],
  military: [['mre', 7, [1, 3]], ['ammo', 7, [3, 6]], ['medkit', 3, [1, 1]], ['antirad', 3, [1, 1]], ['radio_parts', 4, [1, 1]], ['car_parts', 3, [1, 1]], ['fuel', 4, [1, 2]], ['gunpowder', 4, [1, 2]], ['electronics', 4, [1, 2]], ['water', 4, [1, 2]], ['armor', 1, [1, 1]], ['shotgun', 1, [1, 1]], ['gasmask', 1, [1, 1]]],
  junk: [['scrap', 6, [1, 2]], ['cloth', 5, [1, 2]], ['wood', 5, [1, 2]], ['tape', 3, [1, 1]], ['rope', 3, [1, 1]], ['batteries', 3, [1, 1]], ['water_dirty', 3, [1, 1]], ['canned', 2, [1, 1]]],
  rare: [['medkit', 3, [1, 1]], ['antibiotics', 3, [1, 1]], ['mre', 3, [1, 2]], ['radio_parts', 3, [1, 1]], ['car_parts', 2, [1, 1]], ['backpack_big', 1, [1, 1]], ['map', 2, [1, 1]], ['binoculars', 2, [1, 1]], ['pistol', 1, [1, 1]], ['ammo', 3, [2, 4]], ['chocolate', 2, [1, 2]], ['jewelry', 2, [1, 2]]],
};

// Локации вылазок. danger 1..5, travel — часов в одну сторону, length — карт за вылазку.
export const LOCATIONS = {
  suburbs: { name: 'Пригород', icon: 'House', danger: 1, travel: 2, length: [3, 4], loot: 'house', desc: 'Пустые коттеджи и гаражи. Всё понемногу.', tags: ['Еда', 'Ткань', 'Быт'], scene: 'suburbs' },
  supermarket: { name: 'Супермаркет', icon: 'Store', danger: 2, travel: 3, length: [3, 5], loot: 'food', desc: 'Разграблен, но склад мог уцелеть.', tags: ['Еда', 'Вода'], scene: 'city' },
  forest: { name: 'Лес', icon: 'Trees', danger: 2, travel: 3, length: [3, 5], loot: 'forest', desc: 'Дичь, травы, дерево. И то, что охотится на тебя.', tags: ['Дерево', 'Мясо', 'Травы'], scene: 'forest' },
  hospital: { name: 'Больница', icon: 'Hospital', danger: 3, travel: 4, length: [4, 5], loot: 'medical', desc: 'Лекарства есть. Как и те, кто не дождался врача.', tags: ['Медицина', 'Химия'], scene: 'city', minDay: 2 },
  factory: { name: 'Завод', icon: 'Factory', danger: 3, travel: 4, length: [4, 5], loot: 'industrial', desc: 'Металл, химия, детали. Цеха гудят от ветра.', tags: ['Металл', 'Детали'], scene: 'industrial', minDay: 2 },
  police: { name: 'Полицейский участок', icon: 'Siren', danger: 4, travel: 4, length: [4, 5], loot: 'police', desc: 'Оружейная. Если её ещё не вскрыли.', tags: ['Оружие', 'Патроны'], scene: 'city', minDay: 4 },
  metro: { name: 'Метро', icon: 'TrainFront', danger: 4, travel: 3, length: [4, 6], loot: 'metro', desc: 'Тьма, эхо и чужие лагеря. Нужен фонарик.', tags: ['Ценности', 'Электроника'], scene: 'metro', req: { item: 'flashlight' }, minDay: 3 },
  military: { name: 'Военная база', icon: 'ShieldAlert', danger: 5, travel: 6, length: [5, 6], loot: 'military', desc: 'Склады армии. Ловушки, газ, автоматика. Нужен противогаз.', tags: ['Пайки', 'Броня', 'Детали'], scene: 'industrial', req: { item: 'gasmask', flag: 'military_known' } },
  tower: { name: 'Телевышка', icon: 'RadioTower', danger: 3, travel: 5, length: [3, 3], loot: 'industrial', desc: 'Самая высокая точка в округе. Отсюда сигнал услышат все.', tags: ['Сюжет'], scene: 'tower', req: { flag: 'tower_known' } },
};

// Постройки. levels[i] — стоимость перехода на уровень i+1.
export const BUILDINGS = {
  bench: { name: 'Верстак', icon: 'Hammer', desc: ['Простые инструменты и оружие.', 'Сложные механизмы и патроны.', 'Мастерская: продвинутые вещи.'], levels: [{ wood: 3, scrap: 2 }, { scrap: 4, electronics: 1, tape: 2 }, { scrap: 6, electronics: 2, fuel: 1 }], hours: 3 },
  collector: { name: 'Сборщик воды', icon: 'CloudRain', desc: ['+1 чистой воды в день.', '+2 чистой воды в день.'], levels: [{ cloth: 2, scrap: 2 }, { scrap: 3, tape: 1, wood: 2 }], hours: 3 },
  garden: { name: 'Огород', icon: 'Sprout', desc: ['+1 овощ в день (кроме зимы).', '+2 овоща в день (кроме зимы).'], levels: [{ wood: 2, seeds: 1, water: 2 }, { wood: 3, seeds: 2, chem: 1 }], hours: 4 },
  traps: { name: 'Ловушки', icon: 'Fence', desc: ['Шанс добыть мясо каждый день. Немного защищают лагерь.'], levels: [{ rope: 2, wood: 2, scrap: 1 }], hours: 2 },
  walls: { name: 'Укрепления', icon: 'Castle', desc: ['Баррикады: налёты слабее.', 'Стены: налёты опасны для нападающих.', 'Крепость с сигнализацией.'], levels: [{ wood: 4, scrap: 2 }, { scrap: 6, wood: 4, rope: 2 }, { scrap: 8, tape: 3, electronics: 1 }], hours: 5 },
  bed: { name: 'Лежанка', icon: 'BedDouble', desc: ['+3 здоровья и +4 рассудка каждое утро.'], levels: [{ cloth: 3, wood: 2 }], hours: 2 },
  stove: { name: 'Печь', icon: 'Heater', desc: ['Защищает от зимнего холода. +2 рассудка утром.'], levels: [{ scrap: 5, wood: 2, tape: 1 }], hours: 4, bench: 1 },
  radio: { name: 'Радиостанция', icon: 'Radio', desc: ['Ловит эфир. Кто-то ещё жив?'], levels: [{ radio_parts: 3, electronics: 2, batteries: 2 }], hours: 6, bench: 2 },
  car: { name: 'Машина', icon: 'CarFront', desc: ['Старый внедорожник на ходу. Дорога открыта.'], levels: [{ car_parts: 3, fuel: 4, tape: 2 }], hours: 8, bench: 2 },
};

// Рецепты. bench — нужный уровень верстака. bp — флаг чертежа (без него рецепт скрыт).
export const RECIPES = [
  { id: 'r_boil', out: { water: 2 }, in: { water_dirty: 2, wood: 1 }, hours: 1, group: 'Кухня' },
  { id: 'r_cook', out: { meat_cooked: 1 }, in: { meat_raw: 1 }, hours: 1, group: 'Кухня' },
  { id: 'r_stew', out: { stew: 2 }, in: { meat_raw: 1, veggies: 1, water: 1 }, hours: 1, group: 'Кухня' },
  { id: 'r_tea', out: { tea: 1 }, in: { herbs: 1, water_dirty: 1 }, hours: 1, group: 'Кухня' },
  { id: 'r_bandage', out: { bandage: 1 }, in: { cloth: 1 }, hours: 1, group: 'Медицина' },
  { id: 'r_splint', out: { splint: 1 }, in: { wood: 1, cloth: 1 }, hours: 1, group: 'Медицина' },
  { id: 'r_medkit', out: { medkit: 1 }, in: { bandage: 2, alcohol: 1, painkillers: 1 }, hours: 1, bench: 1, group: 'Медицина' },
  { id: 'r_pills', out: { antibiotics: 1 }, in: { chem: 2, herbs: 2 }, hours: 2, bench: 2, bp: 'bp_pharma', group: 'Медицина' },
  { id: 'r_spear', out: { spear: 1 }, in: { wood: 2, scrap: 1 }, hours: 1, group: 'Оружие' },
  { id: 'r_knife', out: { knife: 1 }, in: { scrap: 2, cloth: 1 }, hours: 1, bench: 1, group: 'Оружие' },
  { id: 'r_bow', out: { bow: 1 }, in: { wood: 3, rope: 1 }, hours: 2, bench: 1, group: 'Оружие' },
  { id: 'r_molotov', out: { molotov: 1 }, in: { alcohol: 1, cloth: 1 }, hours: 1, group: 'Оружие' },
  { id: 'r_pipegun', out: { pipegun: 1 }, in: { scrap: 3, wood: 1, tape: 1 }, hours: 3, bench: 2, bp: 'bp_pipegun', group: 'Оружие' },
  { id: 'r_ammo', out: { ammo: 4 }, in: { gunpowder: 1, scrap: 1 }, hours: 1, bench: 2, group: 'Оружие' },
  { id: 'r_leather_armor', out: { leather_armor: 1 }, in: { leather: 2, scrap: 2 }, hours: 2, bench: 1, group: 'Снаряжение' },
  { id: 'r_warm', out: { warm_clothes: 1 }, in: { cloth: 3, leather: 1 }, hours: 2, group: 'Снаряжение' },
  { id: 'r_lockpick', out: { lockpick: 1 }, in: { scrap: 1, tape: 1 }, hours: 1, bench: 1, group: 'Снаряжение' },
  { id: 'r_flashlight', out: { flashlight: 1 }, in: { electronics: 1, batteries: 1, scrap: 1 }, hours: 1, bench: 1, group: 'Снаряжение' },
  { id: 'r_gasmask', out: { gasmask: 1 }, in: { cloth: 2, chem: 1, tape: 1 }, hours: 2, bench: 2, bp: 'bp_gasmask', group: 'Снаряжение' },
  { id: 'r_backpack', out: { backpack_big: 1 }, in: { cloth: 4, rope: 2, leather: 1 }, hours: 2, bench: 1, group: 'Снаряжение' },
  { id: 'r_rope', out: { rope: 1 }, in: { cloth: 2 }, hours: 1, group: 'Материалы' },
  { id: 'r_tape', out: { tape: 1 }, in: { cloth: 1, chem: 1 }, hours: 1, bench: 1, group: 'Материалы' },
];

export const BLUEPRINTS = {
  bp_pharma: 'Справочник фармацевта',
  bp_pipegun: 'Схема самопала',
  bp_gasmask: 'Инструкция по ГО',
};

// Спутники: присоединяются через события. Едят 1 еду и 1 воду из схрона каждое утро.
export const COMPANIONS = {
  dog: { name: 'Гром', role: 'Пёс', icon: 'Dog', desc: 'Выживание +10% на вылазках, +2 рассудка в день. Ест раз в два дня, воду не просит.', bonus: { survival: 0.1, stealth: 0.05 }, upkeep: 'dog' },
  doctor: { name: 'Марта', role: 'Врач', icon: 'Stethoscope', desc: 'Каждое утро +4 здоровья, может вылечить недуг.', bonus: {} },
  hunter: { name: 'Сокол', role: 'Охотник', icon: 'BowArrow', desc: 'Часто приносит мясо по утрам. Выживание +5%.', bonus: { survival: 0.05 } },
  engineer: { name: 'Ильич', role: 'Инженер', icon: 'Wrench', desc: 'Приносит металлолом, ремесло +15%.', bonus: { craft: 0.15 } },
  soldier: { name: 'Борис', role: 'Бывший военный', icon: 'Shield', desc: 'Бой +10%. Защищает лагерь при налётах.', bonus: { fight: 0.1 } },
  kid: { name: 'Лиза', role: 'Девочка', icon: 'Baby', desc: '+4 рассудка каждый день. Ради неё стоит жить.', bonus: {} },
  trader: { name: 'Сева', role: 'Барыга', icon: 'Handshake', desc: 'Переговоры +15%. Иногда выменивает что-то полезное.', bonus: { social: 0.15 } },
};

// Персонажи для старта.
export const CHARACTERS = {
  drifter: { name: 'Скиталец', icon: 'Footprints', desc: 'Выжил там, где другие нет. Везение +5% ко всем броскам, рассудок тает медленнее.', start: { canned: 3, water: 3, bandage: 1, knife: 1 }, bonus: { all: 0.05 }, sanityMul: 0.85 },
  medic: { name: 'Фельдшер', icon: 'HeartPulse', desc: 'Лекарства лечат на 50% сильнее. Начинает с аптечкой.', start: { canned: 2, water: 2, medkit: 1, bandage: 2, antibiotics: 1 }, bonus: { social: 0.05 }, medMul: 1.5 },
  soldier: { name: 'Солдат', icon: 'Crosshair', desc: 'Бой +15%. Пистолет и патроны с собой. Рассудок хрупче.', start: { canned: 2, water: 1, pistol: 1, ammo: 6, mre: 1 }, bonus: { fight: 0.15 }, sanityMul: 1.15 },
  mechanic: { name: 'Механик', icon: 'Wrench', desc: 'Ремесло +20%, постройки вдвое быстрее. Монтировка и запас материалов.', start: { canned: 2, water: 2, crowbar: 1, scrap: 3, tape: 2, wood: 2 }, bonus: { craft: 0.2 }, buildMul: 0.5 },
  hunter: { name: 'Охотница', icon: 'BowArrow', desc: 'Выживание +20%, в лесу больше добычи. С луком.', start: { water: 2, meat_cooked: 2, bow: 1, rope: 1 }, bonus: { survival: 0.2, stealth: 0.05 } },
  courier: { name: 'Курьер', icon: 'Route', desc: 'Скрытность +12 п. п. Карта сокращает дорогу на час, а отмычки помогают на вылазках.', start: { canned: 2, water: 2, map: 1, lockpick: 1, bandage: 1 }, bonus: { stealth: 0.12 } },
  negotiator: { name: 'Переговорщица', icon: 'Handshake', desc: 'Переговоры +22 п. п. Украшения и сигареты пригодятся при встречах с торговцами.', start: { canned: 2, water: 2, jewelry: 2, cigarettes: 2 }, bonus: { social: 0.22 } },
  gardener: { name: 'Садовница', icon: 'Sprout', desc: 'Начинает с грядкой в лагере и запасом семян. Выживание +8 п. п.', start: { veggies: 3, water: 2, seeds: 2, wood: 1 }, startBuildings: { garden: 1 }, bonus: { survival: 0.08 } },
  archivist: { name: 'Архивист', icon: 'BookOpen', desc: 'Рассудок от времени падает на 30% медленнее. Удача +15 п. п. Начинает с книгой и фонариком.', start: { canned: 2, water: 2, book: 1, flashlight: 1 }, bonus: { luck: 0.15 }, sanityMul: 0.7 },
};

// Навыки наследия (мета-прогрессия). cost по уровням.
export const PERKS = {
  pantry: { name: 'Запасливость', icon: 'Package', desc: (l) => `Старт: +${l} консервы и +${l} воды`, max: 3, cost: [15, 30, 50] },
  shoulders: { name: 'Крепкие плечи', icon: 'Backpack', desc: (l) => `Рюкзак +${l * 2} к вместимости`, max: 3, cost: [20, 40, 70] },
  instinct: { name: 'Чутьё', icon: 'Eye', desc: () => 'Скрытность и выживание +6%', max: 1, cost: [45] },
  luck: { name: 'Фортуна', icon: 'Dices', desc: (l) => `+${l * 3}% к шансу успеха`, max: 3, cost: [25, 50, 90] },
  medic: { name: 'Аптечка в кармане', icon: 'Bandage', desc: (l) => `Старт: +${l} бинт${l > 1 ? 'а' : ''}`, max: 2, cost: [15, 35] },
  iron: { name: 'Железное здоровье', icon: 'Heart', desc: (l) => `Максимум здоровья +${l * 10} на старте сверх нормы`, max: 2, cost: [30, 60] },
  scout: { name: 'Следопыт', icon: 'Map', desc: () => 'Начинать с картой области', max: 1, cost: [40] },
  craft: { name: 'Золотые руки', icon: 'Hammer', desc: () => 'Начинать с верстаком 1 уровня', max: 1, cost: [55] },
};

export const ENDINGS = {
  ark: { name: 'Ковчег', icon: 'Ship', text: 'Ворота Ковчега закрылись за спиной. Горячий душ, белый хлеб, люди, которые улыбаются. Вы дошли.', bonus: 60 },
  settlement: { name: 'Новый дом', icon: 'House', text: 'Над лагерем поднимается дым десятка очагов. Это уже не убежище — это поселение. И вы его основали.', bonus: 60 },
  warlord: { name: 'Король пустоши', icon: 'Crown', text: 'Округа платит дань. Вас боятся, вам подчиняются. Выжить удалось — но вы ли это ещё?', bonus: 50 },
  pilgrim: { name: 'Свет за горизонтом', icon: 'Sunrise', text: 'Вы ушли на восток, вслед за светом. Никто не знает, что вы нашли. Но в лагере говорят — вы улыбались.', bonus: 40 },
};

export const SEASONS = {
  autumn: { name: 'Осень', icon: 'Leaf' },
  winter: { name: 'Зима', icon: 'Snowflake' },
  spring: { name: 'Весна', icon: 'Sprout' },
  summer: { name: 'Лето', icon: 'Sun' },
};
export const SEASON_ORDER = ['autumn', 'winter', 'spring', 'summer'];
export const SEASON_LEN = 10;
