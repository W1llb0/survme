// Карты вылазок: общая колода 'sortie' + колоды локаций.
// Каждая карта = 2 часа. threat — уровень угрозы вылазки (0..100).

export default [
  // =====================================================================
  // ОБЩАЯ КОЛОДА ВЫЛАЗОК
  // =====================================================================
  {
    id: 's_sortie_crashed_car', deck: 'sortie', title: 'Разбитая легковушка', icon: 'CarFront', tone: 'neutral',
    text: 'Машина обнимает столб. За рулём то, что осталось от водителя. Багажник цел.',
    left: [
      { label: 'Вскрыть багажник', req: { has: { crowbar: 1 } }, fx: { loot: { table: 'house', n: 2 }, threat: 5 }, text: 'Замок сдаётся с хрустом. Внутри — дорожная сумка, собранная в спешке.' },
      { label: 'Обшарить салон', fx: { loot: 'junk' } },
    ],
    right: { label: 'Идти дальше', fx: {} },
  },
  {
    id: 's_sortie_body_backpack', deck: 'sortie', title: 'Тело с рюкзаком', icon: 'Backpack', tone: 'neutral',
    text: 'Под кустом лежит человек лицом вниз. Рюкзак туго набит. Мухи не летают — свежий.',
    left: {
      label: 'Снять рюкзак',
      roll: {
        chance: 0.6, kind: 'luck',
        ok: { text: 'Мертвец уже никуда не спешит. Вы забираете то, что ему не пригодится.', fx: { loot: { table: 'house', n: 2 } } },
        fail: { text: 'Труп дёргается и вцепляется в руку. Шатун. Вы вырываетесь, но зубы успели.', fx: { health: -12, status: ['infection'], threat: 10 } },
      },
    },
    right: { label: 'Не трогать', fx: { sanity: -2 }, text: 'Чужие вещи. Чужая беда. Пусть лежит.' },
  },
  {
    id: 's_sortie_scavengers', deck: 'sortie', title: 'Другие мародёры', icon: 'Users', tone: 'people',
    text: 'Трое с мешками выходят из-за угла. Замирают. Вы тоже. Никто не тянется к оружию. Пока.',
    left: [
      { label: 'Обменяться', req: { has: { canned: 1 } }, fx: { take: { canned: 1 }, give: { ammo: 2, bandage: 1 }, sanity: 4 }, text: 'Короткий торг, ни одного лишнего слова. Расходитесь живыми — уже праздник.' },
      { label: 'Кивнуть и уйти', fx: { sanity: 2 } },
    ],
    right: {
      label: 'Ограбить их',
      roll: {
        chance: 0.45, kind: 'fight',
        ok: { text: 'Они бросают мешки и бегут. Вы стоите над добычей и не чувствуете себя победителем.', fx: { loot: { table: 'house', n: 3 }, sanity: -6, threat: 10 } },
        fail: { text: 'Их трое, вы один. Нож входит в бок, прежде чем вы понимаете, что ошиблись.', fx: { health: -22, status: ['bleeding'], threat: 15 } },
      },
    },
  },
  {
    id: 's_sortie_lone_shambler', deck: 'sortie', title: 'Шатун на дороге', icon: 'Skull', tone: 'danger',
    text: 'Посреди дороги покачивается фигура в больничной рубашке. Принюхивается. Ветер пока от неё.',
    left: [
      { label: 'Стрела в затылок', req: { has: { bow: 1 } }, fx: { threat: -5 }, text: 'Тетива поёт тихо. Фигура оседает без звука.' },
      {
        label: 'Напасть',
        roll: {
          chance: 0.55, kind: 'fight',
          ok: { text: 'Короткая, грязная схватка. Он больше не встанет.', fx: { threat: 5 } },
          fail: { text: 'Он сильнее, чем кажется. Царапины по всему предплечью.', fx: { health: -12, status: ['infection'], threat: 10 } },
        },
      },
    ],
    right: {
      label: 'Обойти дворами',
      roll: {
        chance: 0.65, kind: 'stealth',
        ok: { text: 'Вы проскальзываете мимо, не дыша.', fx: { threat: -5 } },
        fail: { text: 'Под ногой звякает бутылка. Он воет — и ему отвечают.', fx: { threat: 20 } },
      },
    },
  },
  {
    id: 's_sortie_sniper', deck: 'sortie', title: 'Снайпер', icon: 'Crosshair', tone: 'danger',
    cond: { minDay: 3 },
    text: 'Пуля выбивает крошку из стены в шаге от головы. Выстрел с колокольни. Вы за мусорным баком.',
    left: {
      label: 'Бежать зигзагом',
      roll: {
        chance: 0.5, kind: 'luck',
        ok: { text: 'Второй выстрел уходит в асфальт. Вы за углом, сердце бьётся в горле.', fx: { threat: 10 } },
        fail: { text: 'Обжигает плечо. Вы падаете за угол, оставляя кровавый след.', fx: { health: -22, status: ['bleeding'], threat: 10 } },
      },
    },
    right: [
      { label: 'Найти гнездо', req: { has: { binoculars: 1 } }, fx: { hours: 1, threat: -10 }, text: 'В бинокль видно: стрелок меняет позицию. Вы уходите в мёртвую зону.' },
      { label: 'Ждать темноты', fx: { hours: 2, water: -6, sanity: -5, threat: -5 }, text: 'Два часа неподвижности. Потом ещё выстрел — по вороне. Можно идти.' },
    ],
  },
  {
    id: 's_sortie_snare', deck: 'sortie', title: 'Заяц в силке', icon: 'Squirrel', tone: 'nature',
    text: 'В чужом силке бьётся заяц. Кто-то поставил ловушку и скоро придёт проверить.',
    left: { label: 'Забрать зайца', fx: { give: { meat_raw: 2 }, threat: 8 }, text: 'Мясо есть мясо. Хозяин силка, наверное, будет не рад.' },
    right: { label: 'Отпустить', fx: { sanity: 6 }, text: 'Заяц удирает в бурьян. Иногда милосердие — единственное, что у тебя осталось.' },
  },
  {
    id: 's_sortie_dog_trap', deck: 'sortie', title: 'Пёс в капкане', icon: 'Dog', tone: 'nature', once: true,
    cond: { noCompanion: 'dog', chance: 0.4 },
    text: 'Лохматый пёс с лапой в капкане. Скалится, но хвост дрожит. Он устал бояться.',
    left: [
      { label: 'Угостить мясом', req: { has: { meat_cooked: 1 } }, fx: { take: { meat_cooked: 1 }, companion: 'dog', sanity: 8 }, text: 'Он ест прямо из рук, пока вы разжимаете капкан. Теперь вы вдвоём. Его зовут Гром.' },
      {
        label: 'Разжать капкан',
        roll: {
          chance: 0.5, kind: 'social',
          ok: { text: 'Он позволяет. Ковыляет следом и не отстаёт. Пусть будет Гром.', fx: { companion: 'dog', sanity: 8 } },
          fail: { text: 'Укус до кости. Пёс уходит в кусты, хромая и оглядываясь.', fx: { health: -10, status: ['bleeding'] } },
        },
      },
    ],
    right: { label: 'Пройти мимо', fx: { sanity: -8 }, text: 'Скулёж слышно ещё долго.' },
  },
  {
    id: 's_sortie_abandoned_camp', deck: 'sortie', title: 'Брошенная стоянка', icon: 'Tent', tone: 'neutral',
    text: 'Палатка, кострище, разбросанные вещи. Угли ещё тёплые. Ушли быстро — или их увели.',
    left: { label: 'Обыскать', fx: { loot: { table: 'junk', n: 2 }, threat: 5 } },
    right: {
      label: 'Пойти по следу',
      roll: {
        chance: 0.5, kind: 'survival', bonus: [{ companion: 'dog', add: 0.15 }],
        ok: { text: 'След приводит к брошенному мешку. Хозяева бежали налегке.', fx: { loot: { table: 'rare', n: 1 }, hours: 1 } },
        fail: { text: 'След приводит к тем, от кого они бежали. Вы уходите, пока не заметили.', fx: { threat: 15, hours: 1 } },
      },
    },
  },
  {
    id: 's_sortie_rest', deck: 'sortie', title: 'Привал', icon: 'Coffee', tone: 'good',
    text: 'Тихая котельная с крепкой дверью. Ноги гудят. Можно перевести дух.',
    left: [
      { label: 'Поесть и поспать', req: { has: { canned: 1 } }, fx: { take: { canned: 1 }, food: 25, health: 6, sanity: 8, hours: 2, threat: -10 } },
      { label: 'Вздремнуть', fx: { health: 4, sanity: 6, hours: 2, threat: -10 } },
    ],
    right: { label: 'Не расслабляться', fx: { sanity: -2 } },
  },
  {
    id: 's_sortie_storm', deck: 'sortie', title: 'Гроза', icon: 'CloudLightning', tone: 'nature',
    cond: { season: ['spring', 'summer', 'autumn'] },
    text: 'Небо чернеет за минуты. Первые капли тяжёлые и тёплые. Дождь смывает запахи — и следы.',
    left: { label: 'Укрыться', fx: { hours: 2, threat: -10 }, text: 'Вы пережидаете под мостом. Шатуны в дождь тоже прячутся.' },
    right: [
      { label: 'Натянуть ткань', req: { has: { cloth: 1 } }, fx: { give: { water: 2 }, health: -3 }, text: 'Дождевая вода стекает в бутылку. Чище, чем из любой лужи.' },
      { label: 'Идти под ливнем', fx: { health: -5, water: 8, threat: -5 } },
    ],
  },
  {
    id: 's_sortie_fog', deck: 'sortie', title: 'Туман', icon: 'CloudFog', tone: 'mystic',
    text: 'Молочная стена в двух шагах. Где-то в ней шаркают ноги. Ваши или нет — не понять.',
    left: { label: 'Ждать', fx: { hours: 2, sanity: -4 } },
    right: {
      label: 'Идти наощупь',
      roll: {
        chance: 0.55, kind: 'survival',
        ok: { text: 'Туман прячет вас лучше любой стены.', fx: { threat: -15 } },
        fail: { text: 'Вы налетаете прямо на кого-то. Оба отшатываетесь — и он кричит.', fx: { health: -8, threat: 15 } },
      },
    },
  },
  {
    id: 's_sortie_blizzard', deck: 'sortie', title: 'Метель', icon: 'CloudSnow', tone: 'danger',
    cond: { season: ['winter'] },
    text: 'Ветер швыряет снег в лицо. Пальцы не гнутся. Ориентиры исчезли.',
    left: [
      { label: 'Пробиваться', req: { has: { warm_clothes: 1 } }, fx: { health: -3, hours: 1 }, text: 'Тёплая куртка держит. Вы упрямо идёте вперёд.' },
      { label: 'Повернуть назад', fx: { health: -6, endSortie: true }, text: 'Никакая добыча не стоит отмороженных рук.' },
    ],
    right: { label: 'Переждать в руинах', fx: { health: -10, hours: 2, sanity: -5 } },
  },
  {
    id: 's_sortie_dogs', deck: 'sortie', title: 'Псы', icon: 'PawPrint', tone: 'danger',
    text: 'Стая облезлых псов выходит из подворотни. У вожака нет шерсти на морде, только язвы.',
    left: [
      { label: 'Бросить коктейль', req: { has: { molotov: 1 } }, fx: { take: { molotov: 1 }, threat: 10 }, text: 'Огонь и визг. Стая рассыпается.' },
      {
        label: 'Отбиваться',
        roll: {
          chance: 0.5, kind: 'fight',
          ok: { text: 'Вожак падает, остальные отступают. Мясо, конечно, есть никто не станет.', fx: { threat: 10 } },
          fail: { text: 'Клыки рвут икру. Вы отбиваетесь и бежите.', fx: { health: -18, status: ['bleeding'], threat: 10 } },
        },
      },
    ],
    right: {
      label: 'На крышу гаража',
      roll: {
        chance: 0.6, kind: 'survival',
        ok: { text: 'Вы взлетаете на гараж. Псы лают внизу, потом уходят.', fx: { hours: 1 } },
        fail: { text: 'Соскальзываете. Зубы смыкаются на ботинке.', fx: { health: -12 } },
      },
    },
  },
  {
    id: 's_sortie_trader', deck: 'sortie', title: 'Бродячий торговец', icon: 'Handshake', tone: 'trade',
    text: 'Старик с тележкой, обвешанной бутылками. «Меняю всё на всё. Деньги не беру — шутка».',
    left: [
      { label: 'Отдать украшения', req: { has: { jewelry: 1 } }, fx: { take: { jewelry: 1 }, give: { medkit: 1 }, sanity: 3 } },
      { label: 'Отдать сигареты', req: { has: { cigarettes: 2 } }, fx: { take: { cigarettes: 2 }, give: { ammo: 3 } } },
      { label: 'Просто поболтать', fx: { sanity: 6 }, text: 'Он рассказывает про юг, где будто бы растут апельсины. Врёт, но приятно.' },
    ],
    right: [
      { label: 'Сменять металл', req: { has: { scrap: 3 } }, fx: { take: { scrap: 3 }, give: { water: 2, batteries: 1 } } },
      { label: 'Распрощаться', fx: {} },
    ],
  },
  {
    id: 's_sortie_lure', deck: 'sortie', title: 'Плач ребёнка', icon: 'Baby', tone: 'mystic',
    text: 'Из подвала доносится детский плач. Ровный, без пауз. Слишком ровный.',
    left: {
      label: 'Спуститься',
      roll: {
        chance: 0.4, kind: 'luck',
        ok: { text: 'Магнитофон на ящике, плёнка по кругу. Хозяин приманки, видимо, мёртв. Его вещи — ваши.', fx: { loot: 'police', give: { batteries: 2 }, sanity: -4 } },
        fail: { text: 'Приманка. Удар по затылку, чужие руки в рюкзаке. Вы приходите в себя один.', fx: { health: -15, take: { canned: 2, water: 1, ammo: 3 }, sanity: -8 } },
      },
    },
    right: { label: 'Уйти', fx: { sanity: -5, threat: -5 }, text: 'Плач продолжается за спиной. Вы стараетесь не думать.' },
  },
  {
    id: 's_sortie_night_eyes', deck: 'sortie', title: 'Глаза в темноте', icon: 'Eye', tone: 'danger',
    cond: { time: ['night'] },
    text: 'Между деревьями вспыхивают точки. Две, четыре, шесть. Они не моргают.',
    left: [
      { label: 'Ослепить фонарём', req: { has: { flashlight: 1 } }, fx: { threat: 5 }, text: 'Луч бьёт по глазам. Что-то визжит и уходит в чащу.' },
      {
        label: 'Отступать',
        roll: {
          chance: 0.5, kind: 'stealth',
          ok: { text: 'Шаг назад, ещё шаг. Огоньки гаснут.', fx: { threat: -5 } },
          fail: { text: 'Они бросаются. Вы бьёте наугад в темноту.', fx: { health: -15, threat: 15 } },
        },
      },
    ],
    right: { label: 'Замереть', fx: { sanity: -10, hours: 1 }, text: 'Час неподвижности. Потом точки исчезают. Вы так и не узнали, что это было.' },
  },
  {
    id: 's_sortie_tail', deck: 'sortie', title: 'Хвост', icon: 'Footprints', tone: 'danger',
    cond: { threat: ['>', 40] },
    text: 'Вы шумели. Теперь за вами идут — двое, держат дистанцию. Ждут, когда устанете.',
    left: {
      label: 'Устроить засаду',
      roll: {
        chance: 0.5, kind: 'fight',
        ok: { text: 'Вы бьёте первым из-за угла. Теперь их вещи ваши.', fx: { loot: 'police', threat: -10, sanity: -4 } },
        fail: { text: 'Они ждали этого. Вы отходите, зажимая рану.', fx: { health: -20, status: ['bleeding'] } },
      },
    },
    right: {
      label: 'Сбросить хвост',
      roll: {
        chance: 0.55, kind: 'stealth',
        ok: { text: 'Через подъезд, через крышу, вниз по пожарной лестнице. Потеряли.', fx: { threat: -20, hours: 1 } },
        fail: { text: 'Не отстают. Похоже, придётся уходить совсем.', fx: { threat: 10 } },
      },
    },
  },
  {
    id: 's_sortie_ambush', deck: 'sortie', title: 'Засада', icon: 'Swords', tone: 'danger', weight: 2,
    cond: { threat: ['>', 55] },
    text: 'Растяжка звякает банками. Из-за машин встают люди с обрезками труб. «Рюкзак на землю».',
    left: {
      label: 'Прорываться',
      roll: {
        chance: 0.45, kind: 'fight',
        ok: { text: 'Вы сбиваете одного и бежите сквозь строй. Вслед летят камни.', fx: { health: -8, threat: 10 } },
        fail: { text: 'Труба бьёт по рёбрам. Вас бьют долго и со знанием дела. Забирают половину вещей.', fx: { health: -28, status: ['bleeding'], take: { canned: 1, water: 1, ammo: 4 }, endSortie: true } },
      },
    },
    right: { label: 'Отдать рюкзак', fx: { take: { canned: 2, water: 2, ammo: 6, medkit: 1, jewelry: 2 }, sanity: -10, endSortie: true }, text: 'Они роются в рюкзаке и швыряют его обратно. Наполовину пустой. Идите домой.' },
  },
  {
    id: 's_sortie_horde', deck: 'sortie', title: 'Орда', icon: 'Skull', tone: 'danger', weight: 3,
    cond: { threat: ['>', 75] },
    text: 'Шум привлёк их отовсюду. Улица шевелится — десятки шатунов идут на вас сплошной стеной.',
    left: [
      { label: 'Огонь и бежать', req: { has: { molotov: 1 } }, fx: { take: { molotov: 1 }, threat: -30, endSortie: true }, text: 'Стена огня отрезает улицу. Вы бежите, не оглядываясь, до самого лагеря.' },
      {
        label: 'Бежать',
        roll: {
          chance: 0.55, kind: 'survival',
          ok: { text: 'Вы бежите, пока лёгкие не горят. Оторвались. Вылазка окончена.', fx: { water: -10, endSortie: true } },
          fail: { text: 'Руки хватают за куртку. Вырвались, но дорого.', fx: { health: -30, status: ['infection'], endSortie: true } },
        },
      },
    ],
    right: {
      label: 'Спрятаться',
      roll: {
        chance: 0.4, kind: 'stealth',
        ok: { text: 'Мусорный контейнер, крышка, темнота. Они проходят мимо час. Затем тишина.', fx: { threat: -40, sanity: -12, hours: 2 } },
        fail: { text: 'Крышку срывают. Вы бьёте, кусаете, вырываетесь и бежите.', fx: { health: -32, status: ['bleeding'], endSortie: true } },
      },
    },
  },
  {
    id: 's_sortie_warning_sign', deck: 'sortie', title: 'Надпись на стене', icon: 'TriangleAlert', tone: 'neutral',
    text: '«ДАЛЬШЕ НЕ ХОДИ. ОНИ В ПОДВАЛАХ». Краска свежая. Ниже кто-то дописал: «врёт».',
    left: { label: 'Свернуть', fx: { hours: 1, threat: -5 } },
    right: {
      label: 'Проверить подвалы',
      roll: {
        chance: 0.5, kind: 'luck',
        ok: { text: 'Врал. В подвале — нетронутые полки с соленьями.', fx: { loot: { table: 'food', n: 2 } } },
        fail: { text: 'Не врал.', fx: { health: -15, threat: 15 } },
      },
    },
  },

  // ---------- Стая: задания на вылазках ----------
  {
    id: 's_sortie_pack_rob', deck: 'sortie', title: 'Задание Стаи', icon: 'Swords', tone: 'danger', weight: 2, cooldown: 14,
    cond: { flags: ['pack_member'] },
    text: 'Хан велел «пощипать» путников на старом мосту. Вот они: мужчина, женщина, тачка с вещами.',
    left: [
      { label: 'Наставить ствол', req: { has: { pistol: 1 } }, fx: { loot: { table: 'house', n: 2 }, flag: ['pack_task_done'], sanity: -10 }, text: 'Они отдают всё молча. Женщина смотрит так, что это хуже пули.' },
      {
        label: 'Ограбить',
        roll: {
          chance: 0.55, kind: 'fight',
          ok: { text: 'Короткая драка, и тачка ваша. Стая будет довольна. Вы — не очень.', fx: { loot: { table: 'house', n: 2 }, flag: ['pack_task_done'], sanity: -12 } },
          fail: { text: 'Мужчина дерётся, как за жизнь. Потому что так и есть. Вы уходите ни с чем.', fx: { health: -18, sanity: -5 } },
        },
      },
    ],
    right: { label: 'Пропустить их', fx: { sanity: 6 }, text: 'Вы машете им: идите. Хан не узнает. Наверное.' },
  },
  {
    id: 's_sortie_pack_cargo', deck: 'sortie', title: 'Посылка Стаи', icon: 'Package', tone: 'danger', weight: 2, cooldown: 14,
    cond: { flags: ['pack_member'] },
    text: 'Свёрток надо отнести «нужным людям» в гаражи. Внутри что-то звякает. Ампулы?',
    left: {
      label: 'Доставить',
      roll: {
        chance: 0.6, kind: 'stealth',
        ok: { text: 'Обмен прошёл молча. Вам суют пачку сигарет за труды. Задание выполнено.', fx: { flag: ['pack_task_done'], give: { cigarettes: 2 }, hours: 1 } },
        fail: { text: 'По дороге на вас выходит патруль соседей. Свёрток спасли, но бок рассечён.', fx: { flag: ['pack_task_done'], health: -15, threat: 15 } },
      },
    },
    right: { label: 'Вскрыть свёрток', fx: { give: { antibiotics: 2 }, flag: ['pack_enemy'], unflag: ['pack_member', 'pack_rank2'], sanity: 4 }, text: 'Антибиотики. Стая продаёт жизнь по сходной цене. Вы оставляете их себе — и врага за спиной.' },
  },
  {
    id: 's_sortie_pack_tribute', deck: 'sortie', title: 'Дань с хутора', icon: 'Crown', tone: 'danger', cooldown: 16,
    cond: { flags: ['pack_rank2'] },
    text: 'Хутор старовера платит Стае дань. В этот раз нечем. Старик стоит у погреба с вилами.',
    left: { label: 'Выгрести погреб', fx: { give: { veggies: 3, canned: 1 }, flag: ['pack_task_done'], sanity: -14 }, text: 'Вы оставляете им полмешка картошки. Старик молчит. Внуки плачут.' },
    right: {
      label: 'Договориться',
      roll: {
        chance: 0.5, kind: 'social',
        ok: { text: 'Половина сейчас, половина весной. Старик кивает. Стая примет — вы умеете объяснять.', fx: { give: { veggies: 1 }, flag: ['pack_task_done'], sanity: 3 } },
        fail: { text: 'Не договорились. Вы уходите с пустыми руками. Хан спросит.', fx: { sanity: -4 } },
      },
    },
  },

  // ---------- Свет: знаки на вылазках ----------
  {
    id: 's_sortie_light_symbol', deck: 'sortie', title: 'Знак на стене', icon: 'Sparkles', tone: 'mystic', weight: 2,
    cond: { flags: ['light_seen'], notFlags: ['light_sign'] },
    text: 'На стене — круг с лучами, все указывают на восток. Краска светится в тени. Как то сияние.',
    left: { label: 'Срисовать знак', fx: { flag: ['light_sign'], sanity: 4 }, text: 'Рука сама выводит линии. Кажется, вы видели это во сне.' },
    right: { label: 'Отвернуться', fx: { sanity: -3 } },
  },
  {
    id: 's_sortie_light_stones', deck: 'sortie', title: 'Камни на дороге', icon: 'Compass', tone: 'mystic',
    cond: { anyFlags: ['light_seen', 'light_dream'] },
    text: 'Белые камни выложены стрелой поперёк шоссе. Указывают на восток. Рядом ни следа.',
    left: { label: 'Положить свой', fx: { flag: ['light_sign'], sanity: 8 }, text: 'Вы добавляете камень к стреле. Странное спокойствие, будто кто-то кивнул.' },
    right: { label: 'Разбросать', fx: { sanity: -6, threat: 5 }, text: 'Камни летят в кювет. Ночью вам снится, что кто-то собирает их обратно.' },
  },
  {
    id: 's_sortie_light_pilgrims', deck: 'sortie', title: 'Люди в белом', icon: 'PersonStanding', tone: 'mystic', once: true,
    cond: { flags: ['light_dream'] },
    text: 'Пятеро в простынях идут по обочине на восток. Босые. Улыбаются. Шатуны их не трогают.',
    left: { label: 'Заговорить', fx: { flag: ['light_sign'], sanity: 10, give: { herbs: 2 } }, text: '«Свет зовёт тех, кто устал», — говорит женщина и дарит пучок полыни. Они уходят, не оглядываясь.' },
    right: { label: 'Спрятаться', fx: { sanity: -4 } },
  },

  // =====================================================================
  // ПРИГОРОД
  // =====================================================================
  {
    id: 's_suburbs_garage', deck: 'suburbs', title: 'Гараж', icon: 'Warehouse', tone: 'neutral',
    text: 'Ряд гаражей, один заперт на висячий замок. Сквозь щель виден капот старой «Нивы».',
    left: [
      { label: 'Вскрыть замок', req: { has: { lockpick: 1 } }, fx: { give: { car_parts: 1, fuel: 1 } }, text: 'Тихий щелчок. Аккумулятор, ремни, канистра на дне.' },
      { label: 'Сорвать монтировкой', req: { has: { crowbar: 1 } }, fx: { give: { car_parts: 1, fuel: 1 }, threat: 12 }, text: 'Скрежет на всю улицу. Зато детали ваши.' },
      {
        label: 'Пролезть в щель',
        roll: {
          chance: 0.5, kind: 'craft',
          ok: { text: 'Обдираетесь, но пролезаете. Под капотом есть чем поживиться.', fx: { give: { car_parts: 1 } } },
          fail: { text: 'Ржавый край вспарывает руку.', fx: { health: -10, status: ['bleeding'] } },
        },
      },
    ],
    right: { label: 'Соседний гараж', fx: { loot: 'junk' } },
  },
  {
    id: 's_suburbs_family', deck: 'suburbs', title: 'Жилой дом', icon: 'House', tone: 'people',
    text: 'В окне коттеджа — занавеска и детское лицо. Здесь живут. Мать выходит на крыльцо с топором.',
    left: [
      { label: 'Поделиться едой', req: { has: { canned: 2 } }, fx: { take: { canned: 2 }, give: { seeds: 2, herbs: 1 }, sanity: 14 }, text: 'Она плачет, принимая банки. Отдаёт семена — «весной посадите».' },
      { label: 'Мирно уйти', fx: { sanity: 3 } },
    ],
    right: {
      label: 'Забрать их запасы',
      roll: {
        chance: 0.6, kind: 'fight',
        ok: { text: 'Топор падает в траву. Вы выносите кладовку, не глядя на детей.', fx: { loot: { table: 'food', n: 3 }, sanity: -20 } },
        fail: { text: 'Мать дерётся, как волчица. Вы уходите с разбитой головой.', fx: { health: -18, sanity: -10 } },
      },
    },
  },
  {
    id: 's_suburbs_dog', deck: 'suburbs', title: 'Пёс у будки', icon: 'Dog', tone: 'nature', once: true,
    cond: { noCompanion: 'dog' },
    text: 'Овчарка охраняет пустой двор. Хозяев нет давно, а цепь она перегрызла сама. Но не уходит.',
    left: [
      { label: 'Дать мяса', req: { has: { meat_cooked: 1 } }, fx: { take: { meat_cooked: 1 }, companion: 'dog', sanity: 10 }, text: 'Она обнюхивает руку и тихо вздыхает. Пойдёт с вами. Пусть будет Гром.' },
      { label: 'Дать консервы', req: { has: { canned: 1 } }, fx: { take: { canned: 1 }, companion: 'dog', sanity: 10 }, text: 'Банка вылизана до блеска. Пёс трусит рядом. Гром — подходящее имя.' },
      {
        label: 'Позвать',
        roll: {
          chance: 0.35, kind: 'social',
          ok: { text: 'Она долго смотрит, потом встаёт и идёт рядом. Гром.', fx: { companion: 'dog', sanity: 10 } },
          fail: { text: 'Рык и укус. Двор её, и точка.', fx: { health: -8 } },
        },
      },
    ],
    right: { label: 'Не тревожить', fx: {} },
  },
  {
    id: 's_suburbs_greenhouse', deck: 'suburbs', title: 'Теплица', icon: 'Sprout', tone: 'good',
    text: 'Стёкла целы, внутри одичавшие помидоры и кабачки. Чей-то труд пережил хозяина.',
    left: { label: 'Собрать урожай', fx: { give: { veggies: 3 }, hours: 1 } },
    right: { label: 'Взять семена', fx: { give: { seeds: 2 }, sanity: 4 }, text: 'Сухие семенные коробочки. Здесь будет будущее, если повезёт.' },
  },
  {
    id: 's_suburbs_basement', deck: 'suburbs', title: 'Потайной подвал', icon: 'DoorClosed', tone: 'neutral', once: true,
    text: 'Под ковром в гостиной — люк с навесным замком. Кто-то готовился к концу света лучше вас.',
    left: [
      { label: 'Сорвать замок', req: { has: { crowbar: 1 } }, fx: { loot: { table: 'rare', n: 2 }, give: { canned: 2 } }, text: 'Полки с банками, ящик с инструментом. Хозяин не дождался.' },
      { label: 'Вскрыть отмычкой', req: { has: { lockpick: 1 } }, fx: { loot: { table: 'rare', n: 2 }, give: { canned: 2 } }, text: 'Аккуратно, без шума. Внизу — склад параноика.' },
      {
        label: 'Выбить люк',
        roll: {
          chance: 0.45, kind: 'craft',
          ok: { text: 'Петли сдаются. Добыча того стоила.', fx: { loot: { table: 'rare', n: 2 }, threat: 10 } },
          fail: { text: 'Доска ломается, вы летите вниз с лестницы.', fx: { health: -15, status: ['fracture'], threat: 10 } },
        },
      },
    ],
    right: { label: 'Обыскать дом', fx: { loot: 'house' } },
  },
  {
    id: 's_suburbs_nursery', deck: 'suburbs', title: 'Детская', icon: 'BookOpen', tone: 'neutral',
    text: 'Обои с жирафами, рисунки на стенах: мама, папа, солнце. Последний рисунок — чёрный.',
    left: { label: 'Обыскать всё', fx: { loot: { table: 'house', n: 2 }, sanity: -8 } },
    right: { label: 'Взять книжку', fx: { give: { book: 1 }, sanity: -2 }, text: 'Сказки. Вы почему-то бережно заворачиваете её в тряпку.' },
  },
  {
    id: 's_suburbs_alarm', deck: 'suburbs', title: 'Сигнализация', icon: 'Siren', tone: 'danger',
    text: 'Вы задели машину во дворе — и она взвыла. Два года простояла, а аккумулятор жив!',
    left: [
      { label: 'Выдрать аккумулятор', req: { has: { crowbar: 1 } }, fx: { give: { batteries: 2, car_parts: 1 }, threat: 10 }, text: 'Рывок — и тишина. Зато какой трофей.' },
      { label: 'Бежать', fx: { threat: 15 } },
    ],
    right: {
      label: 'Спрятаться',
      roll: {
        chance: 0.6, kind: 'stealth',
        ok: { text: 'Вой стихает. Те, кто пришёл на шум, разочарованно расходятся.', fx: { threat: 5 } },
        fail: { text: 'Из-за забора лезут шатуны. Много.', fx: { threat: 25, health: -8 } },
      },
    },
  },
  {
    id: 's_suburbs_pool', deck: 'suburbs', title: 'Бассейн', icon: 'Waves', tone: 'nature',
    text: 'Зелёная дождевая вода в бассейне. Лягушки, листья, на дне что-то блестит.',
    left: [
      { label: 'Обеззаразить', req: { has: { chem: 1 } }, fx: { take: { chem: 1 }, give: { water: 3 } }, text: 'Хлорка из сарая — и вода почти пригодна.' },
      { label: 'Набрать воды', fx: { give: { water_dirty: 3 } } },
    ],
    right: {
      label: 'Нырнуть за блеском',
      roll: {
        chance: 0.6, kind: 'luck',
        ok: { text: 'Золотая цепочка. Кто-то уронил, когда купался в другой жизни.', fx: { give: { jewelry: 1 }, sanity: 3 } },
        fail: { text: 'Крышка от банки. И полный рот тины.', fx: { status: ['poison'], health: -5 } },
      },
    },
  },
  {
    id: 's_suburbs_swing', deck: 'suburbs', title: 'Скрип качелей', icon: 'Moon', tone: 'mystic',
    text: 'На детской площадке раскачиваются качели. Ветра нет. На них сидит шатун в школьной форме.',
    left: {
      label: 'Добить',
      roll: {
        chance: 0.65, kind: 'fight',
        ok: { text: 'Быстро. Качели останавливаются. Вы долго стоите рядом.', fx: { sanity: -6, loot: 'house' } },
        fail: { text: 'Он удивительно быстр. Укус в предплечье.', fx: { health: -12, status: ['infection'], sanity: -6 } },
      },
    },
    right: { label: 'Обойти стороной', fx: { sanity: -4, hours: 1 } },
  },

  // =====================================================================
  // СУПЕРМАРКЕТ
  // =====================================================================
  {
    id: 's_supermarket_shelves', deck: 'supermarket', title: 'Рухнувшие стеллажи', icon: 'Store', tone: 'neutral',
    text: 'Стеллажи легли домино. Под ними — уцелевшие банки. Конструкция скрипит от каждого шага.',
    left: [
      { label: 'Поддеть ломом', req: { has: { crowbar: 1 } }, fx: { loot: { table: 'food', n: 2 }, threat: 5 } },
      {
        label: 'Растащить руками',
        roll: {
          chance: 0.55, kind: 'craft',
          ok: { text: 'Вы вытаскиваете ящик, пока стеллаж не передумал.', fx: { loot: { table: 'food', n: 2 } } },
          fail: { text: 'Стеллаж проседает и придавливает руку.', fx: { health: -14, threat: 10 } },
        },
      },
    ],
    right: { label: 'Пошарить с краю', fx: { loot: 'food' } },
  },
  {
    id: 's_supermarket_freezer', deck: 'supermarket', title: 'Морозильная камера', icon: 'Snowflake', tone: 'danger',
    text: 'Дверь морозильника приоткрыта. Оттуда тянет сладкой гнилью. И чем-то ещё. Дыханием?',
    left: [
      { label: 'Посветить внутрь', req: { has: { flashlight: 1 } }, fx: { loot: { table: 'food', n: 2 } }, text: 'Луч выхватывает трёх спящих шатунов в углу. Вы берёте коробку у двери и тихо отступаете.' },
      {
        label: 'Войти вслепую',
        roll: {
          chance: 0.45, kind: 'luck',
          ok: { text: 'Наощупь — коробки консервов. Кто-то в темноте ворочается, но не просыпается.', fx: { loot: { table: 'food', n: 2 } } },
          fail: { text: 'Вы спотыкаетесь о тело. Тело хватает вас за ногу.', fx: { health: -15, status: ['infection'], threat: 15 } },
        },
      },
    ],
    right: { label: 'Запереть дверь', fx: { threat: -5, sanity: 3 }, text: 'Засов на место. Что бы там ни было — пусть остаётся там.' },
  },
  {
    id: 's_supermarket_gangs', deck: 'supermarket', title: 'Война за склад', icon: 'Swords', tone: 'danger',
    text: 'Две банды стреляют друг в друга через торговый зал. Между ними — двери склада.',
    left: [
      { label: 'Бросить коктейль', req: { has: { molotov: 1 } }, fx: { take: { molotov: 1 }, loot: { table: 'food', n: 3 }, threat: 20, sanity: -5 }, text: 'Огонь отрезает обе стороны. Пока они тушат, вы набиваете рюкзак.' },
      {
        label: 'Ударить первым',
        roll: {
          chance: 0.4, kind: 'fight',
          ok: { text: 'В суматохе никто не понял, откуда вы взялись. Склад ваш — ненадолго.', fx: { loot: { table: 'food', n: 3 }, give: { ammo: 2 }, threat: 20 } },
          fail: { text: 'Обе банды вдруг стреляют в одну сторону. В вашу.', fx: { health: -25, status: ['bleeding'], endSortie: true } },
        },
      },
    ],
    right: {
      label: 'Переждать',
      roll: {
        chance: 0.5, kind: 'stealth',
        ok: { text: 'Перестрелка затихает. Победители ушли за подмогой. Вы — к трупам.', fx: { hours: 2, loot: 'police', give: { canned: 1 } } },
        fail: { text: 'Вас замечают с обеих сторон. Приходится бежать под пулями.', fx: { hours: 1, health: -12, threat: 20 } },
      },
    },
  },
  {
    id: 's_supermarket_pharmacy', deck: 'supermarket', title: 'Аптечный киоск', icon: 'Pill', tone: 'neutral',
    text: 'Киоск у входа заколочен, но витрина цела. За стеклом — коробочки с красным крестом.',
    left: [
      { label: 'Вскрыть замок', req: { has: { lockpick: 1 } }, fx: { loot: { table: 'medical', n: 2 } } },
      { label: 'Разбить стекло', fx: { loot: 'medical', threat: 15 }, text: 'Звон стекла катится эхом по пустому залу.' },
    ],
    right: { label: 'Не рисковать', fx: {} },
  },
  {
    id: 's_supermarket_carts', deck: 'supermarket', title: 'Баррикада тележек', icon: 'Fence', tone: 'danger',
    text: 'Проход завален тележками, на них — колокольчики и банки. Чья-то сигнализация.',
    left: [
      { label: 'Через крышу', req: { has: { rope: 1 } }, fx: { loot: { table: 'food', n: 2 }, threat: -5 }, text: 'Спуск через световой люк. Внизу — чужие запасы, а хозяева в отлучке.' },
      {
        label: 'Пробраться тихо',
        roll: {
          chance: 0.5, kind: 'stealth',
          ok: { text: 'Ни звука. За баррикадой — тайник.', fx: { loot: { table: 'food', n: 2 } } },
          fail: { text: 'Дзынь. Кто-то сверху кричит: «Гости!»', fx: { threat: 25 } },
        },
      },
    ],
    right: { label: 'Обойти', fx: { hours: 1 } },
  },
  {
    id: 's_supermarket_speaker', deck: 'supermarket', title: 'Голос из динамиков', icon: 'Megaphone', tone: 'mystic',
    text: '«Уважаемые покупатели, сохраняйте спокойствие». Резервный блок ещё жив. Запись крутится годами.',
    left: { label: 'Выдрать блок', fx: { give: { electronics: 1, batteries: 1 }, threat: 10 }, text: 'Голос обрывается на полуслове. Тишина звенит громче.' },
    right: { label: 'Послушать', fx: { sanity: -5, threat: 5 }, text: '«Магазин работает до 22:00». Вы смеётесь, и смех звучит чужим.' },
  },
  {
    id: 's_supermarket_warehouse', deck: 'supermarket', title: 'Склад', icon: 'Warehouse', tone: 'good', cooldown: 15,
    text: 'Стальная дверь склада с табличкой «Только персонал». Изнутри — ни звука. Это хорошо.',
    left: [
      { label: 'Открыть отмычкой', req: { has: { lockpick: 1 } }, fx: { loot: { table: 'food', n: 3 } }, text: 'Паллеты с водой и консервами. Мародёры прошли мимо.' },
      { label: 'Взломать дверь', req: { has: { crowbar: 1 } }, fx: { loot: { table: 'food', n: 3 }, threat: 15 } },
      {
        label: 'Через вентиляцию',
        roll: {
          chance: 0.45, kind: 'stealth',
          ok: { text: 'Короб гнётся, но держит. Вы внутри.', fx: { loot: { table: 'food', n: 2 } } },
          fail: { text: 'Вентиляция проваливается. Вы падаете с грохотом на пустые поддоны.', fx: { health: -12, threat: 15 } },
        },
      },
    ],
    right: { label: 'Уйти', fx: {} },
  },
  {
    id: 's_supermarket_grain', deck: 'supermarket', title: 'Мешки с крупой', icon: 'Rat', tone: 'nature',
    text: 'В подсобке мешки с гречкой. Наполовину съедены крысами, наполовину — ещё нет.',
    left: { label: 'Сварить кашу', fx: { food: 18, sanity: 4, hours: 1, threat: 10 }, text: 'Горячая гречка на костре. Дым, конечно, видно издалека.' },
    right: {
      label: 'Есть сухой',
      roll: {
        chance: 0.65, kind: 'luck',
        ok: { text: 'Хрустит, но голод отступает.', fx: { food: 10 } },
        fail: { text: 'Крысиный помёт. Живот скручивает через час.', fx: { food: 6, status: ['poison'] } },
      },
    },
  },
  {
    id: 's_supermarket_hermit', deck: 'supermarket', title: 'Продавщица', icon: 'UserRound', tone: 'trade',
    text: 'В кабинете директора живёт женщина в форменном фартуке. «Касса закрыта. Но я меняю».',
    left: [
      { label: 'Дать патроны', req: { has: { ammo: 2 } }, fx: { take: { ammo: 2 }, give: { water: 2, canned: 1 } } },
      { label: 'Дать бинты', req: { has: { bandage: 1 } }, fx: { take: { bandage: 1 }, give: { water: 1, chocolate: 1 } } },
      {
        label: 'Попросить воды',
        roll: {
          chance: 0.45, kind: 'social',
          ok: { text: '«Тебе нужнее». Она протягивает бутылку и отворачивается.', fx: { give: { water: 1 }, sanity: 6 } },
          fail: { text: '«Бесплатно только сыр в мышеловке». Дверь закрывается.', fx: { sanity: -2 } },
        },
      },
    ],
    right: { label: 'Отдел спиртного', fx: { give: { alcohol: 1 }, threat: 5 } },
  },

  // =====================================================================
  // ЛЕС
  // =====================================================================
  {
    id: 's_forest_deer', deck: 'forest', title: 'Олень', icon: 'Target', tone: 'nature',
    text: 'На просеке пасётся олень. Тощий, с проплешинами, но живой. Мяса хватит на неделю.',
    left: {
      label: 'Охотиться',
      roll: {
        chance: 0.45, kind: 'survival', bonus: [{ character: 'hunter', add: 0.15 }, { companion: 'hunter', add: 0.1 }],
        ok: { text: 'Точное попадание. Вы разделываете тушу до сумерек.', fx: { give: { meat_raw: 3, leather: 1 }, hours: 2 } },
        fail: { text: 'Хрустнула ветка. Олень исчез, будто его и не было.', fx: { hours: 1, sanity: -3 } },
      },
    },
    right: { label: 'Не тратить время', fx: {} },
  },
  {
    id: 's_forest_wolves', deck: 'forest', title: 'Волки', icon: 'PawPrint', tone: 'danger', weight: 2,
    cond: { time: ['evening', 'night'] },
    text: 'Вой справа, вой слева. Они не спешат. Загоняют.',
    left: [
      { label: 'Факел в морду', req: { has: { molotov: 1 } }, fx: { take: { molotov: 1 }, threat: 5 }, text: 'Огонь — старый язык, волки его помнят. Уходят.' },
      {
        label: 'Отбиваться',
        roll: {
          chance: 0.45, kind: 'fight',
          ok: { text: 'Вожак с визгом отскакивает. Стая отступает. А шкура осталась вам.', fx: { give: { leather: 1, meat_raw: 1 } } },
          fail: { text: 'Клыки на запястье, на бедре. Вы отбились, но еле стоите.', fx: { health: -25, status: ['bleeding'] } },
        },
      },
    ],
    right: {
      label: 'На дерево',
      roll: {
        chance: 0.55, kind: 'survival',
        ok: { text: 'Вы сидите на суку, пока волки не теряют интерес.', fx: { hours: 2, sanity: -5 } },
        fail: { text: 'Сук ломается под весом.', fx: { health: -15, status: ['fracture'] } },
      },
    },
  },
  {
    id: 's_forest_berries', deck: 'forest', title: 'Ягодник', icon: 'Cherry', tone: 'nature',
    text: 'Кусты гнутся от ягод. Часть похожа на чернику. Часть — на что-то другое.',
    left: { label: 'Собрать с собой', fx: { give: { berries: 3 }, hours: 1 } },
    right: {
      label: 'Наесться сразу',
      roll: {
        chance: 0.7, kind: 'survival',
        ok: { text: 'Сладко. Руки фиолетовые, на душе светлее.', fx: { food: 12, water: 5, sanity: 4 } },
        fail: { text: 'Волчья ягода затесалась. Мир плывёт.', fx: { food: 6, status: ['poison'], health: -6 } },
      },
    },
  },
  {
    id: 's_forest_mushrooms', deck: 'forest', title: 'Грибы', icon: 'Leaf', tone: 'nature',
    text: 'Целая поляна грибов после дождя. Шляпки крупные, яркие. Слишком яркие?',
    left: {
      label: 'Собрать все',
      roll: {
        chance: 0.5, kind: 'survival', bonus: [{ character: 'hunter', add: 0.2 }],
        ok: { text: 'Белые и подберёзовики. Сварите похлёбку — запомните надолго.', fx: { food: 15, give: { herbs: 1 } } },
        fail: { text: 'Один был не тот. Желудок выворачивает до рассвета.', fx: { status: ['poison'], health: -10, sanity: -5 } },
      },
    },
    right: { label: 'Только знакомые', fx: { food: 6 } },
  },
  {
    id: 's_forest_hut', deck: 'forest', title: 'Охотничья заимка', icon: 'House', tone: 'people',
    text: 'Изба из почерневших брёвен. Дымок из трубы. На двери — свежая медвежья шкура.',
    left: {
      label: 'Постучать',
      roll: {
        chance: 0.4, kind: 'social',
        ok: { text: 'Бородач с луком долго разглядывает вас. «Сокол. Пойду с тобой — тут скучно стало».', fx: { companion: 'hunter', sanity: 8 } },
        fail: { text: 'Из-за двери — выстрел солью. «Проваливай!»', fx: { health: -8, sanity: -3 } },
      },
    },
    right: [
      { label: 'Обчистить сарай', req: { has: { lockpick: 1 } }, fx: { loot: { table: 'forest', n: 2 }, give: { rope: 1 }, sanity: -4 } },
      { label: 'Уйти', fx: {} },
    ],
  },
  {
    id: 's_forest_lake', deck: 'forest', title: 'Лесное озеро', icon: 'Fish', tone: 'good',
    text: 'Тихое озеро в кольце сосен. Вода тёмная и холодная. Над ней кругами ходит рыба.',
    left: [
      {
        label: 'Порыбачить',
        req: { has: { rope: 1 } },
        roll: {
          chance: 0.65, kind: 'survival',
          ok: { text: 'Леска из верёвочных нитей, крючок из скрепки. Три окуня!', fx: { give: { meat_raw: 2 }, hours: 2, sanity: 6 } },
          fail: { text: 'Клевало, но не ловилось. Зато посидели у воды.', fx: { hours: 2, sanity: 8 } },
        },
      },
      { label: 'Набрать воды', fx: { give: { water_dirty: 3 } } },
    ],
    right: { label: 'Искупаться', fx: { sanity: 12, hours: 1, threat: -5 }, text: 'Ледяная вода смывает пепел и страх. На минуту вы — просто человек у озера.' },
  },
  {
    id: 's_forest_bear', deck: 'forest', title: 'Медведь', icon: 'TriangleAlert', tone: 'danger',
    cond: { season: ['spring', 'summer', 'autumn'] },
    text: 'Тридцать метров. Бурый, с проплешинами от болезни. Встал на задние лапы и смотрит.',
    left: {
      label: 'Замереть',
      roll: {
        chance: 0.55, kind: 'stealth',
        ok: { text: 'Он фыркает, опускается и уходит в малинник. Колени дрожат ещё полчаса.', fx: { sanity: -4 } },
        fail: { text: 'Он идёт к вам. Удар лапой отбрасывает в овраг.', fx: { health: -30, status: ['bleeding'] } },
      },
    },
    right: {
      label: 'Бежать',
      roll: {
        chance: 0.4, kind: 'survival',
        ok: { text: 'Вы бежите вниз по склону — медведи не любят спуски.', fx: { water: -8, threat: 5 } },
        fail: { text: 'От медведя не убежать. Он догоняет в три прыжка.', fx: { health: -35, status: ['bleeding'], endSortie: true } },
      },
    },
  },
  {
    id: 's_forest_herbs', deck: 'forest', title: 'Поляна трав', icon: 'Shrub', tone: 'good',
    text: 'Зверобой, ромашка, полынь. Солнечная поляна гудит пчёлами. Где-то ещё есть пчёлы!',
    left: { label: 'Собрать травы', fx: { give: { herbs: 3 } } },
    right: { label: 'Отдохнуть здесь', fx: { sanity: 10, health: 4, hours: 2, threat: -10 } },
  },
  {
    id: 's_forest_poacher_trail', deck: 'forest', title: 'Тропа браконьеров', icon: 'Footprints', tone: 'neutral',
    text: 'Тропа через бурелом, вся в старых капканах. Короче, но опаснее. В одном что-то дёргается.',
    left: {
      label: 'По тропе',
      roll: {
        chance: 0.6, kind: 'survival', bonus: [{ companion: 'dog', add: 0.1 }],
        ok: { text: 'Вы обходите ржавые челюсти. В последнем капкане — лиса. Ужин.', fx: { give: { meat_raw: 1, leather: 1 } } },
        fail: { text: 'Хруст. Капкан смыкается на голени.', fx: { health: -18, status: ['fracture'] } },
      },
    },
    right: { label: 'Сквозь бурелом', fx: { hours: 2, health: -3, give: { wood: 2 } } },
  },
  {
    id: 's_forest_light_tree', deck: 'forest', title: 'Знак на коре', icon: 'TreePine', tone: 'mystic',
    cond: { flags: ['light_seen'] },
    text: 'На сосне вырезан круг с лучами. Смола в надрезах светится, как гнилушка. Лучи — на восток.',
    left: { label: 'Коснуться', fx: { flag: ['light_sign'], sanity: 6 }, text: 'Кора тёплая. На миг вы слышите далёкий колокол.' },
    right: { label: 'Срубить знак', fx: { give: { wood: 1 }, sanity: -6 }, text: 'Щепки летят. Ночью снится, что сосна плачет.' },
  },

  // =====================================================================
  // БОЛЬНИЦА
  // =====================================================================
  {
    id: 's_hospital_pharmacy', deck: 'hospital', title: 'Аптека', icon: 'BriefcaseMedical', tone: 'good', cooldown: 15,
    text: 'Больничная аптека за решёткой. Шкафы опрокинуты, но сейф с наркотиками стоит.',
    left: [
      { label: 'Вскрыть сейф', req: { has: { lockpick: 1 } }, fx: { loot: { table: 'medical', n: 3 } }, text: 'Щелчок. Ампулы, блистеры, морфин. Богатство.' },
      { label: 'Сломать решётку', req: { has: { crowbar: 1 } }, fx: { loot: { table: 'medical', n: 2 }, threat: 15 } },
      { label: 'Рыться в обломках', fx: { loot: 'medical', hours: 1 } },
    ],
    right: { label: 'Уйти', fx: {} },
  },
  {
    id: 's_hospital_pharma_book', deck: 'hospital', title: 'Справочник фармацевта', icon: 'BookOpen', tone: 'mystic', weight: 2,
    cond: { notFlags: ['bp_pharma'] },
    text: 'В кабинете провизора за столом сидит шатун в белом халате. Перед ним — толстый справочник.',
    left: {
      label: 'Стащить книгу',
      roll: {
        chance: 0.55, kind: 'stealth',
        ok: { text: 'Он даже не поднял голову. Рецепты лекарств из трав и химии — теперь ваши.', fx: { flag: ['bp_pharma'] } },
        fail: { text: 'Он бросается через стол. Вы вырываете книгу из его рук — и не только книгу.', fx: { flag: ['bp_pharma'], health: -15, status: ['infection'], threat: 15 } },
      },
    },
    right: {
      label: 'Убить провизора',
      roll: {
        chance: 0.6, kind: 'fight',
        ok: { text: 'Покойтесь, доктор. Вы забираете справочник с его стола.', fx: { flag: ['bp_pharma'], sanity: -4 } },
        fail: { text: 'Он сильнее, чем выглядит. Вы отступаете в коридор.', fx: { health: -15, threat: 10 } },
      },
    },
  },
  {
    id: 's_hospital_morgue', deck: 'hospital', title: 'Морг', icon: 'Skull', tone: 'danger',
    text: 'Холодильные ящики морга. Некоторые выдвинуты и пусты. Изнутри одного кто-то тихо скребётся.',
    left: {
      label: 'Обыскать тела',
      roll: {
        chance: 0.6, kind: 'luck',
        ok: { text: 'Кольца, часы, цепочки. Мёртвым украшения ни к чему.', fx: { give: { jewelry: 2 }, sanity: -8 } },
        fail: { text: 'Одно из тел садится.', fx: { health: -14, status: ['infection'], sanity: -10 } },
      },
    },
    right: { label: 'Закрыть дверь', fx: { sanity: -2 } },
  },
  {
    id: 's_hospital_ward', deck: 'hospital', title: 'Инфекционное', icon: 'Biohazard', tone: 'danger',
    text: 'Палата: заражённые пристёгнуты к койкам. Всё ещё дёргаются. На тумбочках — лекарства.',
    left: {
      label: 'Проскользнуть',
      roll: {
        chance: 0.6, kind: 'stealth',
        ok: { text: 'Вы сгребаете с тумбочек всё, что успели. Ремни выдержали.', fx: { loot: 'medical' } },
        fail: { text: 'Ремень лопается. Вы отбиваетесь и бежите. Вой поднимает всё крыло.', fx: { health: -12, threat: 20 } },
      },
    },
    right: { label: 'Прекратить муки', fx: { hours: 2, sanity: -6, loot: { table: 'medical', n: 2 } }, text: 'Долгая, тяжёлая работа. Когда она закончена, в палате наконец тихо.' },
  },
  {
    id: 's_hospital_xray', deck: 'hospital', title: 'Рентген-кабинет', icon: 'CircuitBoard', tone: 'neutral',
    text: 'Рентгеновский аппарат цел. Внутри — платы, трансформатор, лампы. Целое сокровище для техника.',
    left: [
      { label: 'Разобрать ломом', req: { has: { crowbar: 1 } }, fx: { give: { electronics: 2, radio_parts: 1 }, threat: 10 } },
      {
        label: 'Выкрутить платы',
        roll: {
          chance: 0.5, kind: 'craft',
          ok: { text: 'Аккуратная работа. Пара плат и катушка.', fx: { give: { electronics: 1, radio_parts: 1 }, hours: 1 } },
          fail: { text: 'Конденсатор хранил заряд два года. Специально для вас.', fx: { health: -10, give: { electronics: 1 } } },
        },
      },
    ],
    right: { label: 'Мимо', fx: {} },
  },
  {
    id: 's_hospital_oncology', deck: 'hospital', title: 'Онкология', icon: 'Radiation', tone: 'danger',
    text: 'Крыло радиотерапии. Двери распахнуты, капсула с источником вскрыта мародёрами. Лекарства дорогие.',
    left: [
      { label: 'Идти по дозиметру', req: { has: { geiger: 1 } }, fx: { loot: { table: 'medical', n: 2 }, give: { antirad: 1 } }, text: 'Треск усиливается — вы сворачиваете. Обходите пятна, забираете склад.' },
      {
        label: 'Рискнуть',
        roll: {
          chance: 0.45, kind: 'luck',
          ok: { text: 'Быстро туда и обратно. Кажется, пронесло.', fx: { loot: { table: 'medical', n: 2 } } },
          fail: { text: 'Металлический привкус во рту. Тошнота. Вы прошли слишком близко.', fx: { loot: 'medical', status: ['radiation'], health: -12 } },
        },
      },
    ],
    right: { label: 'Обойти крыло', fx: { hours: 1 } },
  },
  {
    id: 's_hospital_nurse', deck: 'hospital', title: 'Врач', icon: 'Stethoscope', tone: 'people', once: true,
    cond: { noCompanion: 'doctor' },
    text: 'В ординаторской забаррикадировалась женщина в халате. «Марта, хирург. Не подходите — я вооружена скальпелем».',
    left: [
      { label: 'Отдать антибиотики', req: { has: { antibiotics: 1 } }, fx: { take: { antibiotics: 1 }, companion: 'doctor', sanity: 10 }, text: 'Она колет себе укол и выдыхает. «Ладно. Ведите. Мне здесь больше некого лечить».' },
      {
        label: 'Позвать с собой',
        roll: {
          chance: 0.45, kind: 'social',
          ok: { text: '«У вас есть крыша и люди? Тогда я пойду». Марта собирает сумку.', fx: { companion: 'doctor', sanity: 8 } },
          fail: { text: '«Нет. Но возьмите это». Она бросает бинты через баррикаду.', fx: { give: { bandage: 2 } } },
        },
      },
    ],
    right: { label: 'Оставить её', fx: { sanity: -4 } },
  },
  {
    id: 's_hospital_elevator', deck: 'hospital', title: 'Шахта лифта', icon: 'DoorOpen', tone: 'neutral',
    text: 'Кабина застряла между этажами. Наверху — двери операционного блока, нетронутые.',
    left: [
      { label: 'Подняться по верёвке', req: { has: { rope: 1 } }, fx: { loot: { table: 'medical', n: 2 }, give: { medkit: 1 }, hours: 1 }, text: 'Операционная. Стерильные наборы так и лежат в упаковках.' },
      {
        label: 'Карабкаться по тросу',
        roll: {
          chance: 0.5, kind: 'survival',
          ok: { text: 'Руки горят, но вы наверху.', fx: { loot: { table: 'medical', n: 2 } } },
          fail: { text: 'Пальцы соскальзывают. Падение на крышу кабины.', fx: { health: -18, status: ['fracture'] } },
        },
      },
    ],
    right: { label: 'Искать лестницу', fx: { hours: 1, threat: 5, loot: 'junk' } },
  },
  {
    id: 's_hospital_reception', deck: 'hospital', title: 'Пост охраны', icon: 'Shield', tone: 'neutral',
    text: 'У входа — будка охранника. Сам охранник в ней, давно мёртвый. Кобура застёгнута.',
    left: {
      label: 'Обыскать',
      roll: {
        chance: 0.35, kind: 'luck',
        ok: { text: 'Пистолет! И полобоймы. Спасибо, служивый.', fx: { give: { pistol: 1, ammo: 3 }, sanity: -2 } },
        fail: { text: 'Кобура пуста — кто-то побывал раньше. Остались сигареты.', fx: { give: { cigarettes: 1 } } },
      },
    },
    right: { label: 'Аптечка на стене', fx: { give: { bandage: 2 } } },
  },
  {
    id: 's_hospital_alarm', deck: 'hospital', title: 'Пожарная тревога', icon: 'Siren', tone: 'danger', weight: 2,
    cond: { threat: ['>', 50] },
    text: 'Где-то хлопнула дверь — и ожила сирена. По коридорам топот сотни ног. Вся больница проснулась.',
    left: { label: 'Бежать к выходу', fx: { threat: 10, endSortie: true, health: -6 }, text: 'Вы вылетаете из окна первого этажа. Хватит на сегодня.' },
    right: {
      label: 'В бельевую',
      roll: {
        chance: 0.45, kind: 'stealth',
        ok: { text: 'Под горой простыней вы пережидаете бурю. Потом — тихо.', fx: { threat: -25, hours: 2, sanity: -8 } },
        fail: { text: 'Дверь бельевой распахивается. Вы прорываетесь сквозь толпу.', fx: { health: -25, status: ['infection'], endSortie: true } },
      },
    },
  },

  // =====================================================================
  // ЗАВОД
  // =====================================================================
  {
    id: 's_factory_leak', deck: 'factory', title: 'Утечка химии', icon: 'FlaskConical', tone: 'danger',
    text: 'Жёлтый туман стелется по цеху. Глаза режет на входе. В глубине — склад реагентов.',
    left: [
      { label: 'Войти в противогазе', req: { has: { gasmask: 1 } }, fx: { loot: { table: 'industrial', n: 2 }, give: { chem: 2 } }, text: 'Фильтр шипит. Вы спокойно грузите рюкзак.' },
      {
        label: 'Задержать дыхание',
        roll: {
          chance: 0.5, kind: 'survival',
          ok: { text: 'Рывок, ящик, обратно. Лёгкие горят, но вы целы.', fx: { give: { chem: 2 } } },
          fail: { text: 'Вдох. Кашель до крови. Вы выползаете наружу.', fx: { status: ['poison'], health: -14 } },
        },
      },
    ],
    right: { label: 'Обходить цех', fx: { hours: 1, loot: 'junk' } },
  },
  {
    id: 's_factory_lathe', deck: 'factory', title: 'Токарный цех', icon: 'Cog', tone: 'neutral',
    text: 'Станки в смазке, будто смена ушла вчера. Если разобрать — хватит металла на месяц.',
    left: {
      label: 'Разобрать станок',
      roll: {
        chance: 0.55, kind: 'craft',
        ok: { text: 'Шестерни, валы, моторчик. Отличный улов.', fx: { give: { scrap: 3, electronics: 1 }, hours: 1 } },
        fail: { text: 'Гаечный ключ срывается. Кожа на костяшках остаётся на станке.', fx: { health: -12, status: ['bleeding'], give: { scrap: 1 } } },
      },
    },
    right: { label: 'Собрать стружку', fx: { give: { scrap: 2 } } },
  },
  {
    id: 's_factory_forklift', deck: 'factory', title: 'Погрузчик', icon: 'Truck', tone: 'neutral',
    text: 'На верхнем ярусе стеллажа — опломбированный ящик. Внизу — погрузчик с разряженной батареей.',
    left: [
      { label: 'Запитать погрузчик', req: { has: { batteries: 2 } }, fx: { take: { batteries: 2 }, loot: { table: 'rare', n: 2 }, threat: 15 }, text: 'Мотор взвыл на весь цех. Ящик внизу — запасы заводского ГО.' },
      {
        label: 'Лезть по стеллажу',
        roll: {
          chance: 0.5, kind: 'survival',
          ok: { text: 'Вы спихиваете ящик вниз. Он раскалывается, но содержимое цело.', fx: { loot: 'rare', threat: 10 } },
          fail: { text: 'Стеллаж качается. Вы падаете вместе с ящиком.', fx: { health: -16, loot: 'junk', threat: 10 } },
        },
      },
    ],
    right: { label: 'Слить солярку', fx: { give: { fuel: 1 } } },
  },
  {
    id: 's_factory_garage', deck: 'factory', title: 'Автобаза', icon: 'Car', tone: 'neutral',
    text: 'Заводская автобаза. Грузовики на спущенных шинах, под капотами — всё, что нужно для ремонта.',
    left: [
      { label: 'Снять детали', req: { has: { crowbar: 1 } }, fx: { give: { car_parts: 1, scrap: 1 }, hours: 1 } },
      {
        label: 'Крутить руками',
        roll: {
          chance: 0.45, kind: 'craft',
          ok: { text: 'Прикипевшие болты поддаются. Генератор и ремни — ваши.', fx: { give: { car_parts: 1 }, hours: 2 } },
          fail: { text: 'Только сорвали резьбу и потеряли время.', fx: { hours: 2, give: { scrap: 1 } } },
        },
      },
    ],
    right: { label: 'Взять аккумулятор', fx: { give: { batteries: 2 } } },
  },
  {
    id: 's_factory_workshop', deck: 'factory', title: 'Мастерская', icon: 'Wrench', tone: 'good',
    text: 'Каморка мастера: верстак, тиски, инструмент развешан по контурам. Один контур пуст.',
    left: [
      { label: 'Взять монтировку', req: { lacks: ['crowbar'] }, fx: { give: { crowbar: 1 } }, text: 'Тяжёлая, надёжная. Открывает двери и черепа.' },
      { label: 'Взять изоленту', fx: { give: { tape: 2 } } },
    ],
    right: {
      label: 'Сделать отмычки',
      roll: {
        chance: 0.6, kind: 'craft',
        ok: { text: 'Напильник, проволока, терпение. Набор готов.', fx: { give: { lockpick: 1 }, hours: 2 } },
        fail: { text: 'Проволока ломается раз за разом.', fx: { hours: 2, give: { scrap: 1 } } },
      },
    },
  },
  {
    id: 's_factory_drafting', deck: 'factory', title: 'Конструкторское бюро', icon: 'ScrollText', tone: 'mystic', weight: 2,
    cond: { notFlags: ['bp_pipegun'] },
    text: 'Шкафы с чертежами. Где-то здесь, по слухам, схема «изделия для заводской самообороны».',
    left: [
      { label: 'Искать с фонарём', req: { has: { flashlight: 1 } }, fx: { flag: ['bp_pipegun'], hours: 1 }, text: 'Синька с грифом «ДСП»: самопал из трубы и затвора. Простой, как лом.' },
      {
        label: 'Рыться в бумагах',
        roll: {
          chance: 0.5, kind: 'luck',
          ok: { text: 'Нашлась! Схема самопала. Понадобится хороший верстак.', fx: { flag: ['bp_pipegun'], hours: 1 } },
          fail: { text: 'Сотни листов, и ни одного нужного. Пыль, мыши, потерянное время.', fx: { hours: 2, threat: 10 } },
        },
      },
    ],
    right: { label: 'Не время', fx: {} },
  },
  {
    id: 's_factory_scrappers', deck: 'factory', title: 'Ржавые', icon: 'HardHat', tone: 'people',
    text: 'Артель сборщиков металла в касках. «Ржавые». Их территория — их металл. Можно торговаться.',
    left: [
      { label: 'Дать консервы', req: { has: { canned: 1 } }, fx: { take: { canned: 1 }, give: { scrap: 3, tape: 1 } }, text: '«Нормальный ты». Вам насыпают железа от души.' },
      { label: 'Кивнуть', fx: { sanity: 2 } },
    ],
    right: {
      label: 'Пройти мимо них',
      roll: {
        chance: 0.55, kind: 'stealth',
        ok: { text: 'Вы проскальзываете в их цех и выносите моток проводов.', fx: { give: { electronics: 1, rope: 1 } } },
        fail: { text: '«Ворюга!» В вас летят гайки размером с кулак.', fx: { health: -10, threat: 15 } },
      },
    },
  },
  {
    id: 's_factory_catwalk', deck: 'factory', title: 'Мостки над цехом', icon: 'Construction', tone: 'danger',
    text: 'Ржавые мостки на высоте десяти метров ведут к пульту управления. Снизу — лужи кислоты.',
    left: [
      { label: 'Со страховкой', req: { has: { rope: 1 } }, fx: { loot: { table: 'industrial', n: 2 }, give: { radio_parts: 1 } }, text: 'Верёвка через перила, шаг за шагом. Пульт — сокровищница плат.' },
      {
        label: 'Идти по мосткам',
        roll: {
          chance: 0.55, kind: 'luck',
          ok: { text: 'Скрипят, но держат. Пульт ваш.', fx: { loot: { table: 'industrial', n: 2 } } },
          fail: { text: 'Секция обваливается. Вы висите на руках, потом падаете.', fx: { health: -20, status: ['fracture'], threat: 15 } },
        },
      },
    ],
    right: { label: 'Искать низом', fx: { loot: 'industrial', threat: 5 } },
  },
  {
    id: 's_factory_generator', deck: 'factory', title: 'Генератор', icon: 'Zap', tone: 'neutral',
    text: 'Дизель-генератор в подвале. Бак полон наполовину. Если запустить — заработает цех.',
    left: { label: 'Слить топливо', fx: { give: { fuel: 2 }, hours: 1 } },
    right: {
      label: 'Запустить',
      roll: {
        chance: 0.5, kind: 'craft',
        ok: { text: 'Свет! Лампы вспыхивают по цеху. Электронный склад открывается. Правда, слышно на километр.', fx: { loot: { table: 'industrial', n: 3 }, threat: 25, sanity: 6 } },
        fail: { text: 'Чих, дым, стук. Генератор мёртв, а шум уже разнёсся.', fx: { threat: 15 } },
      },
    },
  },

  // =====================================================================
  // ПОЛИЦЕЙСКИЙ УЧАСТОК
  // =====================================================================
  {
    id: 's_police_armory', deck: 'police', title: 'Оружейная', icon: 'Lock', tone: 'good', once: true, weight: 2,
    text: 'Стальная дверь с надписью «Оружейная комната». Не вскрыта. Невероятно.',
    left: [
      { label: 'Вскрыть замок', req: { has: { lockpick: 1 } }, fx: { give: { ammo: 5, pistol: 1 }, loot: 'police' }, text: 'Замок старый, но хороший. Вы — лучше.' },
      { label: 'Выломать дверь', req: { has: { crowbar: 1 } }, fx: { give: { ammo: 5, pistol: 1 }, threat: 25 }, text: 'Полчаса грохота. Дверь сдаётся. Пирамида почти пуста, но кое-что осталось.' },
      {
        label: 'Искать ключ',
        roll: {
          chance: 0.35, kind: 'luck',
          ok: { text: 'Ключ — в ящике дежурного, под журналом. Классика.', fx: { give: { ammo: 5, pistol: 1 }, hours: 1 } },
          fail: { text: 'Ключа нет. Вы вернётесь — с инструментом.', fx: { hours: 2, threat: 10 } },
        },
      },
    ],
    right: { label: 'Не сейчас', fx: {} },
  },
  {
    id: 's_police_cells', deck: 'police', title: 'Камеры', icon: 'Lock', tone: 'people',
    text: 'В камере сидит живой человек. Худой как скелет. «Два года. Крысы и дождевая вода. Выпусти».',
    left: {
      label: 'Выпустить',
      roll: {
        chance: 0.55, kind: 'social',
        ok: { text: 'Он плачет и показывает тайник дежурного. Потом уходит, не прощаясь.', fx: { loot: { table: 'police', n: 2 }, sanity: 10 } },
        fail: { text: 'Едва дверь открылась — удар в висок. Он уходит с вашими консервами.', fx: { health: -12, take: { canned: 2 }, sanity: -6 } },
      },
    },
    right: { label: 'Оставить', fx: { sanity: -10 }, text: 'Его крик провожает вас до выхода.' },
  },
  {
    id: 's_police_documents', deck: 'police', title: 'Папка «Объект-17»', icon: 'Scroll', tone: 'mystic', weight: 3,
    cond: { notFlags: ['military_known'] },
    text: 'В кабинете начальника — папка с грифом. Ориентировки, схема: военная база за рекой, склады, КПП.',
    left: [
      { label: 'Изучить при свете', req: { has: { flashlight: 1 } }, fx: { flag: ['military_known'], hours: 1 }, text: 'Подъезды, посты, газовые ловушки. Без противогаза туда не сунуться.' },
      { label: 'Забрать папку', fx: { flag: ['military_known'], threat: 5 }, text: 'Вы разберётесь дома. Военная база существует. Склады армии ждут.' },
    ],
    right: { label: 'Обыскать стол', fx: { loot: 'police' }, text: 'Папку вы оставили. Может, она и не важна.' },
  },
  {
    id: 's_police_evidence', deck: 'police', title: 'Комната улик', icon: 'Archive', tone: 'neutral',
    text: 'Конфискат: пакеты с таблетками, коробки с барахлом, маленький сейф с биркой «Ценности».',
    left: [
      { label: 'Вскрыть сейф', req: { has: { lockpick: 1 } }, fx: { give: { jewelry: 2, painkillers: 2 } }, text: 'Кольца, часы, таблетки в пакетиках. Улики никому больше не нужны.' },
      {
        label: 'Сломать сейф',
        roll: {
          chance: 0.45, kind: 'craft',
          ok: { text: 'Петли сдались. Внутри — украшения и пакет обезболивающего.', fx: { give: { jewelry: 1, painkillers: 2 }, threat: 10 } },
          fail: { text: 'Сейф не поддаётся, а грохот слышно на всех этажах.', fx: { threat: 20 } },
        },
      },
    ],
    right: { label: 'Пакеты с таблетками', fx: { give: { painkillers: 1 }, loot: 'junk' } },
  },
  {
    id: 's_police_pipegun', deck: 'police', title: 'Дело Самоделкина', icon: 'ScrollText', tone: 'mystic', weight: 2,
    cond: { notFlags: ['bp_pipegun'] },
    text: 'Коробка с конфискатом: обрезки труб, пружины, тетрадь в клетку. Подробная схема самопала.',
    left: { label: 'Забрать тетрадь', fx: { flag: ['bp_pipegun'] }, text: 'Аккуратный почерк, расчёты, чертежи. Хватит верстака и упорства.' },
    right: { label: 'Забрать железо', fx: { give: { scrap: 2, tape: 1 } }, text: 'Трубы и изолента полезнее бумажек. Наверное.' },
  },
  {
    id: 's_police_zombie_cop', deck: 'police', title: 'Шатун в форме', icon: 'ShieldAlert', tone: 'danger',
    text: 'По коридору бредёт сержант. На нём бронежилет и разгрузка. Он всё ещё на дежурстве.',
    left: {
      label: 'Напасть',
      roll: {
        chance: 0.45, kind: 'fight',
        ok: { text: 'Бронежилет его не спас. Вас — спасёт.', fx: { give: { armor: 1, ammo: 2 }, threat: 10 } },
        fail: { text: 'Бить по броне бесполезно. Он вцепляется в плечо.', fx: { health: -18, status: ['infection'], threat: 10 } },
      },
    },
    right: {
      label: 'Пропустить',
      roll: {
        chance: 0.6, kind: 'stealth',
        ok: { text: 'Он проходит мимо, бормоча что-то про рапорт.', fx: {} },
        fail: { text: 'Он разворачивается на звук. Вы бежите вверх по лестнице.', fx: { threat: 20, health: -6 } },
      },
    },
  },
  {
    id: 's_police_radio', deck: 'police', title: 'Пульт дежурного', icon: 'Radio', tone: 'neutral',
    text: 'Рация дежурной части. Если разобрать — радиодетали. Если включить — может, кто-то ответит.',
    left: { label: 'Разобрать', fx: { give: { radio_parts: 1, electronics: 1 }, hours: 1 } },
    right: [
      {
        label: 'Включить',
        req: { has: { batteries: 1 } },
        roll: {
          chance: 0.4, kind: 'luck',
          ok: { text: 'Сквозь шум — далёкий голос и цифры. Кто-то жив. Кто-то организован.', fx: { take: { batteries: 1 }, sanity: 12 } },
          fail: { text: 'Только шипение. И кто-то в здании услышал щелчки.', fx: { take: { batteries: 1 }, threat: 15 } },
        },
      },
      { label: 'Обыскать пульт', fx: { loot: 'police' } },
    ],
  },
  {
    id: 's_police_siren', deck: 'police', title: 'Сирена', icon: 'Siren', tone: 'danger', weight: 2,
    cond: { threat: ['>', 50] },
    text: 'Вы задели провод — на крыше взвыла сирена. Её слышно на весь район. И весь район идёт сюда.',
    left: { label: 'Бежать', fx: { endSortie: true, threat: 10 }, text: 'Вы уходите дворами, пока улицы заполняются шатунами.' },
    right: {
      label: 'Отключить',
      roll: {
        chance: 0.5, kind: 'craft',
        ok: { text: 'Рубильник, щелчок, тишина. Можно продолжать.', fx: { threat: -15 } },
        fail: { text: 'Искры и удар током. Сирена воет дальше.', fx: { health: -12, threat: 20 } },
      },
    },
  },
  {
    id: 's_police_barricade', deck: 'police', title: 'Баррикада', icon: 'Fence', tone: 'people',
    text: 'Вход забаррикадирован изнутри. Голос из окна: «Тут занято! У нас дробовик!»',
    left: {
      label: 'Переговоры',
      roll: {
        chance: 0.5, kind: 'social',
        ok: { text: 'Это двое подростков. Дробовика нет. Меняетесь новостями и патронами.', fx: { give: { ammo: 2 }, sanity: 6 } },
        fail: { text: 'Дробовик был. Дробь щиплет лицо.', fx: { health: -15, threat: 10 } },
      },
    },
    right: {
      label: 'Через окно',
      roll: {
        chance: 0.5, kind: 'stealth',
        ok: { text: 'Вы влезаете в архив с тыла. Никто не заметил.', fx: { loot: 'police' } },
        fail: { text: '«Вон он!» Приходится бежать.', fx: { threat: 20, health: -6 } },
      },
    },
  },
  {
    id: 's_police_lockers', deck: 'police', title: 'Шкафчики', icon: 'Box', tone: 'neutral',
    text: 'Раздевалка патрульных. Двадцать шкафчиков, каждый на замке. Хоть в одном что-то есть.',
    left: [
      { label: 'Вскрывать по одному', req: { has: { lockpick: 1 } }, fx: { loot: { table: 'police', n: 2 }, hours: 1 } },
      { label: 'Сбивать замки', fx: { loot: 'police', threat: 15 } },
    ],
    right: { label: 'Пропустить', fx: {} },
  },

  // =====================================================================
  // МЕТРО
  // =====================================================================
  {
    id: 's_metro_darkness', deck: 'metro', title: 'Тьма', icon: 'Flashlight', tone: 'danger',
    text: 'Фонарь мигает. Тьма вокруг густая, как нефть. Где-то капает вода, где-то дышат.',
    left: [
      { label: 'Сменить батарейки', req: { has: { batteries: 1 } }, fx: { take: { batteries: 1 }, sanity: 4, threat: -5 }, text: 'Луч снова уверенный. Тьма отступает на десять шагов.' },
      {
        label: 'Идти дальше',
        roll: {
          chance: 0.5, kind: 'luck',
          ok: { text: 'Фонарь оживает сам. Повезло.', fx: {} },
          fail: { text: 'Полная темнота. Вы падаете с платформы на рельсы.', fx: { health: -12, sanity: -8 } },
        },
      },
    ],
    right: { label: 'Вернуться', fx: { endSortie: true, sanity: -3 } },
  },
  {
    id: 's_metro_market', deck: 'metro', title: 'Рынок в туннеле', icon: 'Coins', tone: 'trade', weight: 2,
    text: 'На станции «Пролетарская» — свечи, прилавки из ящиков, гомон. Туннельщики торгуют всем.',
    left: [
      { label: 'Сменять украшения', req: { has: { jewelry: 1 } }, fx: { take: { jewelry: 1 }, give: { medkit: 1, ammo: 2 } }, text: 'Здесь блеск ещё что-то стоит.' },
      { label: 'Сменять сигареты', req: { has: { cigarettes: 2 } }, fx: { take: { cigarettes: 2 }, give: { canned: 2, water: 1 } } },
      { label: 'Поглазеть', fx: { sanity: 8 }, text: 'Музыка на расстроенной гитаре, запах жареных грибов. Здесь почти жизнь.' },
    ],
    right: [
      { label: 'Сдать металл', req: { has: { scrap: 3 } }, fx: { take: { scrap: 3 }, give: { batteries: 3 } } },
      { label: 'Купить слухи', req: { has: { canned: 1 } }, fx: { take: { canned: 1 }, give: { map: 1 } }, text: 'Старик-картограф продаёт карту области с пометками.' },
      { label: 'Уйти', fx: {} },
    ],
  },
  {
    id: 's_metro_flooded', deck: 'metro', title: 'Затопленный туннель', icon: 'Waves', tone: 'neutral',
    text: 'Чёрная вода по грудь. На той стороне — служебные помещения. Что-то шевелится под поверхностью.',
    left: [
      { label: 'Натянуть верёвку', req: { has: { rope: 1 } }, fx: { loot: { table: 'metro', n: 2 }, hours: 1 }, text: 'По верёвке, держа фонарь над головой. Склад на той стороне не тронут.' },
      {
        label: 'Вброд',
        roll: {
          chance: 0.5, kind: 'survival',
          ok: { text: 'Ледяная вода, скользкие шпалы. Но вы на той стороне.', fx: { loot: { table: 'metro', n: 2 }, health: -4 } },
          fail: { text: 'Что-то скользкое обвивает ногу. Порез и грязная вода.', fx: { health: -12, status: ['infection'] } },
        },
      },
    ],
    right: { label: 'Искать обход', fx: { hours: 2, threat: 5 } },
  },
  {
    id: 's_metro_rats', deck: 'metro', title: 'Крысиный поток', icon: 'Rat', tone: 'danger',
    text: 'Из туннеля нарастает шорох. Потом писк. Потом — живая серая река по рельсам.',
    left: [
      { label: 'Огонь!', req: { has: { molotov: 1 } }, fx: { take: { molotov: 1 }, threat: 10 }, text: 'Огненная полоса поперёк путей. Река раздваивается и течёт мимо.' },
      {
        label: 'Бежать',
        roll: {
          chance: 0.55, kind: 'survival',
          ok: { text: 'Вы взлетаете на служебный уступ. Поток проходит внизу.', fx: { sanity: -5 } },
          fail: { text: 'Укусы по ногам, по рукам. Вы отбиваетесь фонарём.', fx: { health: -14, status: ['infection'] } },
        },
      },
    ],
    right: { label: 'На платформу', fx: { hours: 1, sanity: -6 }, text: 'Вы стоите на скамейке, пока поток не схлынет. Кажется, целую вечность.' },
  },
  {
    id: 's_metro_train', deck: 'metro', title: 'Поезд с багажом', icon: 'TrainFront', tone: 'good', cooldown: 15,
    text: 'Состав встал в туннеле в день катастрофы. Чемоданы на полках. Пассажиры — на сиденьях.',
    left: { label: 'Обыскать вагоны', fx: { loot: { table: 'metro', n: 2 }, give: { jewelry: 1 }, hours: 2, sanity: -6, threat: 10 } },
    right: { label: 'Только первый', fx: { loot: 'metro' } },
  },
  {
    id: 's_metro_dwellers', deck: 'metro', title: 'Туннельщики', icon: 'Users', tone: 'people',
    text: 'Люди с бледной кожей и большими глазами. Живут без солнца. «Наверху — смерть. Оставайся».',
    left: {
      label: 'Разделить ужин',
      roll: {
        chance: 0.6, kind: 'social',
        ok: { text: 'Грибная похлёбка и рассказы про «верхних». Вас провожают до выхода с подарком.', fx: { food: 15, sanity: 8, give: { batteries: 2 } } },
        fail: { text: 'После ужина пропал нож. Гостеприимство тут своеобразное.', fx: { food: 10, take: { knife: 1, cigarettes: 2 } } },
      },
    },
    right: { label: 'Отказаться', fx: { sanity: -2 } },
  },
  {
    id: 's_metro_control', deck: 'metro', title: 'Диспетчерская', icon: 'Cpu', tone: 'neutral',
    text: 'Пульт управления станцией. Шкафы релейной, катушки, лампы. Мечта радиолюбителя.',
    left: [
      { label: 'Вскрыть шкафы', req: { has: { crowbar: 1 } }, fx: { give: { radio_parts: 1, electronics: 2 } } },
      {
        label: 'Ковыряться',
        roll: {
          chance: 0.5, kind: 'craft',
          ok: { text: 'Аккуратно отпаиваете катушку и кварц.', fx: { give: { radio_parts: 1 }, hours: 1 } },
          fail: { text: 'Только порезались о кромку шкафа.', fx: { health: -5, give: { electronics: 1 } } },
        },
      },
    ],
    right: { label: 'Мимо', fx: {} },
  },
  {
    id: 's_metro_voices', deck: 'metro', title: 'Голоса', icon: 'Ear', tone: 'mystic',
    text: 'Из боковой сбойки — шёпот. Он зовёт вас по имени. Голос похож на мамин.',
    left: {
      label: 'Пойти на голос',
      roll: {
        chance: 0.35, kind: 'luck',
        ok: { text: 'Это вентиляция и ветер. В сбойке — чей-то тайник.', fx: { loot: { table: 'rare', n: 1 }, sanity: -4 } },
        fail: { text: 'Там никого. Но голос продолжает звать — теперь уже изнутри головы.', fx: { sanity: -15 } },
      },
    },
    right: { label: 'Заткнуть уши', fx: { sanity: -5 } },
  },
  {
    id: 's_metro_nest', deck: 'metro', title: 'Гнездо', icon: 'Skull', tone: 'danger', weight: 2,
    cond: { threat: ['>', 50] },
    text: 'Станция-гнездо. Шатуны висят на поручнях, стоят у колонн. Спят. Ваш шум их будит.',
    left: [
      { label: 'Поджечь гнездо', req: { has: { molotov: 1 } }, fx: { take: { molotov: 1 }, loot: { table: 'metro', n: 2 }, threat: -20, sanity: -6 }, text: 'Огонь бежит по тряпью. Вой, дым, а потом — их вещи у ваших ног.' },
      {
        label: 'Пятиться',
        roll: {
          chance: 0.45, kind: 'stealth',
          ok: { text: 'Шаг за шагом в туннель. Никто не проснулся.', fx: { threat: -15 } },
          fail: { text: 'Один открывает глаза. Потом все.', fx: { health: -25, status: ['infection'], endSortie: true } },
        },
      },
    ],
    right: { label: 'Бежать наверх', fx: { endSortie: true, water: -8 } },
  },
  {
    id: 's_metro_light_mural', deck: 'metro', title: 'Фреска', icon: 'Sun', tone: 'mystic',
    cond: { flags: ['light_seen'] },
    text: 'На стене туннеля нарисовано солнце, встающее на востоке. Краска светится. Под ним — сотни ладоней.',
    left: { label: 'Приложить ладонь', fx: { flag: ['light_sign'], sanity: 10 }, text: 'Стена тёплая. Кто-то шепчет: «Иди».' },
    right: { label: 'Пройти мимо', fx: { sanity: -2 } },
  },

  // =====================================================================
  // ВОЕННАЯ БАЗА
  // =====================================================================
  {
    id: 's_military_turret', deck: 'military', title: 'Турель', icon: 'Radar', tone: 'danger', weight: 2,
    text: 'Автоматическая турель на вышке поворачивается с жужжанием. Красный глазок датчика.',
    left: [
      {
        label: 'Изучить сектор',
        req: { has: { binoculars: 1 } },
        roll: {
          chance: 0.8, kind: 'stealth',
          ok: { text: 'В бинокль видна мёртвая зона. Проходите тенью.', fx: { threat: -5 } },
          fail: { text: 'Сектор сместился. Очередь по пяткам.', fx: { health: -15, threat: 15 } },
        },
      },
      {
        label: 'Проползти',
        roll: {
          chance: 0.5, kind: 'stealth',
          ok: { text: 'Брюхом по грязи. Турель не заметила.', fx: {} },
          fail: { text: 'Очередь. Бетон крошится, пуля входит в бок.', fx: { health: -30, status: ['bleeding'], threat: 20 } },
        },
      },
    ],
    right: {
      label: 'Вскрыть блок',
      roll: {
        chance: 0.4, kind: 'craft', bonus: [{ companion: 'engineer', add: 0.15 }],
        ok: { text: 'Вы подбираетесь сзади и выдираете кабель. Турель стихает. Лента патронов — ваша.', fx: { give: { ammo: 6, electronics: 2 } } },
        fail: { text: 'Турель разворачивается раньше, чем вы успели.', fx: { health: -22, threat: 20 } },
      },
    },
  },
  {
    id: 's_military_gas', deck: 'military', title: 'Газовая зона', icon: 'CloudFog', tone: 'danger',
    text: 'Склад окутан зелёным туманом — сработала система защиты. Таблички: «Зарин. Без СИЗ не входить».',
    left: [
      { label: 'Надеть противогаз', req: { has: { gasmask: 1 } }, fx: { loot: { table: 'military', n: 2 }, hours: 1 }, text: 'Стекло запотевает, дыхание громкое. Внутри — ящики с пайками.' },
      {
        label: 'Пробежать',
        roll: {
          chance: 0.35, kind: 'luck',
          ok: { text: 'Глаза слезятся, но вы схватили ящик и выскочили.', fx: { loot: 'military', health: -6 } },
          fail: { text: 'Судороги, рвота, мир в зелёной дымке.', fx: { status: ['poison'], health: -25 } },
        },
      },
    ],
    right: { label: 'Обойти', fx: { hours: 2, threat: 5 } },
  },
  {
    id: 's_military_armory', deck: 'military', title: 'Арсенал', icon: 'Swords', tone: 'good', once: true, weight: 2,
    text: 'Арсенал вскрыт, но не до конца. На стойке — бронежилет. В ящике под пломбой — дробовик.',
    left: [
      { label: 'Взломать ящик', req: { has: { crowbar: 1 } }, fx: { give: { shotgun: 1, ammo: 4 }, threat: 15 }, text: 'Пломба летит, крышка скрипит. Дробовик в смазке, как с завода.' },
      {
        label: 'Подобрать ключ',
        roll: {
          chance: 0.45, kind: 'craft',
          ok: { text: 'Связка ключей с трупа прапорщика подошла. Дробовик ваш.', fx: { give: { shotgun: 1, ammo: 4 } } },
          fail: { text: 'Не подошёл ни один. Только время ушло.', fx: { hours: 2, loot: 'military', threat: 10 } },
        },
      },
    ],
    right: { label: 'Взять бронежилет', fx: { give: { armor: 1 } }, text: 'Тяжёлый, пахнет чужим потом. Он будет держать то, что убило бы вас.' },
  },
  {
    id: 's_military_comms', deck: 'military', title: 'Узел связи', icon: 'SatelliteDish', tone: 'neutral',
    text: 'Бункер связи. Стойки аппаратуры, военные радиостанции. Отсюда управляли половиной округа.',
    left: { label: 'Снять радиодетали', fx: { give: { radio_parts: 2 }, hours: 2, threat: 10 } },
    right: {
      label: 'Запустить станцию',
      roll: {
        chance: 0.4, kind: 'craft', bonus: [{ character: 'mechanic', add: 0.1 }],
        ok: { text: 'Индикаторы загораются. В журнале — частоты и позывные. Вы вырезаете блок целиком.', fx: { give: { radio_parts: 1, electronics: 2 }, sanity: 6 } },
        fail: { text: 'Хлопок, дым. Сгорело всё, что не успели снять.', fx: { give: { electronics: 1 }, threat: 10 } },
      },
    },
  },
  {
    id: 's_military_keycard_door', deck: 'military', title: 'Гермодверь', icon: 'Vault', tone: 'mystic',
    text: 'Бронированная дверь с картридером. Над ней — «Резерв командования». Индикатор горит красным.',
    left: [
      { label: 'Приложить карту', req: { has: { keycard: 1 } }, fx: { take: { keycard: 1 }, loot: { table: 'rare', n: 2 }, give: { mre: 3, medkit: 1 } }, text: 'Зелёный огонёк. Шипение гермозатвора. Резерв на чёрный день — он настал давно.' },
      {
        label: 'Взломать замок',
        roll: {
          chance: 0.3, kind: 'craft', bonus: [{ companion: 'engineer', add: 0.2 }],
          ok: { text: 'Замыкаете контакты — и дверь открывается.', fx: { loot: { table: 'rare', n: 2 }, give: { mre: 2 } } },
          fail: { text: 'Разряд отбрасывает к стене. Завыла тревога.', fx: { health: -15, threat: 25 } },
        },
      },
    ],
    right: { label: 'Искать карту', fx: { hours: 1, loot: 'military' }, text: 'Карты нет. Но в соседней караулке нашлось кое-что.' },
  },
  {
    id: 's_military_officer', deck: 'military', title: 'Тело офицера', icon: 'Skull', tone: 'neutral',
    cond: { lacks: ['keycard'] },
    text: 'Майор в противогазе сидит у стены. На груди — пластиковый пропуск. Рядом подозрительно чисто.',
    left: {
      label: 'Обыскать',
      roll: {
        chance: 0.65, kind: 'luck',
        ok: { text: 'Ключ-карта с гербом. И пачка сигарет «Космос». Спасибо, майор.', fx: { give: { keycard: 1, cigarettes: 1 } } },
        fail: { text: 'Растяжка под телом. Взрыв глушит и бросает на пол.', fx: { health: -25, status: ['bleeding'], threat: 20 } },
      },
    },
    right: [
      { label: 'Проверить растяжку', req: { has: { flashlight: 1 } }, fx: { give: { keycard: 1 }, hours: 1 }, text: 'Леска поблёскивает в луче. Вы аккуратно снимаете гранату и забираете карту.' },
      { label: 'Оставить', fx: {} },
    ],
  },
  {
    id: 's_military_bp_gasmask', deck: 'military', title: 'Класс ГО', icon: 'Biohazard', tone: 'neutral', weight: 2,
    cond: { notFlags: ['bp_gasmask'] },
    text: 'Учебный класс гражданской обороны. Плакаты, макеты, методичка «Изготовление СИЗ в полевых условиях».',
    left: { label: 'Забрать методичку', fx: { flag: ['bp_gasmask'] }, text: 'Ткань, уголь, химпоглотитель. Противогаз можно собрать самому.' },
    right: { label: 'Забрать фильтры', fx: { give: { chem: 2, cloth: 2 } } },
  },
  {
    id: 's_military_minefield', deck: 'military', title: 'Минное поле', icon: 'Bomb', tone: 'danger',
    text: 'Табличка «Мины» и короткий путь к складам. По полю — следы. И то, что осталось от тех, кто их оставил.',
    left: [
      { label: 'Сверить с картой', req: { has: { map: 1 } }, fx: { hours: 1, loot: 'military' }, text: 'На карте отмечен проход. Вы идёте по нему, не дыша.' },
      {
        label: 'След в след',
        roll: {
          chance: 0.6, kind: 'survival',
          ok: { text: 'Вы повторяете чужие шаги. И дошли.', fx: { loot: 'military' } },
          fail: { text: 'Хлопок под ногой. Сознание гаснет и возвращается.', fx: { health: -35, status: ['fracture'], endSortie: true } },
        },
      },
    ],
    right: {
      label: 'Напрямик бегом',
      roll: {
        chance: 0.35, kind: 'luck',
        ok: { text: 'Безумие. Но вы на той стороне, и сердце выпрыгивает.', fx: { loot: { table: 'military', n: 2 } } },
        fail: { text: 'Глупо.', fx: { death: 'Подорвались на мине, срезая путь.' } },
      },
    },
  },
  {
    id: 's_military_deserters', deck: 'military', title: 'Дезертиры', icon: 'Crosshair', tone: 'danger',
    text: 'Трое в форме без шевронов. Автоматы. «Это наша база. Плата за вход — всё, что несёшь».',
    left: { label: 'Заплатить', fx: { take: { ammo: 6, mre: 2, canned: 2 }, sanity: -6 }, text: 'Они забирают своё и машут: проходи. Солдаты остались солдатами — только без присяги.' },
    right: {
      label: 'Бой',
      roll: {
        chance: 0.4, kind: 'fight', bonus: [{ companion: 'soldier', add: 0.15 }],
        ok: { text: 'Короткая злая перестрелка. Их снаряжение — ваше.', fx: { loot: { table: 'military', n: 2 }, threat: 20, sanity: -5 } },
        fail: { text: 'Пуля в бедро. Вы отползаете за бетонный блок и уходите.', fx: { health: -30, status: ['bleeding'], endSortie: true } },
      },
    },
  },
  {
    id: 's_military_rations', deck: 'military', title: 'Склад пайков', icon: 'Package', tone: 'good',
    text: 'Ящики сухпайков до потолка. Половина вскрыта крысами, половина — целая. Рюкзак не резиновый.',
    left: { label: 'Набить рюкзак', fx: { give: { mre: 3 }, hours: 1, threat: 10 } },
    right: { label: 'Пайки и вода', fx: { give: { mre: 1, water: 2 } } },
  },
  {
    id: 's_military_lockdown', deck: 'military', title: 'Тревога на базе', icon: 'OctagonAlert', tone: 'danger', weight: 3,
    cond: { threat: ['>', 55] },
    text: '«Внимание. Нарушение периметра». Опускаются решётки, оживают турели. База просыпается.',
    left: { label: 'Бежать к пролому', fx: { health: -10, endSortie: true }, text: 'Вы вылетаете через пролом в заборе под визг пуль.' },
    right: {
      label: 'Затаиться',
      roll: {
        chance: 0.4, kind: 'stealth',
        ok: { text: 'Через час система сбрасывает тревогу. Можно работать.', fx: { threat: -30, hours: 2, sanity: -8 } },
        fail: { text: 'Датчик движения находит вас. Очередь.', fx: { health: -30, status: ['bleeding'], endSortie: true } },
      },
    },
  },

  // =====================================================================
  // ТЕЛЕВЫШКА (сюжет «Ковчег»)
  // =====================================================================
  {
    id: 's_tower_climb', deck: 'tower', title: 'Подъём', icon: 'RadioTower', tone: 'danger',
    text: 'Двести метров ржавых лестниц. Ветер свистит в растяжках. Земля уходит вниз.',
    left: [
      { label: 'Со страховкой', req: { has: { rope: 1 } }, fx: { hours: 2, water: -6, sanity: 4 }, text: 'Карабин, верёвка, пролёт. Ещё пролёт. Медленно, но надёжно.' },
      {
        label: 'Лезть без страховки',
        roll: {
          chance: 0.6, kind: 'survival',
          ok: { text: 'Руки дрожат, но держат. Вы выше всего, что осталось в мире.', fx: { sanity: 6, water: -6 } },
          fail: { text: 'Ступенька обламывается. Вы ловите поручень — но нога неестественно вывернута.', fx: { health: -20, status: ['fracture'] } },
        },
      },
    ],
    right: { label: 'Спуститься', fx: { endSortie: true, sanity: -4 }, text: 'Не сегодня. Вышка подождёт.' },
  },
  {
    id: 's_tower_antenna', deck: 'tower', title: 'Ретранслятор', icon: 'Antenna', tone: 'mystic', weight: 4,
    cond: { notFlags: ['ark_contact'] },
    text: 'Блок ретранслятора на верхней площадке. Кабель перебит, плата обуглена. Если починить — Ковчег услышит.',
    left: [
      { label: 'Починить', req: { has: { electronics: 1, tape: 1 } }, fx: { take: { electronics: 1, tape: 1 }, flag: ['ark_contact'], sanity: 15, endSortie: true }, text: 'Индикатор мигает зелёным. В наушнике — голос: «Ковчег на связи. Мы вас слышим». Вы плачете на ветру.' },
      {
        label: 'Собрать из деталей',
        req: { has: { radio_parts: 1 } },
        roll: {
          chance: 0.55, kind: 'craft', bonus: [{ companion: 'engineer', add: 0.2 }, { character: 'mechanic', add: 0.1 }],
          ok: { text: 'Самодельный блок встаёт на место. Сквозь треск: «…Ковчег… слышим… ждите координат». Получилось!', fx: { take: { radio_parts: 1 }, flag: ['ark_contact'], sanity: 15, endSortie: true } },
          fail: { text: 'Деталь сгорает с треском. Нужна электроника и изолента.', fx: { take: { radio_parts: 1 }, sanity: -6 } },
        },
      },
      { label: 'Нечем чинить', fx: { sanity: -6 }, text: 'Нужна электроника и изолента. Придётся вернуться.' },
    ],
    right: { label: 'Снять что есть', fx: { loot: 'industrial' } },
  },
  {
    id: 's_tower_wind', deck: 'tower', title: 'Ветер и птицы', icon: 'Bird', tone: 'nature',
    text: 'Порыв бьёт в спину. Вороны, что гнездятся на вышке, кружат и пикируют — вы у их гнёзд.',
    left: { label: 'Переждать порыв', fx: { hours: 2, health: -4, sanity: -4 } },
    right: {
      label: 'Отогнать ворон',
      roll: {
        chance: 0.6, kind: 'fight',
        ok: { text: 'Птицы отступают. В гнезде — яйца. Высоко живут, хорошо едят.', fx: { food: 10 } },
        fail: { text: 'Клюв рассекает бровь. Кровь заливает глаз на высоте ста метров.', fx: { health: -10, status: ['bleeding'], sanity: -5 } },
      },
    },
  },
  {
    id: 's_tower_hermit', deck: 'tower', title: 'Радист-отшельник', icon: 'Radio', tone: 'people', once: true,
    text: 'В будке у основания живёт старик в наушниках. «Ковчег? Слышал. Сам не дошёл — ноги не те».',
    left: [
      { label: 'Поделиться едой', req: { has: { canned: 1 } }, fx: { take: { canned: 1 }, give: { electronics: 1, tape: 1 }, sanity: 10 }, text: 'Он ест медленно, с достоинством. Отдаёт плату и катушку изоленты: «Для блока наверху».' },
      { label: 'Поговорить', fx: { give: { tape: 1 }, sanity: 8 }, text: 'Он показывает, где перебит кабель, и дарит изоленту. «Электронику найдёшь сам».' },
    ],
    right: { label: 'Не отвлекаться', fx: {} },
  },
];
