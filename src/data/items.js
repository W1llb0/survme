// Предметы. cat: food | water | med | mind | gear | res | valuable
// use: эффект при использовании (consumable). risk: шанс получить статус.
// bonus: бонусы к броскам по типу (fight, stealth, social, craft, survival).
// weapon: true — среди оружия берётся только лучший бонус. ammo: id расходника.
// armor: доля снижения урона здоровью на вылазках.
export const ITEMS = {
  // ---------- Еда ----------
  canned: { name: 'Консервы', icon: 'Soup', cat: 'food', w: 1, use: { food: 25 }, desc: 'Тушёнка без этикетки. Надеемся, что тушёнка.' },
  mre: { name: 'Сухпаёк', icon: 'Package', cat: 'food', w: 1, use: { food: 40, sanity: 3 }, desc: 'Армейский рацион. Почти как домашняя еда.' },
  veggies: { name: 'Овощи', icon: 'Carrot', cat: 'food', w: 1, use: { food: 15 }, desc: 'Своё, с грядки.' },
  berries: { name: 'Ягоды', icon: 'Cherry', cat: 'food', w: 1, use: { food: 8, water: 4 }, risk: { status: 'poison', p: 0.1 }, desc: 'Скорее всего съедобные.' },
  meat_raw: { name: 'Сырое мясо', icon: 'Ham', cat: 'food', w: 1, use: { food: 12 }, risk: { status: 'poison', p: 0.5 }, desc: 'Лучше пожарить.' },
  meat_cooked: { name: 'Жареное мясо', icon: 'Drumstick', cat: 'food', w: 1, use: { food: 30, sanity: 2 }, desc: 'Пахнет жизнью.' },
  stew: { name: 'Похлёбка', icon: 'CookingPot', cat: 'food', w: 1, use: { food: 35, water: 10, sanity: 6 }, desc: 'Горячая. Почти уют.' },
  chocolate: { name: 'Шоколад', icon: 'Candy', cat: 'food', w: 1, use: { food: 10, sanity: 12 }, desc: 'Маленькое счастье в фольге.' },

  // ---------- Вода ----------
  water: { name: 'Чистая вода', icon: 'GlassWater', cat: 'water', w: 1, use: { water: 30 }, desc: 'Самая твёрдая валюта.' },
  water_dirty: { name: 'Мутная вода', icon: 'Droplet', cat: 'water', w: 1, use: { water: 18 }, risk: { status: 'poison', p: 0.35 }, desc: 'Стоит прокипятить.' },
  soda: { name: 'Газировка', icon: 'CupSoda', cat: 'water', w: 1, use: { water: 15, sanity: 6 }, desc: 'Выдохлась, но сладкая.' },
  tea: { name: 'Травяной чай', icon: 'Coffee', cat: 'water', w: 1, use: { water: 15, sanity: 8, cure: ['poison'] }, desc: 'Успокаивает желудок и нервы.' },

  // ---------- Медицина ----------
  bandage: { name: 'Бинт', icon: 'Bandage', cat: 'med', w: 1, use: { health: 6, cure: ['bleeding'] }, desc: 'Останавливает кровотечение.' },
  medkit: { name: 'Аптечка', icon: 'BriefcaseMedical', cat: 'med', w: 1, use: { health: 35, cure: ['bleeding'] }, desc: 'Серьёзная помощь.' },
  antibiotics: { name: 'Антибиотики', icon: 'Pill', cat: 'med', w: 1, use: { health: 5, cure: ['infection'] }, desc: 'Лечат инфекцию.' },
  painkillers: { name: 'Обезболивающее', icon: 'Tablets', cat: 'med', w: 1, use: { health: 12, sanity: 4 }, desc: 'Боль уходит. Ненадолго.' },
  antirad: { name: 'Антирадин', icon: 'Syringe', cat: 'med', w: 1, use: { health: 4, cure: ['radiation'] }, desc: 'Выводит радиацию.' },
  splint: { name: 'Шина', icon: 'Bone', cat: 'med', w: 1, use: { cure: ['fracture'] }, desc: 'Фиксирует перелом.' },

  // ---------- Рассудок ----------
  cigarettes: { name: 'Сигареты', icon: 'Cigarette', cat: 'mind', w: 1, use: { sanity: 12, health: -2 }, desc: 'Вредно. Но как помогает.' },
  alcohol: { name: 'Спирт', icon: 'Wine', cat: 'mind', w: 1, use: { sanity: 16, water: -6 }, desc: 'И дезинфекция, и забвение.' },
  book: { name: 'Книга', icon: 'BookOpen', cat: 'mind', w: 1, use: { sanity: 15 }, desc: 'Другой мир на пару часов.' },

  // ---------- Снаряжение ----------
  knife: { name: 'Нож', icon: 'Slice', cat: 'gear', w: 1, weapon: true, bonus: { fight: 0.08, survival: 0.05 }, desc: 'Бой +8%, выживание +5%.' },
  spear: { name: 'Копьё', icon: 'Swords', cat: 'gear', w: 2, weapon: true, bonus: { fight: 0.12 }, desc: 'Бой +12%. Держит на расстоянии.' },
  crowbar: { name: 'Монтировка', icon: 'Wrench', cat: 'gear', w: 2, weapon: true, bonus: { fight: 0.1, craft: 0.1 }, desc: 'Бой +10%, ремесло +10%. Открывает двери.' },
  bow: { name: 'Лук', icon: 'BowArrow', cat: 'gear', w: 2, weapon: true, bonus: { fight: 0.15, survival: 0.1 }, desc: 'Бой +15%, охота +10%. Бесшумен.' },
  pistol: { name: 'Пистолет', icon: 'Crosshair', cat: 'gear', w: 1, weapon: true, ammo: 'ammo', bonus: { fight: 0.25 }, desc: 'Бой +25%. Тратит патрон в бою.' },
  shotgun: { name: 'Дробовик', icon: 'Crosshair', cat: 'gear', w: 3, weapon: true, ammo: 'ammo', bonus: { fight: 0.35 }, desc: 'Бой +35%. Тратит патрон в бою.' },
  pipegun: { name: 'Самопал', icon: 'Crosshair', cat: 'gear', w: 2, weapon: true, ammo: 'ammo', bonus: { fight: 0.22 }, desc: 'Бой +22%. Тратит патрон.' },
  molotov: { name: 'Коктейль Молотова', icon: 'Flame', cat: 'gear', w: 1, weapon: true, ammo: 'molotov', bonus: { fight: 0.3 }, desc: 'Бой +30%. Одноразовый.' },
  ammo: { name: 'Патроны', icon: 'Ellipsis', cat: 'gear', w: 0, desc: 'Для огнестрела.' },
  armor: { name: 'Бронежилет', icon: 'Shield', cat: 'gear', w: 3, armor: 0.35, desc: 'Снижает урон на вылазках на 35%.' },
  leather_armor: { name: 'Кожанка с пластинами', icon: 'ShieldHalf', cat: 'gear', w: 2, armor: 0.15, desc: 'Снижает урон на вылазках на 15%.' },
  flashlight: { name: 'Фонарик', icon: 'Flashlight', cat: 'gear', w: 1, bonus: { stealth: 0.1, survival: 0.05 }, desc: 'Скрытность +10%. Нужен для метро.' },
  gasmask: { name: 'Противогаз', icon: 'Biohazard', cat: 'gear', w: 1, desc: 'Защищает от газа и спор. Нужен на военной базе.' },
  lockpick: { name: 'Отмычки', icon: 'KeyRound', cat: 'gear', w: 0, bonus: { stealth: 0.08 }, desc: 'Скрытность +8%. Открывают замки.' },
  binoculars: { name: 'Бинокль', icon: 'Binoculars', cat: 'gear', w: 1, bonus: { stealth: 0.1 }, desc: 'Скрытность +10%. Видишь беду издалека.' },
  map: { name: 'Карта области', icon: 'Map', cat: 'gear', w: 0, bonus: { survival: 0.1 }, desc: 'Выживание +10%. Дорога короче на 1 ч.' },
  geiger: { name: 'Дозиметр', icon: 'Radiation', cat: 'gear', w: 1, desc: 'Предупреждает о радиации.' },
  warm_clothes: { name: 'Тёплая одежда', icon: 'Shirt', cat: 'gear', w: 2, desc: 'Защищает от зимнего холода (достаточно хранить).' },
  backpack_big: { name: 'Туристический рюкзак', icon: 'Backpack', cat: 'gear', w: 0, use: { capacity: 6 }, desc: 'Использовать: +6 к вместимости навсегда.' },

  // ---------- Ресурсы ----------
  scrap: { name: 'Металлолом', icon: 'Cog', cat: 'res', w: 1, desc: 'Основа любого ремесла.' },
  wood: { name: 'Доски', icon: 'TreePine', cat: 'res', w: 1, desc: 'Для построек и огня.' },
  cloth: { name: 'Ткань', icon: 'Layers', cat: 'res', w: 1, desc: 'Бинты, одежда, фильтры.' },
  rope: { name: 'Верёвка', icon: 'Cable', cat: 'res', w: 1, desc: 'Связывает всё со всем.' },
  tape: { name: 'Изолента', icon: 'Disc', cat: 'res', w: 1, desc: 'Чинит то, что нельзя починить.' },
  chem: { name: 'Химикаты', icon: 'FlaskConical', cat: 'res', w: 1, desc: 'Опасно. Полезно.' },
  electronics: { name: 'Электроника', icon: 'CircuitBoard', cat: 'res', w: 1, desc: 'Платы, провода, микросхемы.' },
  batteries: { name: 'Батарейки', icon: 'Battery', cat: 'res', w: 0, desc: 'Кое-где ещё есть заряд.' },
  fuel: { name: 'Топливо', icon: 'Fuel', cat: 'res', w: 2, desc: 'Бензин. На вес золота.' },
  gunpowder: { name: 'Порох', icon: 'Bomb', cat: 'res', w: 1, desc: 'Для патронов.' },
  leather: { name: 'Шкура', icon: 'PawPrint', cat: 'res', w: 1, desc: 'Для брони и одежды.' },
  herbs: { name: 'Травы', icon: 'Leaf', cat: 'res', w: 0, desc: 'Ромашка, зверобой, полынь.' },
  seeds: { name: 'Семена', icon: 'Sprout', cat: 'res', w: 0, desc: 'Будущее в бумажном пакете.' },

  // ---------- Ценное и сюжетное ----------
  jewelry: { name: 'Украшения', icon: 'Gem', cat: 'valuable', w: 0, desc: 'Бесполезны. Но торговцы любят.' },
  radio_parts: { name: 'Радиодетали', icon: 'Cpu', cat: 'valuable', w: 1, desc: 'Лампы, катушки, кварц. Для радиостанции.' },
  car_parts: { name: 'Автозапчасти', icon: 'Car', cat: 'valuable', w: 2, desc: 'Аккумулятор, ремни, свечи.' },
  keycard: { name: 'Ключ-карта', icon: 'KeySquare', cat: 'valuable', w: 0, desc: 'Пропуск с гербом. Военный.' },
};

export const CATEGORIES = {
  food: { name: 'Еда', icon: 'Soup' },
  water: { name: 'Вода', icon: 'Droplet' },
  med: { name: 'Медицина', icon: 'BriefcaseMedical' },
  mind: { name: 'Отдых', icon: 'Brain' },
  gear: { name: 'Снаряжение', icon: 'Swords' },
  res: { name: 'Ресурсы', icon: 'Cog' },
  valuable: { name: 'Ценное', icon: 'Gem' },
};

export const CAT_ORDER = ['food', 'water', 'med', 'mind', 'gear', 'res', 'valuable'];

// Статусы: hp/sanity/water — изменение в час. dur — часов до исчезновения (null — пока не вылечат).
export const STATUSES = {
  bleeding: { name: 'Кровотечение', icon: 'Droplets', hp: -1.4, dur: 10, cure: 'Бинт или аптечка', color: '#ff4d5e' },
  infection: { name: 'Инфекция', icon: 'Bug', hp: -0.5, sanity: -0.25, dur: null, cure: 'Антибиотики', color: '#9be15d' },
  poison: { name: 'Отравление', icon: 'Skull', hp: -0.45, water: -0.7, dur: 18, cure: 'Травяной чай', color: '#c58cff' },
  radiation: { name: 'Облучение', icon: 'Radiation', hp: -0.35, dur: null, cure: 'Антирадин', color: '#ffd23f' },
  fracture: { name: 'Перелом', icon: 'Bone', sanity: -0.2, roll: -0.15, dur: 96, cure: 'Шина', color: '#ff9f43' },
};
