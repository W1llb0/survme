// Орда и погода.
// Орда: раз в неделю (engine HORDE_EVERY) движок сам подкладывает horde_1..3 в ночь подхода.
// Шанс «Держать оборону» растёт от defense(): укрепления, ловушки, спутники и флаги подготовки
// horde_trench / horde_spikes / horde_bonfire / horde_help (сбрасываются после орды).
// Погодные карты вылазок — cond.weather.

const hide = (chance, okText, failText, failFx) => ({
  label: 'Затаиться',
  roll: { chance, kind: 'stealth', ok: { text: okText, fx: { sanity: -8 } }, fail: { text: failText, fx: failFx } },
});
const burn = (chance, okFx, failFx) => ({
  req: { has: { molotov: 2 } }, label: 'Поджечь подступы', fx: { take: { molotov: 2 } },
  roll: {
    chance, kind: 'fight', bonus: [{ defense: true }],
    ok: { text: 'Огненная стена встала перед воротами. Орда отхлынула, оставив горелые тела.', fx: okFx },
    fail: { text: 'Огонь задержал их, но не остановил. Утром вы считаете потери.', fx: failFx },
  },
});

export default [
  // ---------- Сама орда ----------
  {
    id: 'horde_1', deck: 'story', title: 'Орда у стен', icon: 'Skull', tone: 'danger',
    text: 'Сотни шагов во тьме. Шатуны идут на запах дыма и живых. Ворота дрожат от первых ударов.',
    left: [
      burn(0.62, { sanity: 6, loot: { table: 'junk', n: 2 }, flag: ['horde_won'] }, { health: -10, raid: 2, damageBuilding: 'random' }),
      hide(0.5, 'Вы погасили огонь и не дышали до рассвета. Орда прошла мимо.', 'Они учуяли. Вы отсиделись в погребе, но лагерь перевернули вверх дном.', { sanity: -12, raid: 4, damageBuilding: 'random' }),
    ],
    right: {
      label: 'Держать оборону',
      roll: {
        chance: 0.4, kind: 'fight', bonus: [{ defense: true }],
        ok: { text: 'До рассвета вы держали ворота. Орда разбилась о стены и откатилась.', fx: { sanity: 10, loot: { table: 'junk', n: 2 }, flag: ['horde_won'] } },
        fail: { text: 'Они прорвались. Вы отбились, но дорогой ценой.', fx: { health: -22, status: ['bleeding'], damageBuilding: 'walls', raid: 2 } },
      },
    },
  },
  {
    id: 'horde_2', deck: 'story', title: 'Орда вернулась', icon: 'Skull', tone: 'danger',
    text: 'Их стало больше. В первых рядах — те, кого вы не добили в прошлый раз. Земля гудит под сотнями ног.',
    left: [
      burn(0.55, { sanity: 8, loot: { table: 'junk', n: 3 }, flag: ['horde_won'] }, { health: -14, raid: 3, damageBuilding: 'random' }),
      hide(0.42, 'Орда бродила вокруг до утра, но так и не нашла вход.', 'Они ломились во все двери. Утром половины запасов как не бывало.', { sanity: -14, raid: 5, damageBuilding: 'random' }),
    ],
    right: {
      label: 'Держать оборону',
      roll: {
        chance: 0.32, kind: 'fight', bonus: [{ defense: true }],
        ok: { text: 'Это была долгая ночь. Но к рассвету у ворот стояли только вы.', fx: { sanity: 12, loot: { table: 'junk', n: 3 }, flag: ['horde_won'] } },
        fail: { text: 'Стена не выдержала. Вы дрались в проломе, пока они не ушли сами.', fx: { health: -28, status: ['bleeding'], damageBuilding: 'walls', raid: 3 } },
      },
    },
  },
  {
    id: 'horde_3', deck: 'story', title: 'Серый прилив', icon: 'Skull', tone: 'danger',
    text: 'Орда приходит как прилив — каждую неделю, всё шире. Сегодня её не видно конца.',
    left: [
      burn(0.5, { sanity: 10, loot: { table: 'rare', n: 1 }, flag: ['horde_won'] }, { health: -16, raid: 3, damageBuilding: 'random' }),
      hide(0.38, 'Вы научились исчезать. Прилив прошёл сквозь лагерь, не найдя ни души.', 'Они нашли вас по запаху. Вы ушли через крышу, а лагерь отдали им.', { sanity: -16, raid: 6, damageBuilding: 'random' }),
    ],
    right: {
      label: 'Держать оборону',
      roll: {
        chance: 0.28, kind: 'fight', bonus: [{ defense: true }],
        ok: { text: 'Вы отстояли лагерь ещё раз. О нём уже говорят у чужих костров.', fx: { sanity: 14, loot: { table: 'rare', n: 1 }, give: { scrap: 2 }, flag: ['horde_won'] } },
        fail: { text: 'Прилив смёл баррикады. Вы живы — и это всё, что можно сказать о ночи.', fx: { health: -30, status: ['fracture'], damageBuilding: 'walls', raid: 4 } },
      },
    },
  },

  // ---------- Подготовка (за 0–2 дня до орды) ----------
  {
    id: 'camp_horde_trench', deck: 'camp', title: 'Ров у ворот', icon: 'Construction', tone: 'neutral', weight: 2.5, cooldown: 4,
    cond: { hordeIn: ['<', 3], notFlags: ['horde_trench'] },
    text: 'Земля у ворот мягкая. Если вырыть ров, орде придётся лезть через него — под ваши удары.',
    left: { label: 'Не тратить силы', fx: { sanity: -2 } },
    right: { label: 'Копать до темноты', fx: { food: -8, water: -8, health: -4, flag: ['horde_trench'] }, text: 'Ладони в мозолях, спина не гнётся. Зато ров по пояс.' },
  },
  {
    id: 'camp_horde_spikes', deck: 'camp', title: 'Колья', icon: 'Fence', tone: 'neutral', weight: 2.5, cooldown: 4,
    cond: { hordeIn: ['<', 3], notFlags: ['horde_spikes'] },
    text: 'Острые колья под углом остановят первый натиск. Нужно дерево — или время, чтобы его нарубить.',
    left: { label: 'Поберечь доски', fx: {} },
    right: [
      { req: { has: { wood: 3 } }, label: 'Вбить колья', fx: { take: { wood: 3 }, flag: ['horde_spikes'] }, text: 'Частокол щетинится остриями. Пусть попробуют.' },
      {
        label: 'Нарубить жердей',
        roll: { chance: 0.6, kind: 'survival', ok: { text: 'В лесополосе нашлись прямые сухие стволы. Колья готовы.', fx: { food: -6, flag: ['horde_spikes'] } }, fail: { text: 'Топор соскочил. Жердей мало, руки в крови.', fx: { food: -6, health: -8 } } },
      },
    ],
  },
  {
    id: 'camp_horde_bonfire', deck: 'camp', title: 'Кольцо костров', icon: 'Flame', tone: 'neutral', weight: 2, cooldown: 4,
    cond: { hordeIn: ['<', 2], notFlags: ['horde_bonfire'] },
    text: 'Костры вокруг лагеря покажут орду издалека и ослепят первых. Но огонь видно на километры.',
    left: { label: 'Не выдавать себя', fx: { sanity: 2 } },
    right: [
      { req: { has: { fuel: 1, wood: 1 } }, label: 'Облить топливом', fx: { take: { fuel: 1, wood: 1 }, flag: ['horde_bonfire'] }, text: 'Кострища готовы. Одна спичка — и ночь станет днём.' },
      { req: { has: { wood: 3 } }, label: 'Сложить из досок', fx: { take: { wood: 3 }, flag: ['horde_bonfire'] }, text: 'Кострища готовы. Хватит ли досок до утра — вопрос.' },
      { label: 'Жечь нечего', fx: { sanity: -3 } },
    ],
  },
  {
    id: 'camp_horde_refugees', deck: 'camp', title: 'Беженцы от орды', icon: 'Users', tone: 'people', weight: 2, cooldown: 6,
    cond: { hordeIn: ['<', 3], notFlags: ['horde_help'] },
    text: 'Семья с тележкой бежит от гула на севере. Просят переждать ночь за вашими стенами.',
    left: { label: 'Прогнать', fx: { sanity: -8 }, text: 'Они уходят, не оглядываясь. Ребёнок на тележке машет вам рукой.' },
    right: [
      { req: { has: { canned: 1 } }, label: 'Впустить', fx: { take: { canned: 1 }, sanity: 6, flag: ['horde_help'] }, text: 'Отец семейства всю ночь точит топор. «Мы поможем держать ворота».' },
      { label: 'Впустить без ужина', fx: { sanity: 3, food: -6, flag: ['horde_help'] }, text: 'Делите последнее. Отец семейства обещает стоять у ворот рядом с вами.' },
    ],
  },
  {
    id: 'camp_horde_rumble', deck: 'camp', title: 'Гул на севере', icon: 'Ear', tone: 'danger', weight: 1.5, cooldown: 5,
    cond: { hordeIn: ['<', 2] },
    text: 'По ночам слышно, как орда идёт. Не шаги — сплошной гул, как от далёкой реки. Сон не идёт.',
    left: { label: 'Заткнуть уши', fx: { sanity: -5, health: 2 } },
    right: { label: 'Точить оружие', fx: { sanity: 3, food: -3 }, text: 'Звук камня по лезвию заглушает гул. Почти.' },
  },
  {
    id: 'camp_after_horde', deck: 'camp', title: 'Утро после орды', icon: 'Skull', tone: 'neutral', weight: 5, cooldown: 3,
    cond: { flags: ['horde_won'] },
    text: 'У стен — горы тел. Среди них те, кто когда-то был людьми. В карманах может быть что-то полезное.',
    left: { label: 'Сжечь не глядя', fx: { sanity: 4, unflag: ['horde_won'] }, text: 'Чёрный дым весь день стоит над лагерем. Зато чисто.' },
    right: {
      label: 'Обыскать тела',
      roll: {
        chance: 0.65, kind: 'survival',
        ok: { text: 'Часы, нож, нераспечатанные таблетки. Мёртвым они уже ни к чему.', fx: { loot: { table: 'house', n: 2 }, sanity: -5, unflag: ['horde_won'] } },
        fail: { text: 'Один из «мёртвых» дёрнулся и вцепился в руку. Добили, но рана грязная.', fx: { status: ['infection'], sanity: -8, unflag: ['horde_won'] } },
      },
    },
  },

  // ---------- Погода на вылазках ----------
  {
    id: 'sortie_fog_shapes', deck: 'sortie', title: 'Фигуры в тумане', icon: 'CloudFog', tone: 'mystic', cooldown: 8,
    cond: { weather: ['fog'] },
    text: 'Молочная мгла. В десяти шагах кто-то медленно бредёт. Человек? Шатун? Не разобрать.',
    left: { label: 'Обойти стороной', fx: { threat: -6 } },
    right: {
      label: 'Подкрасться',
      roll: {
        chance: 0.55, kind: 'stealth',
        ok: { text: 'Шатун. Он даже не обернулся, когда вы срезали с него сумку.', fx: { loot: 'house' } },
        fail: { text: 'Он обернулся. И он был не один.', fx: { health: -10, threat: 15 } },
      },
    },
  },
  {
    id: 'sortie_storm_transformer', deck: 'sortie', title: 'Молния в подстанцию', icon: 'CloudLightning', tone: 'danger', cooldown: 10,
    cond: { weather: ['storm'] },
    text: 'Трансформатор взрывается снопом искр. Замок соседнего склада щёлкает — электрозамок обесточен.',
    left: { label: 'Не лезть', fx: {} },
    right: {
      label: 'Внутрь, пока открыто',
      roll: {
        chance: 0.55, kind: 'luck',
        ok: { text: 'Склад запчастей. Никто не входил сюда с самого Пепла.', fx: { loot: { table: 'industrial', n: 2 }, threat: 6 } },
        fail: { text: 'Под ногами лужа и оборванный кабель. Вас отбросило к стене.', fx: { health: -14, threat: 10 } },
      },
    },
  },
  {
    id: 'sortie_snow_tracks', deck: 'sortie', title: 'Следы на снегу', icon: 'Footprints', tone: 'nature', cooldown: 8,
    cond: { weather: ['snow'] },
    text: 'Свежая цепочка следов: заяц. Рядом — другая, крупная, босая. Обе уходят за гаражи.',
    left: {
      label: 'По заячьим',
      roll: { chance: 0.6, kind: 'survival', ok: { text: 'Петля из проволоки — и ужин обеспечен.', fx: { give: { meat_raw: 2 } } }, fail: { text: 'Заяц ушёл. Ноги промокли насквозь.', fx: { food: -5, sanity: -3 } } },
    },
    right: {
      label: 'По босым',
      roll: { chance: 0.45, kind: 'fight', ok: { text: 'Шатун замёрз у входа в погреб. А в погребе — чьи-то запасы.', fx: { loot: { table: 'food', n: 2 } } }, fail: { text: 'Он ждал за углом. Босой, но не замёрзший.', fx: { health: -15, threat: 10 } } },
    },
  },
  {
    id: 'sortie_rain_barrels', deck: 'sortie', title: 'Ливень', icon: 'CloudRain', tone: 'nature', cooldown: 8,
    cond: { weather: ['rain', 'storm'] },
    text: 'Небо прорвало. Потоки смывают следы — ваши и чужие. Под козырьком стоят полные бочки.',
    left: { label: 'Набрать воды', fx: { give: { water_dirty: 3 }, water: 8 } },
    right: { label: 'Идти под шум дождя', fx: { threat: -12 }, text: 'Дождь стучит громче шагов. Никто вас не слышит.' },
  },
  {
    id: 'sortie_ash_cloud', deck: 'sortie', title: 'Пепельная туча', icon: 'Wind', tone: 'danger', cooldown: 8,
    cond: { weather: ['ash'] },
    text: 'Ветер несёт серую стену. Дышать нечем, глаза режет, в горле скрипит пепел.',
    left: [
      { req: { has: { gasmask: 1 } }, label: 'Надеть противогаз', fx: { threat: -6 }, text: 'Сквозь стёкла маски улица пуста. Туча прячет и вас.' },
      { label: 'Переждать в подвале', fx: { water: -6, sanity: -4 } },
    ],
    right: {
      label: 'Идти сквозь',
      roll: { chance: 0.5, kind: 'survival', ok: { text: 'В пепле все прячутся. Вы прошли пустыми улицами и нашли открытый магазин.', fx: { loot: 'food' } }, fail: { text: 'Кашель рвёт грудь. Вы вернулись к тому же углу, с которого начали.', fx: { health: -10, status: ['poison'] } } },
    },
  },
  {
    id: 'sortie_night_window', deck: 'sortie', title: 'Свет в окне', icon: 'MoonStar', tone: 'people', cooldown: 10,
    cond: { time: ['night'] },
    text: 'Ночью видно то, что днём прячут: в одном окне теплится свеча. Кто-то живёт здесь.',
    left: { label: 'Пройти мимо', fx: { sanity: -2 } },
    right: {
      label: 'Постучать',
      roll: {
        chance: 0.5, kind: 'social',
        ok: { text: 'Старуха с котом. Поит чаем и суёт в карман свёрток: «Внукам не пригодилось».', fx: { sanity: 8, loot: 'medical' } },
        fail: { text: 'Из-за двери — выстрел. Мимо. Второго вы ждать не стали.', fx: { threat: 14, sanity: -4 } },
      },
    },
  },
];
