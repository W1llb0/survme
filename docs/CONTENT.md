# SURVME — формат контента (карты событий)

Игра — survival в духе Reigns: на экране одна карта, игрок свайпает влево или вправо. Пост-апокалипсис
(«Пепел»): катастрофа 2 года назад, радиация местами, заражённые («шатуны» — люди, потерявшие разум от
болезни «серая лихорадка»), мародёры, банды, дикие звери, мутировавшие псы, холод. Тон — мрачный, но
человечный, с редкой горькой иронией. Язык — русский, коротко и образно. Без мата.

Все данные — ES-модули. Карта — объект; файл экспортирует `export default [ ...cards ]`.
Проверка: `npm run validate` (ошибки обязательно исправить, предупреждения — по возможности).

## Время и темп
- Карта в лагере (`deck: 'camp'`) = 6 часов (утро → день → вечер → ночь, 4 карты в сутки).
- Карта на вылазке = 2 часа. Дорога туда и обратно считается отдельно.
- Еда падает ~22/сутки, вода ~30/сутки, рассудок ~6/сутки. Консервы = +25 еды, вода = +30.
- Здоровье 0 или рассудок 0 = смерть. Еда/вода 0 = быстрая потеря здоровья.
- Сезоны по 10 дней: осень (1–10), зима (11–20), весна, лето, затем по кругу.

## Карта
```js
{
  id: 'camp_wounded_stranger',   // уникальный, snake_case, префикс по колоде
  deck: 'camp',                  // 'camp' | 'sortie' (любая вылазка) | id локации | 'story' (только через next)
  title: 'Раненый у ворот',      // заголовок/говорящий, ≤ 24 символов
  text: 'Человек в крови стучит в ворота. Просит впустить.',  // ≤ 170 символов, 1–2 предложения
  icon: 'UserRound',             // имя иконки Lucide (PascalCase) — см. список ниже
  tone: 'people',                // neutral | danger | good | mystic | trade | people | nature (цвет карты)
  weight: 1,                     // вес случайного выбора (по умолчанию 1; сюжетные 2–4)
  once: true,                    // только один раз за забег (по умолчанию false)
  cooldown: 12,                  // карт до повторного появления (по умолчанию 10)
  cond: { ... },                 // когда карта может выпасть (см. Условия)
  left: Choice | Choice[],       // свайп влево
  right: Choice | Choice[],      // свайп вправо
}
```

### Choice (вариант выбора)
```js
{
  label: 'Впустить',             // ≤ 20 символов — видно на карте при свайпе
  req: { has: { bandage: 1 } },  // (необязательно) условие варианта
  fx: { ... },                   // эффекты сразу
  text: 'Он благодарит...',      // (необязательно) карта-итог после выбора
  roll: {                        // (необязательно) бросок шанса вместо/вместе с fx
    chance: 0.5,                 // базовый шанс успеха (0..1, не включая)
    kind: 'fight',               // fight | stealth | social | craft | survival | luck
    bonus: [{ has: 'pistol', add: 0.2 }, { companion: 'dog', add: 0.1 }, { character: 'soldier', add: 0.1 }, { flag: 'x', add: 0.1 }],
    // { defense: true } — прибавить оборону лагеря (укрепления, ловушки, спутники, подготовка к орде)
    ok:   { text: 'Успех ...', fx: { ... } },
    fail: { text: 'Провал ...', fx: { ... } },
  },
}
```
- Если side — массив, используется **первый вариант, чей `req` выполнен**. Последний вариант должен быть без `req`
  (запасной). Так предметы открывают лучшие опции: `[{ req:{has:{medkit:1}}, label:'Перевязать', ... }, { label:'Отказать', ... }]`.
- `kind` броска автоматически учитывает снаряжение: лучшее оружие (fight; огнестрел тратит патрон),
  фонарик/бинокль/отмычки (stealth), монтировку (craft), карту/нож/лук (survival), спутников и класс персонажа.
  Поэтому `bonus` нужен только для особых случаев. Шанс показывается игроку в процентах.
- `text` у выбора/исхода показывает карту-итог (свайп в любую сторону = продолжить). Используй для бросков
  всегда, для обычных выборов — когда важно рассказать последствия. Изменения статов и предметов игрок
  видит автоматически, их в тексте перечислять не нужно.

### Условия (`cond` у карты, `req` у варианта)
```js
{
  minDay: 3, maxDay: 20,
  time: ['night'],                      // morning | day | evening | night
  season: ['winter'],                   // autumn | winter | spring | summer
  flags: ['a', 'b'],                    // все выставлены
  anyFlags: ['a', 'b'],                 // хотя бы один
  notFlags: ['c'],                      // ни один не выставлен
  has: { canned: 2 },                   // в лагере — схрон+рюкзак, на вылазке — только рюкзак
  lacks: ['pistol'],                    // предмета нет
  building: { walls: 1 },               // уровень постройки ≥
  noBuilding: ['radio'],                // постройка не построена
  companions: { min: 1, max: 3 },       // число спутников
  companion: 'dog', noCompanion: 'dog', // конкретный спутник есть / нет
  stat: { sanity: ['<', 30] },          // health | food | water | sanity
  status: ['bleeding'], noStatus: ['infection'],
  character: ['medic'],                 // drifter | medic | soldier | mechanic | hunter
  threat: ['>', 50],                    // только вылазки: уровень угрозы 0..100
  weather: ['fog', 'rain'],             // clear | rain | fog | snow | storm | ash
  hordeIn: ['<', 3],                    // дней до орды (0 — орда этой ночью)
  chance: 0.3,                          // карта доступна лишь в 30% проверок (редкость)
}
```

### Эффекты (`fx`)
```js
{
  health: -10, food: 5, water: -5, sanity: 8,   // изменения (обычно ±3..15, тяжёлые ±20..35)
  give: { canned: 2 },          // в лагере → в схрон, на вылазке → в рюкзак (лишнее теряется)
  take: { canned: 1 },          // забрать (сколько есть). В лагере — сначала из схрона
  loot: 'medical',              // или { table: 'medical', n: 2 } — случайная добыча из таблицы
  flag: ['met_trader'], unflag: ['x'],
  status: ['bleeding'], cure: ['poison'],
  hours: 2,                     // доп. время
  threat: 15,                   // только вылазки: + к угрозе (шум, тревога). Можно отрицательно
  companion: 'doctor',          // спутник присоединяется (если его ещё нет)
  loseCompanion: 'random',      // или id: спутник уходит/погибает
  damageBuilding: 'random',     // или id: постройка теряет уровень
  raid: 3,                      // украсть 3 случайные единицы из схрона (стены уменьшают)
  next: 'story_ark_2',          // следующей будет эта карта (цепочки)
  endSortie: true,              // завершить вылазку (вернуться в лагерь)
  extend: 1,                    // вылазка длиннее на N карт
  ending: 'ark',                // победная концовка: ark | settlement | warlord | pilgrim
  death: 'Вас разорвала стая.', // мгновенная смерть с причиной (использовать очень редко, только при явном риске)
}
```
Урон здоровью на вылазках уменьшает броня. Рассудок восстанавливается от тепла, людей, удачи, красоты.

## Предметы (id → название)
Еда: canned Консервы, mre Сухпаёк, veggies Овощи, berries Ягоды, meat_raw Сырое мясо, meat_cooked Жареное мясо,
stew Похлёбка, chocolate Шоколад.
Вода: water Чистая вода, water_dirty Мутная вода, soda Газировка, tea Травяной чай.
Медицина: bandage Бинт, medkit Аптечка, antibiotics Антибиотики, painkillers Обезболивающее, antirad Антирадин, splint Шина.
Отдых: cigarettes Сигареты, alcohol Спирт, book Книга.
Снаряжение: knife Нож, spear Копьё, crowbar Монтировка, bow Лук, pistol Пистолет, shotgun Дробовик, pipegun Самопал,
molotov Коктейль Молотова, ammo Патроны, armor Бронежилет, leather_armor Кожанка с пластинами, flashlight Фонарик,
gasmask Противогаз, lockpick Отмычки, binoculars Бинокль, map Карта области, geiger Дозиметр, warm_clothes Тёплая одежда,
backpack_big Туристический рюкзак.
Ресурсы: scrap Металлолом, wood Доски, cloth Ткань, rope Верёвка, tape Изолента, chem Химикаты, electronics Электроника,
batteries Батарейки, fuel Топливо, gunpowder Порох, leather Шкура, herbs Травы, seeds Семена.
Ценное/сюжет: jewelry Украшения, radio_parts Радиодетали, car_parts Автозапчасти, keycard Ключ-карта.

Лут-таблицы: house, food, medical, forest, industrial, police, metro, military, junk, rare.
Статусы: bleeding Кровотечение, infection Инфекция, poison Отравление, radiation Облучение, fracture Перелом.
Постройки: bench Верстак(1-3), collector Сборщик воды(1-2), garden Огород(1-2), traps Ловушки(1), walls Укрепления(1-3),
bed Лежанка(1), stove Печь(1), radio Радиостанция(1), car Машина(1).
Спутники: dog Гром (пёс), doctor Марта (врач), hunter Сокол (охотник), engineer Ильич (инженер), soldier Борис (бывший военный),
kid Лиза (девочка), trader Сева (барыга).
Персонажи: drifter Скиталец, medic Фельдшер, soldier Солдат, mechanic Механик, hunter Охотница.
Локации (deck): suburbs Пригород, supermarket Супермаркет, forest Лес, hospital Больница, factory Завод,
police Полицейский участок, metro Метро (нужен фонарик), military Военная база (нужен противогаз + флаг military_known),
tower Телевышка (флаг tower_known).

## Системы движка
- **Орда** (`src/data/cards/horde.js`): раз в 7 дней (первая — на 7-й день) движок сам ставит `horde_1..3` вечером дня орды.
  За 2 дня в утренних сводках идут предупреждения, в HUD — значок с листом обороны. Карты подготовки с `cond.hordeIn`
  ставят флаги `horde_trench`, `horde_spikes`, `horde_bonfire`, `horde_help` — они дают оборону и сбрасываются после орды.
  Победа ставит `horde_won` (её снимает карта `camp_after_horde`). Во время карты орды вылазки закрыты.
- **Погода на вылазках** (`WEATHER_MOD` в движке): туман и дождь помогают скрытности и снижают стартовую угрозу,
  снег удлиняет дорогу, гроза и пепел бьют по выживанию, пепел усиливает жажду.
- **Истощение мест**: каждая вылазка (и разведка) снижает итоговую добычу места на 1, восстановление — 1 уровень за 3 дня.
  Первое посещение и ночная вылазка дают +1 находку.
- **Разведка**: спутника (кроме Лизы) можно отправить в место из листа «Лагерь → Люди». Пока он в пути, его нет в
  `companions`: он не ест и не помогает. Возвращается результатом-картой с добычей; риск — ранение или гибель.

## Сюжетные линии и флаги (общие для всех авторов)
- **Ковчег (ark)**: радиодетали находят на вылазках → игрок строит `radio`. Лагерные карты с `building:{radio:1}`:
  эфир, позывные, голос «Ковчега» (`ark_heard`) → нужен ретранслятор на телевышке (`tower_known`, открывает локацию tower).
  На вышке (колода `tower`) игрок чинит антенну → `ark_contact`, `endSortie`. В лагере с `ark_contact` Ковчег передаёт
  координаты; если `building:{car:1}` — карта «В путь» запускает цепочку story-карт → `ending:'ark'`. Без машины — подсказка
  (флаг `need_car`). Ковчег также может упомянуть военную базу (`military_known`).
- **Поселение (settlement)**: спутников ≥3, `walls` ≥2, день ≥18 → «Совет» → цепочка → `ending:'settlement'`.
- **Король пустоши (warlord)**: банда «Стая» (`pack_met`), вступление (`pack_member`), задания в лагере и на вылазках
  (`pack_task_done`, счётчиком служат флаги `pack_rank2`, `pack_rank3`), свержение вожака Хана → `ending:'warlord'`.
  Предательство Стаи (`pack_enemy`) — Стая мстит налётами.
- **Свет (pilgrim)**: мистика. Странное сияние на востоке (`light_seen`), сны (`light_dream`), знаки на вылазках
  (`light_sign`), старик-проводник → решение уйти → `ending:'pilgrim'`.
- **military_known** — узнать о военной базе (эфир, документы в полиции, рассказ Бориса, карта).
- Чертежи: `bp_pharma` (больница), `bp_pipegun` (полиция/завод/метро), `bp_gasmask` (завод/военная база/торговец).

## Иконки Lucide (проверенные)
Heart HeartPulse Droplet Droplets Beef Brain Backpack Hammer Map MapPin Radio RadioTower Tent Dog Cat User UserRound Users
UsersRound Baby PersonStanding Shield ShieldAlert ShieldHalf Crosshair Target Swords Sword Axe Skull Ghost Eye Ear Footprints
CloudLightning CloudRain CloudSnow CloudFog Wind Snowflake Sun Moon MoonStar Sunrise Sunset Flame Biohazard Radiation Pill
Syringe Bandage BriefcaseMedical Stethoscope Package Wrench Key KeyRound Lock LockOpen DoorOpen DoorClosed Flashlight Battery
Car CarFront Truck House Hospital Store Factory Warehouse Building2 Church Landmark School Castle Fence TreePine Trees Shrub
Leaf Sprout Mountain Waves Rat Bug Bird Fish Squirrel PawPrint Bone Handshake HeartHandshake Gift Coins Gem Crown Megaphone
Signal Antenna SatelliteDish Radar Siren TrainFront Fuel Cog CircuitBoard Cpu FlaskConical Bomb Zap Hourglass Dices Sparkles
Star Gavel Construction HardHat Glasses Flag Watch Tv Smartphone Soup Coffee Wine Cigarette BookOpen Scroll ScrollText
Feather Binoculars Compass Route Tractor Activity TriangleAlert OctagonAlert Puzzle Calendar Clock Ship Mail Music Guitar
Hand HandHeart Laugh Frown Angry Smile MessageCircle Box Archive Vault Banknote Apple Carrot Ham Drumstick Cherry Candy
