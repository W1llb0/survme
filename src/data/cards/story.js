// Сюжетные цепочки (deck: 'story'). Попадают в игру только через fx.next.
// Ковчег: story_ark_1..8 (вход — camp_ark_depart)
// Поселение: story_settle_1..3 (camp_council), story_settle_4..6 (camp_settle_final)
// Стая: story_pack_1..6 (camp_pack_coup)
// Свет: story_light_1..7 (camp_light_leave)

export default [
  // =====================================================================
  // КОВЧЕГ
  // =====================================================================
  {
    id: 'story_ark_1',
    deck: 'story',
    title: 'Последнее утро',
    text: 'Мотор урчит. Лагерь, который был домом, смотрит пустыми окнами. Всё не увезти.',
    icon: 'CarFront',
    tone: 'good',
    left: { label: 'Всё в багажник', fx: { hours: 2, sanity: 2, next: 'story_ark_2' }, text: 'Машина просела под грузом. Медленно, зато со своим.' },
    right: { label: 'Оставить соседям', fx: { take: { canned: 2, water: 2 }, sanity: 12, next: 'story_ark_2' }, text: 'Соседи провожают вас до поворота. Кто-то крестит машину вслед.' },
  },
  {
    id: 'story_ark_2',
    deck: 'story',
    title: 'Мёртвый город',
    text: 'Трасса упирается в город. Через центр — час пути. В объезд — полдня и лишний бензин.',
    icon: 'Building2',
    tone: 'danger',
    left: {
      label: 'Через центр',
      roll: {
        chance: 0.55, kind: 'stealth',
        ok: { text: 'Проскочили. В брошенном фургоне даже нашлись консервы.', fx: { loot: 'food', next: 'story_ark_3' } },
        fail: { text: 'Шатуны облепили машину на перекрёстке. Прорвались, но стекло в крови.', fx: { health: -15, sanity: -6, next: 'story_ark_3' } },
      },
    },
    right: { label: 'В объезд', fx: { take: { fuel: 1 }, hours: 6, food: -6, next: 'story_ark_3' } },
  },
  {
    id: 'story_ark_3',
    deck: 'story',
    title: 'Попутчица',
    text: 'На обочине женщина с мальчиком голосует рукой. Лишний вес, лишние рты. Но других машин тут не будет.',
    icon: 'PersonStanding',
    tone: 'people',
    left: { label: 'Проехать мимо', fx: { sanity: -14, next: 'story_ark_4' }, text: 'В зеркале она всё стоит с поднятой рукой. Пока не исчезает за поворотом.' },
    right: { label: 'Подобрать', fx: { food: -8, water: -6, sanity: 10, next: 'story_ark_4' }, text: 'Мальчик засыпает у вас на плече. Женщина говорит, что знает объезд моста.' },
  },
  {
    id: 'story_ark_4',
    deck: 'story',
    title: 'Блокпост на мосту',
    text: 'Бетонные блоки, пулемёт, люди в масках. «Проезд платный. Или разворачивайся».',
    icon: 'Construction',
    tone: 'danger',
    left: [
      { req: { has: { ammo: 5 } }, label: 'Заплатить патронами', fx: { take: { ammo: 5 }, next: 'story_ark_5' } },
      { req: { has: { jewelry: 2 } }, label: 'Отдать украшения', fx: { take: { jewelry: 2 }, next: 'story_ark_5' } },
      { label: 'Отдать еду', fx: { take: { canned: 3, water: 2 }, food: -5, next: 'story_ark_5' } },
    ],
    right: {
      label: 'Таранить',
      roll: {
        chance: 0.55, kind: 'luck', bonus: [{ companion: 'soldier', add: 0.15 }],
        ok: { text: 'Блок отлетел, пули прошили багажник. Прорвались!', fx: { sanity: 6, health: -8, next: 'story_ark_5' } },
        fail: { text: 'Пулемёт заговорил раньше, чем вы набрали скорость.', fx: { death: 'Расстреляны на мосту по дороге в Ковчег.' } },
      },
    },
  },
  {
    id: 'story_ark_5',
    deck: 'story',
    title: 'Хруст под днищем',
    text: 'Удар, скрежет, машина клюёт носом. Полуось. До Ковчега ещё сотня километров.',
    icon: 'Wrench',
    tone: 'neutral',
    left: [
      { req: { has: { car_parts: 1 } }, label: 'Поставить запчасть', fx: { take: { car_parts: 1 }, hours: 3, next: 'story_ark_6' } },
      {
        label: 'Чинить как есть',
        roll: {
          chance: 0.5, kind: 'craft', bonus: [{ companion: 'engineer', add: 0.25 }],
          ok: { text: 'Проволока, изолента и мат. Едет!', fx: { take: { tape: 1 }, hours: 4, next: 'story_ark_6' } },
          fail: { text: 'Машина мертва. Дальше — пешком, с тем, что унесёте.', fx: { health: -10, food: -12, water: -12, hours: 8, next: 'story_ark_6' } },
        },
      },
    ],
    right: { label: 'Повернуть домой', fx: { sanity: -18, hours: 12, food: -10 }, text: 'Вас дотащил до лагеря попутный трактор. Ковчег никуда не денется. Наверное.' },
  },
  {
    id: 'story_ark_6',
    deck: 'story',
    title: 'Ночь на трассе',
    text: 'Темнота. Вокруг шарканье сотен ног. Стадо шатунов идёт через дорогу прямо сейчас.',
    icon: 'Moon',
    tone: 'danger',
    left: {
      label: 'Сидеть тихо',
      roll: {
        chance: 0.6, kind: 'stealth',
        ok: { text: 'Кто-то провёл рукой по стеклу. Прошли. Рассвет.', fx: { sanity: -10, next: 'story_ark_7' } },
        fail: { text: 'Один учуял. Пришлось биться в темноте.', fx: { health: -20, status: ['infection'], next: 'story_ark_7' } },
      },
    },
    right: {
      label: 'Рвануть вперёд',
      roll: {
        chance: 0.5, kind: 'luck',
        ok: { text: 'Сквозь стадо, по обочине, на вой мотора. Вырвались!', fx: { sanity: 6, next: 'story_ark_7' } },
        fail: { text: 'Кювет. Удар головой. Очнулись утром, стадо ушло.', fx: { health: -15, sanity: -10, next: 'story_ark_7' } },
      },
    },
  },
  {
    id: 'story_ark_7',
    deck: 'story',
    title: 'Ворота Ковчега',
    text: 'Бетонная стена, прожекторы, флаг. Голос из динамика: «Стоять. Карантин. Анализ крови на серую лихорадку».',
    icon: 'Castle',
    tone: 'good',
    left: {
      label: 'Пробраться тайком',
      roll: {
        chance: 0.35, kind: 'stealth',
        ok: { text: 'Через дренаж, по пояс в грязи. Вы внутри. Теперь главное — не попасться.', fx: { next: 'story_ark_8' } },
        fail: { text: 'Прожектор. Окрик. Выстрел.', fx: { death: 'Застрелены часовым у стен Ковчега.' } },
      },
    },
    right: [
      {
        req: { status: ['infection'] }, label: 'Сдать анализ',
        roll: {
          chance: 0.35, kind: 'luck',
          ok: { text: 'Врач долго смотрит в пробирку. «Обычная инфекция. Проходите».', fx: { next: 'story_ark_8' } },
          fail: { text: '«Заражён. Уходите». Ворота не откроются. Долгая дорога назад.', fx: { sanity: -30, health: -10, hours: 24 } },
        },
      },
      { label: 'Сдать анализ', fx: { hours: 4, next: 'story_ark_8' }, text: 'Игла, ожидание, тишина. «Чисто». Тяжёлая створка ползёт в сторону.' },
    ],
  },
  {
    id: 'story_ark_8',
    deck: 'story',
    title: 'Последний вопрос',
    text: 'Комендант листает журнал. «Мест мало. Берём тех, кто пригодится. Остальных — накормим и отпустим».',
    icon: 'Ship',
    tone: 'good',
    left: [
      {
        req: { companions: { min: 1 } }, label: 'Только все вместе',
        roll: {
          chance: 0.6, kind: 'social', bonus: [{ companion: 'trader', add: 0.15 }, { companion: 'doctor', add: 0.1 }],
          ok: { text: 'Комендант вздыхает и ставит подпись. «Врачи и упрямцы нам нужны».', fx: { ending: 'ark' } },
          fail: { text: '«Нет». Вы разворачиваетесь со своими. Дома хотя бы свои.', fx: { sanity: -25, hours: 24 } },
        },
      },
      { label: 'Я пригожусь', fx: { ending: 'ark' } },
    ],
    right: [
      { req: { companions: { min: 1 } }, label: 'Войти одному', fx: { ending: 'ark' }, text: 'Вы не оглядываетесь. Вы обещаете себе, что вернётесь за ними. Когда-нибудь.' },
      { label: 'Войти', fx: { ending: 'ark' } },
    ],
  },

  // =====================================================================
  // ПОСЕЛЕНИЕ
  // =====================================================================
  {
    id: 'story_settle_1',
    deck: 'story',
    title: 'Кто решает?',
    text: 'Все у костра. Если это дом — нужен порядок. Один голос, который решает, или общий круг?',
    icon: 'UsersRound',
    tone: 'people',
    left: { label: 'Решаю я', fx: { flag: ['settle_iron'], sanity: -4, next: 'story_settle_2' }, text: 'Никто не спорит. В тишине слышно, как трещит огонь.' },
    right: { label: 'Решаем вместе', fx: { flag: ['settle_vote'], sanity: 6, next: 'story_settle_2' }, text: 'Спорили до полуночи. Но разошлись довольными.' },
  },
  {
    id: 'story_settle_2',
    deck: 'story',
    title: 'Первый закон',
    text: 'Нужен закон, один и для всех. Его вырежут на столбе у ворот.',
    icon: 'ScrollText',
    tone: 'people',
    left: { label: 'Работают все', fx: { give: { wood: 2, scrap: 1 }, sanity: -2, next: 'story_settle_3' }, text: '«Кто не работает — тот не ест». Старо, как мир. Работает.' },
    right: { label: 'Не бросаем своих', fx: { sanity: 8, food: -5, next: 'story_settle_3' }, text: '«Своих не бросаем». Кто-то тихо плачет от облегчения.' },
  },
  {
    id: 'story_settle_3',
    deck: 'story',
    title: 'Имя',
    text: 'Над воротами — пустая доска и банка краски. Как назовём то, что построили?',
    icon: 'Flag',
    tone: 'good',
    left: { label: '«Очаг»', fx: { flag: ['settle_founded'], sanity: 12 }, text: 'Буквы кривые, краска течёт. Но это первое новое слово за два года.' },
    right: { label: '«Рассвет»', fx: { flag: ['settle_founded'], sanity: 10, give: { seeds: 1 } }, text: 'Кто-то принёс семена — «на счастье». Посадили у ворот.' },
  },
  {
    id: 'story_settle_4',
    deck: 'story',
    title: 'Бой за стены',
    text: 'Полсотни бандитов у ворот. Ваши люди на стенах сжимают кто ружьё, кто вилы. Ждут вашего слова.',
    icon: 'Swords',
    tone: 'danger',
    left: {
      label: 'Держать стены',
      roll: {
        chance: 0.55, kind: 'fight', bonus: [{ flag: 'settle_iron', add: 0.1 }, { companion: 'soldier', add: 0.15 }],
        ok: { text: 'Три штурма. Три отбитых. К рассвету банда уходит.', fx: { health: -12, next: 'story_settle_5' } },
        fail: { text: 'Отбились, но стены пробиты и многие погибли. Поселение придётся отстраивать.', fx: { health: -20, damageBuilding: 'walls', loseCompanion: 'random', sanity: -15 } },
      },
    },
    right: {
      label: 'Переговоры',
      roll: {
        chance: 0.5, kind: 'social', bonus: [{ flag: 'settle_vote', add: 0.1 }, { companion: 'trader', add: 0.15 }],
        ok: { text: 'Главарь видит десятки людей на стенах. Берёт дань и уходит. Без крови.', fx: { take: { canned: 3 }, next: 'story_settle_5' } },
        fail: { text: 'Слабость они чуют. Взяли всё, что хотели.', fx: { raid: 6, sanity: -12 } },
      },
    },
  },
  {
    id: 'story_settle_5',
    deck: 'story',
    title: 'Кто открыл ворота',
    text: 'Ночью кто-то пытался открыть ворота бандитам. Его поймали. Это один из новеньких, молодой и испуганный.',
    icon: 'Gavel',
    tone: 'people',
    left: { label: 'Казнить', fx: { sanity: -14, next: 'story_settle_6' }, text: 'Поселение видело это. Теперь никто не откроет ворота. Никогда.' },
    right: { label: 'Выслушать', fx: { sanity: 6, next: 'story_settle_6' }, text: 'Его сестра у бандитов. Вы обещаете выкупить её. Люди видят: здесь есть милосердие.' },
  },
  {
    id: 'story_settle_6',
    deck: 'story',
    title: 'Дым очагов',
    text: 'Весной над поселением поднимается дым десятка очагов. Дети бегают у ворот. Вас зовут старостой.',
    icon: 'House',
    tone: 'good',
    left: { label: 'Передать власть', fx: { ending: 'settlement' } },
    right: { label: 'Принять', fx: { ending: 'settlement' } },
  },

  // =====================================================================
  // СТАЯ — КОРОЛЬ ПУСТОШИ
  // =====================================================================
  {
    id: 'story_pack_1',
    deck: 'story',
    title: 'Свои люди',
    text: 'Чтобы скинуть Хана, нужны те, кто не встанет на его сторону. Половина Стаи сомневается.',
    icon: 'Users',
    tone: 'danger',
    left: [
      { req: { has: { alcohol: 2 } }, label: 'Споить сомневающихся', fx: { take: { alcohol: 2 }, flag: ['pack_bribed'], next: 'story_pack_2' } },
      { req: { has: { ammo: 6 } }, label: 'Раздать патроны', fx: { take: { ammo: 6 }, flag: ['pack_bribed'], next: 'story_pack_2' } },
      {
        label: 'Убеждать',
        roll: {
          chance: 0.5, kind: 'social',
          ok: { text: 'Десяток бойцов кивают. «Мы с тобой».', fx: { flag: ['pack_bribed'], next: 'story_pack_2' } },
          fail: { text: 'Никто не обещает. Придётся действовать в одиночку.', fx: { sanity: -6, next: 'story_pack_2' } },
        },
      },
    ],
    right: { label: 'Отменить всё', fx: { sanity: -8 }, text: 'Вы распускаете заговорщиков. Слишком рано. Или слишком страшно.' },
  },
  {
    id: 'story_pack_2',
    deck: 'story',
    title: 'Пир у Хана',
    text: 'Хан пьёт из кубка, сделанного из черепа. Рядом — пустое место для вас. Удобный момент.',
    icon: 'Wine',
    tone: 'danger',
    left: [
      {
        req: { has: { chem: 1 } }, label: 'Яд в кубок',
        fx: { take: { chem: 1 } },
        roll: {
          chance: 0.6, kind: 'stealth', bonus: [{ flag: 'pack_bribed', add: 0.15 }],
          ok: { text: 'Хан закашлялся, схватился за горло. Стая молчит и смотрит на вас.', fx: { sanity: -12, next: 'story_pack_4' } },
          fail: { text: 'Хан выплёскивает кубок вам в лицо. «Нож. Здесь. Сейчас».', fx: { next: 'story_pack_3' } },
        },
      },
      { label: 'Вызвать на бой', fx: { next: 'story_pack_3' }, text: 'Вы бросаете кубок на стол. Стая расступается в круг.' },
    ],
    right: { label: 'Струсить', fx: { unflag: ['pack_member', 'pack_rank2', 'pack_rank3', 'pack_bribed'], flag: ['pack_enemy'], health: -20, sanity: -10 }, text: 'Хан всё прочёл по глазам. Вас избили и вышвырнули. Стая придёт за остальным.' },
  },
  {
    id: 'story_pack_3',
    deck: 'story',
    title: 'Поединок',
    text: 'Круг из факелов. Хан скидывает куртку — под ней старые шрамы и мышцы. Он делал это много раз.',
    icon: 'Sword',
    tone: 'danger',
    left: {
      label: 'Биться честно',
      roll: {
        chance: 0.45, kind: 'fight', bonus: [{ flag: 'pack_bribed', add: 0.1 }],
        ok: { text: 'Хан падает в пыль. Стая ревёт ваше имя.', fx: { health: -20, next: 'story_pack_4' } },
        fail: { text: 'Нож Хана быстрее.', fx: { death: 'Убиты в поединке с Ханом.' } },
      },
    },
    right: {
      label: 'Песок в глаза',
      roll: {
        chance: 0.55, kind: 'stealth', bonus: [{ flag: 'pack_bribed', add: 0.15 }],
        ok: { text: 'Подло. Быстро. Хан мёртв. Стая не любит подлость, но любит победителей.', fx: { health: -8, sanity: -15, next: 'story_pack_4' } },
        fail: { text: 'Хан ждал подлости. Вас, полуживого, выкинули за ворота.', fx: { health: -35, unflag: ['pack_member', 'pack_rank2', 'pack_rank3', 'pack_bribed'], flag: ['pack_enemy'] } },
      },
    },
  },
  {
    id: 'story_pack_4',
    deck: 'story',
    title: 'Шрам вернулся',
    text: 'Бывшая правая рука Хана — Шрам — у ворот с двадцатью бойцами. «Стая моя по праву».',
    icon: 'Skull',
    tone: 'danger',
    left: { label: 'Казнить Шрама', fx: { sanity: -12, health: -10, next: 'story_pack_5' }, text: 'Короткая, страшная схватка. Голова Шрама на воротах. Стая усвоила урок.' },
    right: {
      label: 'Взять в долю',
      roll: {
        chance: 0.6, kind: 'social',
        ok: { text: 'Шрам кивает. Двадцать стволов теперь ваши.', fx: { next: 'story_pack_5' } },
        fail: { text: 'Шрам улыбается и бьёт в спину. Его люди дрогнули, но вы ранены.', fx: { health: -20, status: ['bleeding'], next: 'story_pack_5' } },
      },
    },
  },
  {
    id: 'story_pack_5',
    deck: 'story',
    title: 'Верные Хану',
    text: 'Пятеро старых бойцов Хана не склоняют головы. Стая ждёт, что вы с ними сделаете.',
    icon: 'Gavel',
    tone: 'danger',
    left: { label: 'Изгнать', fx: { sanity: 4, next: 'story_pack_6' }, text: 'Они уходят в пустошь. Кто-то шепчет, что это слабость. Кто-то — что мудрость.' },
    right: { label: 'Наказать', fx: { sanity: -18, next: 'story_pack_6' }, text: 'Больше никто не сомневается. Даже вы.' },
  },
  {
    id: 'story_pack_6',
    deck: 'story',
    title: 'Трон из шин',
    text: 'Покрышки, сваренные в кресло, волчьи шкуры. Сотня людей ждёт первого приказа нового вожака.',
    icon: 'Crown',
    tone: 'danger',
    left: { label: 'Править законом', fx: { ending: 'warlord' } },
    right: { label: 'Править страхом', fx: { ending: 'warlord' } },
  },

  // =====================================================================
  // СВЕТ НА ВОСТОКЕ — ПАЛОМНИК
  // =====================================================================
  {
    id: 'story_light_1',
    deck: 'story',
    title: 'Сборы',
    text: 'Старик ждёт у ворот. Рюкзак лёгкий: свет не любит лишнего, говорит он.',
    icon: 'Backpack',
    tone: 'mystic',
    left: { label: 'Уйти тайком', fx: { sanity: -8, next: 'story_light_2' }, text: 'Вы уходите до рассвета, не оставив даже записки.' },
    right: [
      { req: { companions: { min: 1 } }, label: 'Попрощаться', fx: { sanity: 10, take: { canned: 2 }, next: 'story_light_2' }, text: 'Обнимаете своих. Отдаёте им последние банки. Они не понимают. Но отпускают.' },
      { label: 'Попрощаться с домом', fx: { sanity: 6, next: 'story_light_2' } },
    ],
  },
  {
    id: 'story_light_2',
    deck: 'story',
    title: 'Пепельный город',
    text: 'Путь на восток лежит через выжженный город. Или в обход — болотами.',
    icon: 'Building2',
    tone: 'danger',
    left: {
      label: 'Сквозь город',
      roll: {
        chance: 0.55, kind: 'survival',
        ok: { text: 'Старик ведёт уверенно, будто видит. Ни одного шатуна.', fx: { next: 'story_light_3' } },
        fail: { text: 'Пепел скрипит на зубах. Дозиметр бы сошёл с ума.', fx: { status: ['radiation'], health: -12, next: 'story_light_3' } },
      },
    },
    right: {
      label: 'Болотами',
      roll: {
        chance: 0.5, kind: 'survival',
        ok: { text: 'Кочка за кочкой. Мокро, но тихо.', fx: { water: 10, next: 'story_light_3' } },
        fail: { text: 'Гнилая вода и пиявки. Живот скрутило.', fx: { status: ['poison'], health: -15, next: 'story_light_3' } },
      },
    },
  },
  {
    id: 'story_light_3',
    deck: 'story',
    title: 'Деревня света',
    text: 'Белые дома, улыбчивые люди в белом. «Мы тоже шли на свет. Он здесь. Останься».',
    icon: 'Church',
    tone: 'mystic',
    left: { label: 'Остаться', fx: { sanity: -20, health: -10, unflag: ['light_guide'] }, text: 'Неделя песен и пустой похлёбки. Однажды утром вы понимаете: это не тот свет. Бежите домой.' },
    right: { label: 'Идти дальше', fx: { sanity: 6, give: { water: 1 }, next: 'story_light_4' }, text: 'Старик одобрительно стучит посохом. Вам дали воды в дорогу.' },
  },
  {
    id: 'story_light_4',
    deck: 'story',
    title: 'Река без моста',
    text: 'Широкая чёрная река. Мост рухнул давно. Старик молча ждёт вашего решения.',
    icon: 'Waves',
    tone: 'nature',
    left: [
      { req: { has: { rope: 1 } }, label: 'Переправа на верёвке', fx: { take: { rope: 1 }, health: -5, next: 'story_light_5' } },
      {
        label: 'Вплавь',
        roll: {
          chance: 0.5, kind: 'survival',
          ok: { text: 'Ледяная вода выталкивает на другой берег. Живы.', fx: { health: -10, next: 'story_light_5' } },
          fail: { text: 'Течение сильнее.', fx: { death: 'Утонули в чёрной реке на пути к свету.' } },
        },
      },
    ],
    right: {
      label: 'Искать брод',
      roll: {
        chance: 0.6, kind: 'luck',
        ok: { text: 'Через полдня — отмель. Перешли по колено.', fx: { food: -10, hours: 6, next: 'story_light_5' } },
        fail: { text: 'Три дня вдоль реки. Брод нашёлся, но силы на исходе.', fx: { food: -20, water: -15, health: -10, next: 'story_light_5' } },
      },
    },
  },
  {
    id: 'story_light_5',
    deck: 'story',
    title: 'Голоса',
    text: 'Ночью вас зовут мёртвые. Мама, друзья, все, кого вы потеряли. «Вернись. Там ничего нет».',
    icon: 'Ghost',
    tone: 'mystic',
    left: { label: 'Повернуть назад', fx: { sanity: -15, unflag: ['light_guide'], hours: 24 }, text: 'Вы бежите назад. Старик не держит. Только смотрит вслед слепыми глазами.' },
    right: {
      label: 'Идти за стариком',
      roll: {
        chance: 0.55, kind: 'luck',
        ok: { text: 'Голоса стихают с рассветом. Внутри — тишина.', fx: { sanity: 12, next: 'story_light_6' } },
        fail: { text: 'Голоса не стихают до утра. Вы идёте, но что-то в вас надломилось.', fx: { sanity: -30, next: 'story_light_6' } },
      },
    },
  },
  {
    id: 'story_light_6',
    deck: 'story',
    title: 'Проводник',
    text: 'У подножия холма старик садится на камень. «Дальше — сам. Мой путь кончился здесь». Он улыбается и не дышит.',
    icon: 'Feather',
    tone: 'mystic',
    left: { label: 'Похоронить', fx: { sanity: -4, hours: 3, next: 'story_light_7' }, text: 'Вы кладёте камни, пока руки не немеют. Посох — в изголовье.' },
    right: { label: 'Взять посох', fx: { sanity: 6, next: 'story_light_7' }, text: 'Посох тёплый. Как будто старик всё ещё держит его.' },
  },
  {
    id: 'story_light_7',
    deck: 'story',
    title: 'Край света',
    text: 'Вершина холма. Впереди — свет, ровный и золотой. Тёплый, как ладонь на щеке. Один шаг.',
    icon: 'Sunrise',
    tone: 'mystic',
    left: {
      label: 'Оглянуться',
      roll: {
        chance: 0.5, kind: 'luck',
        ok: { text: 'Позади пепел и всё, что было. Вы прощаетесь и шагаете.', fx: { ending: 'pilgrim' } },
        fail: { text: 'Вы оглянулись — и свет погас. Пустой холм. Дорога домой будет долгой.', fx: { sanity: -25, unflag: ['light_guide'], hours: 48 } },
      },
    },
    right: { label: 'Шагнуть в свет', fx: { ending: 'pilgrim' } },
  },
];
