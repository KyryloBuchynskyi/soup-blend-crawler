// js/data.js — Єдина база даних Soup-Blend Crawler

export const GAME_CONSTANTS = {
  soulBase: {
    stats: { str: 3, dex: 3, con: 3, int: 3, wis: 3, cha: 3 },
    ac: 5,
    hp: 5,
    speed: 1
  },
  limits: {
    statMin: 3,
    statMax: 20,
    acMin: 5,
    acMax: 20,
    hpBaseMin: 5,       // мінімум до додавання кількості кісток
    speedMin: 1,
    speedPerLeg: 2,
    speedPerArm: 1,
    inventoryMin: 2,    // щоб навіть при Силі 3 (-4) скелет міг нести хоча б 1 предмет (або 0, якщо хочеш хардкор)
    shortRestsMax: 2
  }
};

// ==========================================
// 1. ДУШІ (ПЕРЕДІСТОРІЯ)
// ==========================================

export const SOULS = [
  {
    id: 1,
    name: "Безхатько",
    rarity: 1,
    onFightWin: { type: "currency", currency: "copper", dice: "1к4" },
    description: "Завжди знаходить дрібні гроші там, де їх немає (+1к4 мідних монет після кожного бою та перевага на обшук смітників/схованок)."
  },
  {
    id: 2,
    name: "Конюх",
    rarity: 1,
    description: "Підземні тварюки (щури, павуки, кажани) ставляться до нього нейтрально, поки він не атакує першим."
  },
  {
    id: 3,
    name: "Чумний кухар",
    rarity: 1,
    onFightWin: { type: "repair_bone", count: 1 },
    description: "Вміє виварювати кістковий клей із решток чудовиськ (після бою може полагодити 1 зламану кістку собі або союзнику)."
  },
  {
    id: 4,
    name: "Мисливець",
    rarity: 1,
    modifiers: { dex: 1 },
    description: "+1 до Спритності."
  },
  {
    id: 5,
    name: "Злодій",
    rarity: 1,
    description: "Кісткові пальці замінюють злодійські інструменти — може зламувати замки без відмичок і з бонусом +2."
  },
  {
    id: 6,
    name: "Податківець",
    rarity: 1,
    description: "Ціль №1 у бою — вороги в межах 3 метрів мають непереборне бажання атакувати саме його (отримують заваду на атаки по інших цілях)."
  },
  {
    id: 7,
    name: "Глашатай",
    rarity: 1,
    addAbility: 46,
    description: "Володіє фокусом Мала ілюзія."
  },
  {
    id: 8,
    name: "Норміс",
    rarity: 1,
    onCreate: { type: "full_normal_skeleton" },
    description: "Нудний, зате цілий — гарантовано стартує з повним базовим комплектом кісток без дефектів."
  },
  {
    id: 9,
    name: "Ботан",
    rarity: 1,
    modifiers: { int: 1 },
    description: "+1 до Інтелекту."
  },
  {
    id: 10,
    name: "Син маминої подруги",
    rarity: 3,
    condition: "no_defects",
    modifiers: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 },
    description: "+1 до всіх характеристик, поки на ньому немає жодної зламаної чи проклятої кістки (якщо є хоч один дефект — бонус зникає)."
  },
  {
    id: 11,
    name: "Змій Горинич",
    rarity: 2,
    onCreate: { type: "extra_neck_and_head" },
    description: "Стартує з додатковою шиєю та головою (має дві голови з самого початку)."
  },
  {
    id: 12,
    name: "Кощій",
    rarity: 1,
    onFightWin: { type: "random_bone", quality: "low", count: 1 },
    description: "Після кожного бою автоматично знаходить у купі решток 1 випадкову кістку низької якості."
  },
  {
    id: 13,
    name: "Великий маг, чиє ім'я всі забули",
    rarity: 2,
    addAbility: 1, // Поки ID 1, або прапорець ігнорування вимог класу для магії
    ignoreClassRequirementsFor: ["Чарівник"],
    description: "Може використовувати закляття мага незалежно від класу."
  },
  {
    id: 14,
    name: "Маніяк",
    rarity: 2,
    onKill: { damageBonus: 2, tempHp: 3, duration: "combat" },
    description: "Входить у раж — отримує +2 до шкоди та +3 тимчасових хіти до кінця бою за кожного добитого ним ворога."
  },
  {
    id: 15,
    name: "Невдалий алхімік",
    rarity: 1,
    onFightWin: { type: "random_potion", count: 1 },
    description: "Після кожного бою змішує з підручного мотлоху 1 випадкове (і часто дивне) зілля."
  },
  {
    id: 16,
    name: "Силач із цирку",
    rarity: 1,
    modifiers: { str: 1 },
    description: "+1 до Сили."
  },
  {
    id: 17,
    name: "Завсягдатай таверн",
    rarity: 1,
    modifiers: { con: 1 },
    description: "+1 до Статури (Тілобудови)."
  },
  {
    id: 18,
    name: "Ноунейм",
    rarity: 1,
    maxCharges: 1,
    resetOn: "short",
    description: "Великі амбіції без жодних талантів — 1 раз за короткий відпочинок може перекинути будь-який свій провалений кубик на чистому ентузіазмі."
  },
  {
    id: 19,
    name: "Король",
    rarity: 3,
    maxCharges: 1,
    resetOn: "short",
    description: "За ним усюди літає безтілесний привид-лакей. 1 раз за короткий відпочинок лакей може вселитися у слабкого ворога на 1 хід (рятівний кидок Мудрості цілі)."
  },
  {
    id: 20,
    name: "Бард",
    rarity: 1,
    modifiers: { cha: 1 },
    description: "+1 до Харизми."
  },
  {
    id: 21,
    name: "Вічно п'яний монах",
    rarity: 1,
    modifiers: { wis: 1 },
    description: "+1 до Мудрості."
  },
  {
    id: 22,
    name: "Чемпіон",
    rarity: 1,
    onCreate: { type: "random_weapon", count: 1 },
    description: "Стартує з +1 випадковою зброєю."
  }
];

// ==========================================
// 2. КІСТКИ ТА ТІЛОБУДОВА
// ==========================================

export const BONE_SOURCES = {
  emptyChance: 0,
  items: [
    { id: 1, name: "Гуманоїд", rarity: 1, modifiers: { cha: 1 } },
    { id: 2, name: "Звір (Жуйний)", rarity: 1, modifiers: { con: 1 } },
    { id: 3, name: "Звір (Хижак)", rarity: 1, modifiers: { str: 1 } },
    { id: 4, name: "Звір (Рептилія)", rarity: 1, modifiers: { dex: 1 } },
    { id: 5, name: "Звір (Птах)", rarity: 1, modifiers: { wis: 1 } },
    { id: 6, name: "Демон", rarity: 2, modifiers: { int: 1 } }
  ]
};

export const BONE_TYPES = {
  emptyChance: 0,
  items: [
    {
      id: 1,
      name: "Голова",
      rarity: 2,
      scaleSlotsWithSize: true,
      canAttachTo: ["neck"],
      baseSlots: {},
      modifiers: { int: 1, wis: 1 }
    },
    {
      id: 2,
      name: "Шия",
      rarity: 1,
      scaleSlotsWithSize: true,
      canAttachTo: ["torso"],
      baseSlots: { head: { base: 1, min: 1 } },
      modifiers: { wis: 1 }
    },
    {
      id: 3,
      name: "Торс",
      rarity: 2,
      scaleSlotsWithSize: true,
      canAttachTo: ["torsoTop", "pelvisTop"],
      whenAttachedTo: {
        torsoTop: { disableParentSlots: ["neck"] }
      },
      baseSlots: {
        neck: { base: 2, min: 1 },
        leftArm: { base: 2, min: 1 },
        rightArm: { base: 2, min: 1 },
        pelvis: { base: 2, min: 1 },
        torsoTop: { base: 2, min: 1 }
      },
      modifiers: { ac: 1 }
    },
    {
      id: 4,
      name: "Таз",
      rarity: 2,
      scaleSlotsWithSize: true,
      canAttachTo: ["torsoPelvis", "pelvisBottom"],
      whenAttachedTo: {
        pelvisBottom: { disableOwnSlots: ["torso"] }
      },
      baseSlots: {
        torso: { base: 1, min: 1 },
        leftLeg: { base: 1, min: 1 },
        rightLeg: { base: 1, min: 1 },
        pelvisBottom: { base: 1, min: 1 }
      },
      modifiers: { con: 1 }
    },
    {
      id: 5,
      name: "Ліва рука",
      side: "left",
      rarity: 1,
      scaleSlotsWithSize: true,
      canAttachTo: ["leftArm", "rightArm"],
      baseSlots: {},
      modifiers: { dex: 1 }
    },
    {
      id: 6,
      name: "Права рука",
      side: "right",
      rarity: 1,
      scaleSlotsWithSize: true,
      canAttachTo: ["leftArm", "rightArm"],
      baseSlots: {},
      modifiers: { dex: 1 }
    },
    {
      id: 7,
      name: "Ліва нога",
      side: "left",
      rarity: 1,
      scaleSlotsWithSize: true,
      canAttachTo: ["leftLeg", "rightLeg"],
      baseSlots: {},
      modifiers: { str: 1 }
    },
    {
      id: 8,
      name: "Права нога",
      side: "right",
      rarity: 1,
      scaleSlotsWithSize: true,
      canAttachTo: ["leftLeg", "rightLeg"],
      baseSlots: {},
      modifiers: { str: 1 }
    }
  ]
};

export const BONE_SIZES = {
  emptyChance: 0,
  items: [
    { id: 1, name: "Карликова", rank: 3, slotMod: -1, rarity: 2, lengthScale: 0.68, widthScale: 0.72, modifiers: { hpMax: -2 } },
    { id: 2, name: "Мала", rank: 2, slotMod: -1, rarity: 1, lengthScale: 0.84, widthScale: 0.86, modifiers: { hpMax: -1 } },
    { id: 3, name: "Звичайна", rank: 1, slotMod: 0, rarity: 1, lengthScale: 1.0, widthScale: 1.0, modifiers: {} },
    { id: 4, name: "Довга", rank: 4, slotMod: 1, rarity: 1, lengthScale: 1.32, widthScale: 0.94, modifiers: { hpMax: 1 } },
    { id: 5, name: "Широка", rank: 4, slotMod: 0, rarity: 1, lengthScale: 0.96, widthScale: 1.32, modifiers: { ac: 1 } },
    { id: 6, name: "Гігантська", rank: 5, slotMod: 1, rarity: 2, lengthScale: 1.35, widthScale: 1.35, modifiers: { hpMax: 1, ac: 1 } }
  ]
};

export const BONE_STATES = [
  { id: 1, name: "Пошкоджено", order: 1, losesTypeBonus: true, modifiers: {} },
  { id: 2, name: "Нормальна", order: 2, losesTypeBonus: false, modifiers: {} },
  { id: 3, name: "Новенька", order: 3, losesTypeBonus: false, modifiers: { hpMax: 5 } }
];

export const BONE_SETS = [
  {
    id: 1,
    name: "Стильна збірка (3+ одн. джерела)",
    description: "3 або більше кісток одного джерела додають +1 до Харизми.",
    rule: { type: "same_source", minCount: 3 },
    modifiers: { cha: 1 }
  },
  {
    id: 2,
    name: "Монолітний стиль (6+ одн. джерела)",
    description: "6 або більше кісток одного джерела додають +2 до Харизми (замість +1).",
    rule: { type: "same_source", minCount: 6 },
    replacesSetId: 1,
    modifiers: { cha: 2 }
  },
  {
    id: 3,
    name: "Асиметрія захисника",
    description: "Усі ліві кінцівки одного розміру, праві — іншого, але однакового між собою.",
    rule: { type: "limb_asymmetry", minLeft: 1, minRight: 1 },
    modifiers: { ac: 1, hpMax: 10 }
  },
  {
    id: 4,
    name: "Пірамідон",
    description: "Голови та шиї менші за таз, а таз менший за ноги.",
    rule: {
      type: "size_hierarchy",
      order: [
        { boneTypeIds: [1, 2], requireAtLeastOne: true }, // Голова (1), Шия (2)
        { boneTypeIds: [4], requireAtLeastOne: true },    // Таз (4)
        { boneTypeIds: [6], requireAtLeastOne: true }     // Нога (6)
      ]
    },
    modifiers: { str: 2, speed: 2 }
  }
];

// ==========================================
// 3. КЛАСИ СКЕЛЕТІВ
// ==========================================

export const CLASSES = [
  { id: 1, name: "Бард", primaryStat: "cha", addAbilities: [2] },                  // Бардівське натхнення
  { id: 2, name: "Воїн", primaryStat: "str", addAbilities: [62] },                  // Друге дихання
  { id: 3, name: "Варвар", primaryStat: "con", addAbilities: [65] },                // Лють
  { id: 4, name: "Жрець (Диякон скверни)", primaryStat: "wis", addAbilities: [3] },// Лікування ран
  { id: 5, name: "Монах (Культист)", primaryStat: "wis", addAbilities: [43] },      // Кістковий кулак
  { id: 6, name: "Паладин (Зречений)", primaryStat: "cha", addAbilities: [4] },    // Дотик рук
  { id: 7, name: "Слідопит", primaryStat: "wis", addAbilities: [39] },              // Чуття ворогів
  { id: 8, name: "Вор", primaryStat: "dex", addAbilities: [5] },                   // Прихована атака
  { id: 9, name: "Чаклун", primaryStat: "cha", addAbilities: [6] },                // Містичний заряд
  { id: 10, name: "Чарівник", primaryStat: "int", addAbilities: [7] },            // Вогняний заряд
  { id: 11, name: "Чародій", primaryStat: "cha", addAbilities: [8] },             // Морозний промінь
  { id: 12, name: "Друїд", primaryStat: "wis", addAbilities: [9] }                // Отруйні бризки
];

// ==========================================
// 4. ЗБРОЯ (ШАРИ ГЕНЕРАТОРА)
// ==========================================

export const WEAPON_TYPES = {
  emptyChance: 0,
  items: [
    { id: 1, name: "Кинжал", hands: 1, dice: "1к4", thrown: true, thrownOnly: false, rarity: 1 },
    { id: 2, name: "Довбня", hands: 1, dice: "1к6", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 3, name: "Молот", hands: 1, dice: "1к6", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 4, name: "Кувалда", hands: 2, dice: "1к8", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 5, name: "Меч", hands: 1, dice: "1к6", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 6, name: "Дворучний меч", hands: 2, dice: "1к10", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 7, name: "Спис", hands: 1, dice: "1к6", thrown: true, thrownOnly: false, rarity: 1 },
    { id: 8, name: "Довгий спис", hands: 2, dice: "1к8", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 9, name: "Послід гуля", hands: 1, dice: "1к6", thrown: true, thrownOnly: true, rarity: 1 },
    { id: 10, name: "Стовбур ковбаси", hands: 1, dice: "1к6", thrown: true, thrownOnly: false, rarity: 1 },
    { id: 11, name: "Кіт у мішку", hands: 1, dice: "1к10", thrown: true, thrownOnly: false, rarity: 2 },
    { id: 12, name: "Крис на палиці", hands: 1, dice: "1к6", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 13, name: "Вантуз на ланцюгу", hands: 2, dice: "1к8", thrown: true, thrownOnly: false, rarity: 2 },
    { id: 14, name: "Скручений мокрий рушник", hands: 1, dice: "1к6", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 15, name: "Надувний молоток", hands: 1, dice: "1к4", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 16, name: "Ескалібур", hands: 2, dice: "1к12", thrown: false, thrownOnly: false, rarity: 3 },
    { id: 17, name: "Рулька", hands: 1, dice: "1к6", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 18, name: "Чарівна паличка", hands: 1, dice: "1к4", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 19, name: "Посох мага", hands: 2, dice: "1к8", thrown: false, thrownOnly: false, rarity: 1 },
    { id: 20, name: "Тапок", hands: 1, dice: "1к4", thrown: true, thrownOnly: false, rarity: 1 },
    { id: 21, name: "Мухобойка", hands: 1, dice: "1к4", thrown: true, thrownOnly: false, rarity: 1 },
    { id: 22, name: "Кут тумбочки", hands: 2, dice: "1к10", thrown: false, thrownOnly: false, rarity: 2 },
    { id: 23, name: "Чарівний жезл", hands: 1, dice: "1к4", thrown: false, thrownOnly: false, rarity: 2 }
  ]
};

export const WEAPON_QUALITIES = {
  emptyChance: 0.4,
  items: [
    { id: 1, name: "Зламаний", rarity: 1, modifiers: { damage: -2 } },
    { id: 2, name: "Тріснутий", rarity: 1, modifiers: { damage: -1 } },
    { id: 3, name: "Відшліфований", rarity: 2, modifiers: { damage: 1 } },
    { id: 4, name: "Легендарний", rarity: 3, modifiers: { damage: 2 } }
  ]
};

export const WEAPON_EXTRA_MODS = {
  emptyChance: 0.4,
  items: [
    { id: 1, name: "Кривий", rarity: 1, effect: "25% шанс завдати шкоди власнику замість цілі." },
    { id: 2, name: "Кривавий", rarity: 2, effect: "+1 відновлення здоров’я при влучанні." },
    { id: 3, name: "Важкий", rarity: 1, extraHands: 1, effect: "Займає додаткову руку." },
    { id: 4, name: "Злопам’ятний", rarity: 2, effect: "+1 шкоди, якщо власника атакували в цьому ході." }
  ]
};

export const STAT_AFFIXES = {
  emptyChance: 0.5,
  items: [
    { id: 1, name: "Сили", rarity: 1, modifiers: { str: 1 } },
    { id: 2, name: "Спритності", rarity: 1, modifiers: { dex: 1 } },
    { id: 3, name: "Статури", rarity: 1, modifiers: { con: 1 } },
    { id: 4, name: "Інтелекту", rarity: 1, modifiers: { int: 1 } },
    { id: 5, name: "Мудрості", rarity: 1, modifiers: { wis: 1 } },
    { id: 6, name: "Харизми", rarity: 1, modifiers: { cha: 1 } }
  ]
};

export const ELEMENT_AFFIXES = {
  emptyChance: 0.5,
  items: [
    { id: 1, name: "Соплей", damageType: "Отрута", rarity: 1, modifiers: { damage: 1 } },
    { id: 2, name: "Пекла", damageType: "Вогонь", rarity: 1, modifiers: { damage: 1 } },
    { id: 3, name: "Білих ходаків", damageType: "Холод", rarity: 1, modifiers: { damage: 1 } },
    { id: 4, name: "Твоєї мамки", damageType: "Психічна", rarity: 2, modifiers: { damage: 1 } }
  ]
};

// ==========================================
// 5. ОБЛАДУНКИ (ШАРИ ГЕНЕРАТОРА)
// ==========================================

export const ARMOR_TYPES = {
  emptyChance: 0,
  items: [
    { id: 1, name: "Наруч", equipSlot: "arm_armor", handsRequired: 0, rarity: 1, modifiers: {} },
    { id: 2, name: "Браслет", equipSlot: "arm_armor", handsRequired: 0, rarity: 1, modifiers: {} },
    { id: 3, name: "Щит", equipSlot: "hand", handsRequired: 1, rarity: 1, modifiers: { ac: 1 } },
    { id: 4, name: "Шолом", equipSlot: "head_armor", handsRequired: 0, rarity: 1, modifiers: {} },
    { id: 5, name: "Чепчик", equipSlot: "head_armor", handsRequired: 0, rarity: 1, modifiers: {} },
    { id: 6, name: "Казан", equipSlot: "head_armor", handsRequired: 0, rarity: 1, modifiers: {} },
    { id: 7, name: "Нагрудник", equipSlot: "torso_armor", handsRequired: 0, rarity: 1, modifiers: {} },
    { id: 8, name: "Халат", equipSlot: "torso_armor", handsRequired: 0, rarity: 1, modifiers: {} },
    { id: 9, name: "Обладунок", equipSlot: "torso_armor", handsRequired: 0, rarity: 1, modifiers: {} },
    { id: 10, name: "Гульфік", equipSlot: "pelvis_armor", handsRequired: 0, rarity: 1, modifiers: {} },
    { id: 11, name: "Шарф", equipSlot: "pelvis_armor", handsRequired: 0, rarity: 1, modifiers: {} },
    { id: 12, name: "Кілт", equipSlot: "pelvis_armor", handsRequired: 0, rarity: 1, modifiers: {} }
  ]
};

export const ARMOR_MATERIALS = {
  emptyChance: 0,
  items: [
    { id: 1, name: "Зітканий", rarity: 1, modifiers: {} },
    { id: 2, name: "Шкіряний", rarity: 1, modifiers: { hpMax: 1 } },
    { id: 3, name: "Залізний", rarity: 1, modifiers: { ac: 1 } },
    { id: 4, name: "Кольчужний", rarity: 1, modifiers: { hpMax: 2 } },
    { id: 5, name: "Мітриловий", rarity: 3, modifiers: { hpMax: 1, ac: 1 } },
    { id: 6, name: "Дерев’яний", rarity: 1, modifiers: { hpMax: 1, speed: -1 } },
    { id: 7, name: "Кістяний", rarity: 2, modifiers: { damage: 1, hpMax: -1 } }
  ]
};

export const ARMOR_QUALITIES = {
  emptyChance: 0.4,
  items: [
    { id: 1, name: "Зламаний", rarity: 1, modifiers: { hpMax: -1, ac: -1 } },
    { id: 2, name: "Дірявий", rarity: 1, modifiers: { hpMax: -2 } },
    { id: 3, name: "Іржавий", rarity: 1, modifiers: { ac: -1 } },
    { id: 4, name: "Новенький", rarity: 2, modifiers: { hpMax: 1 } },
    { id: 5, name: "Легендарний", rarity: 3, modifiers: { hpMax: 2 } }
  ]
};

export const ARMOR_ENGRAVINGS = {
  emptyChance: 0.4,
  items: [
    { id: 1, name: "З гравіюванням кавелдиків", rarity: 1, modifiers: { cha: -1 } },
    { id: 2, name: "З розписом рідини по снігу", rarity: 1, modifiers: { con: -1 } },
    { id: 3, name: "З незрозумілими рунами", rarity: 1, modifiers: { int: -1 } },
    { id: 4, name: "З портретом другана", rarity: 2, modifiers: { str: 1 } },
    { id: 5, name: "З хрестом мученика", rarity: 1, modifiers: { wis: -1 } },
    { id: 6, name: "З сердечком", rarity: 2, modifiers: { hpMax: 1 } }
  ]
};

// ==========================================
// 6. ЗІЛЛЯ (НЕВІДОМІ ДО ВИКОРИСТАННЯ)
// ==========================================

export const POTIONS = [
  { id: 1, name: "Кісткова пудра", rarity: 1, effect: "Відновлює 1к4 ХП." },
  { id: 2, name: "Кістковий клей", rarity: 1, effect: "Відновлює 1к6 ХП." },
  { id: 3, name: "Клей момент", rarity: 2, effect: "Відновлює 2к6 ХП." },
  { id: 4, name: "Кров Володаря", rarity: 2, effect: "Накладає ефект Благословіння." },
  { id: 5, name: "Бабціни казки", rarity: 2, effect: "Сон на 3 ходи. Відновлення ХП як після довгого відпочинку." },
  { id: 6, name: "Згадка про минуле життя", rarity: 1, effect: "1к4 урону по собі." },
  { id: 7, name: "Політ фантазії", rarity: 1, effect: "Пропуск 1 ходу." },
  { id: 8, name: "Паніка", rarity: 1, effect: "Пересування на всю ходу що залишилась у випадковому напрямку і додатковий удар по найближчій істоті (не витрачає основну атаку)." },
  { id: 9, name: "Чорне, міцне, 40 градусів", rarity: 2, effect: "1к12 шкоди в конусі 2 м завдовжки і 3 клітки завширшки перед собою." },
  { id: 10, name: "Боб", rarity: 1, effect: "Усі в радіусі 1 м роблять крок від гравця." },
  { id: 11, name: "Де він?", rarity: 2, effect: "Робить невидимим на 1 хід." },
  { id: 12, name: "Де всі?", rarity: 3, effect: "Робить невидимими всіх на 1 хід." }
];

// ==========================================
// 7. ДОДАТОК 1: ЗАКЛЯТТЯ ТА ВЛАСТИВОСТІ КЛАСІВ
// ==========================================

export const APPENDIX_ABILITIES = {
  emptyChance: 0.7, // Ймовірність, що предмет випаде БЕЗ магічного/класового присмаку
  items: [
    {
      id: 1,
      name: "Вогняна куля",
      genitive: "Вогняної кулі",          // Родовий відмінок ("із присмаком Вогняної кулі")
      defenseOrCheck: "Кидок порятунку Спритності",
      impact: "8к6",
      damageType: "Вогонь",
      description: "Випускає вогняний згусток, який вибухає в обраній точці в радіусі 4 м (половина шкоди при успішному кидку порятунку) та підпалює незакріплені горючі предмети.",
      classIds: [10,11],
      type: "Магія",                      // "Магія" | "Властивість класу" | "Фокус" | "Пасивна"
      charges: 1,                         // Кількість зарядів за 1 джерело (0 — без зарядів)
      resetOn: "long",                    // "long" | "short" | "none"
      rarity: 1
    },
    {
      id: 2,
      name: "Бардівське натхнення",
      genitive: "Бардівського натхнення",
      defenseOrCheck: "Гарантоване попадання",
      impact: "1к6",
      damageType: "Без шкоди",
      description: "Бонусною дією ви надихаєте іншу істоту в межах 12 м, яка може вас чути; протягом наступних 10 хвилин вона може один раз кинути кістку Бардівського натхнення 1к6 і додати результат до однієї перевірки характеристики, кидка атаки або кидка порятунку після того, як побачить результат кидка к20, але до оголошення результату Майстром.",
      classIds: [1],
      type: "Властивість класу",
      charges: 1,
      chargesFormula: "max(1, chaMod)",
      resetOn: "long",
      rarity: 1
    },
    {
      id: 3,
      name: "Лікування ран",
      genitive: "Лікування ран",
      defenseOrCheck: "Гарантоване попадання",
      impact: "1к8 + мод. базової характеристики",
      damageType: "Без шкоди",
      description: "Ви торкаєтеся істоти, і вона відновлює кількість хітів, що дорівнює 1к8 + ваш модифікатор базової характеристики заклять.",
      classIds: [1, 4, 6, 7, 12], // Бард, Жрець, Паладин, Слідопит, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 4,
      name: "Накладання рук",
      genitive: "Накладання рук",
      defenseOrCheck: "Гарантоване попадання",
      impact: "До 10 ХП із запасу (або 5 ХП за зняття хвороби/отрути)",
      damageType: "Без шкоди",
      description: "Ваше благословенне торкання може зцілювати рани; у вас є запас цілющої сили на 10 хітів (відновлюється після тривалого відпочинку) — дією ви торкаєтеся істоти і витрачаєте будь-яку кількість очок із запасу для її лікування, або витрачаєте 5 очок, щоб вилікувати одну хворобу чи нейтралізувати одну отруту. Не діє на невмерлих та конструктів (окрім скелетів партії).",
      classIds: [6], // Паладин
      type: "Властивість класу",
      charges: 10, // Пул очок зцілення
      resetOn: "long",
      rarity: 1
    },
    {
      id: 5,
      name: "Підступна атака",
      genitive: "Підступної атаки",
      defenseOrCheck: "Атака фехтувальною або далекобійною зброєю",
      impact: "1к6",
      damageType: "Колюча або рубальна",
      description: "Один раз за хід ви можете завдати додаткових 1к6 шкоди одній істоті, по якій влучили атакою фехтувальною або далекобійною зброєю, якщо маєте перевагу на кидок атаки; перевага не потрібна, якщо інший ворог цілі знаходиться в межах 1 м від неї, він дієздатний, а ви не маєте завади.",
      classIds: [8], // Вор (Плут)
      type: "Пасивна властивість",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 6,
      name: "Містичний заряд",
      genitive: "Містичного заряду",
      defenseOrCheck: "Атака закляттям",
      impact: "1к10",
      damageType: "Силова",
      description: "Промінь потріскуючої енергії спрямовується до істоти в межах 24 м; зробіть далекобійну атаку закляттям по цілі — при влучанні ціль отримує 1к10 шкоди силовим полем.",
      classIds: [9], // Чаклун
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 7,
      name: "Вогняна стріла",
      genitive: "Вогняної стріли",
      defenseOrCheck: "Атака закляттям",
      impact: "1к10",
      damageType: "Вогонь",
      description: "Ви кидаєте згусток вогню в істоту або предмет у межах 24 м; зробіть далекобійну атаку закляттям по цілі — при влучанні ціль отримує 1к10 шкоди вогнем, а займистий предмет, в який влучило це закляття, спалахує, якщо його ніхто не несе і не носить на собі.",
      classIds: [10, 11], // Чарівник, Чародій
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 8,
      name: "Морозний промінь",
      genitive: "Морозного променя",
      defenseOrCheck: "Атака закляттям",
      impact: "1к8",
      damageType: "Холод",
      description: "Холодний синьо-білий промінь світла спрямовується до істоти в межах 12 м; зробіть далекобійну атаку закляттям по цілі — при влучанні вона отримує 1к8 шкоди холодом, а її швидкість зменшується на 2 м до початку вашого наступного ходу.",
      classIds: [10, 11], // Чарівник, Чародій
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 9,
      name: "Отруйні бризки",
      genitive: "Отруйних бризок",
      defenseOrCheck: "Кидок порятунку Статури",
      impact: "1к12",
      damageType: "Отрута",
      description: "Ви простягаєте руку до істоти, яку бачите в межах 2 м, і випускаєте хмару отруйного газу зі своєї долоні; істота повинна досягти успіху в кидку порятунку Статури, інакше вона отримає 1к12 шкоди отрутою.",
      classIds: [9, 10, 11, 12], // Чаклун, Чарівник, Чародій, Друїд
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 10,
      name: "Ланцюгова блискавка",
      genitive: "Ланцюгової блискавки",
      defenseOrCheck: "Кидок порятунку Спритності",
      impact: "10к8",
      damageType: "Блискавка",
      description: "Випускає розряд електрики в одну ціль, після чого від неї відскакують до трьох вторинних розрядів у інші цілі в межах 6 м (половина шкоди при успішному кидку порятунку).",
      classIds: [10, 11], // Чарівник, Чародій
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 11,
      name: "Крижаний спис",
      genitive: "Крижаного списа",
      defenseOrCheck: "Кидок порятунку Спритності",
      impact: "3к8",
      damageType: "Холод",
      description: "Випускає спис із льоду в одну істоту; при провалі кидка порятунку ціль отримує шкоду та падає ниць.",
      classIds: [10, 11, 12], // Чарівник, Чародій, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 12,
      name: "Магічна стріла",
      genitive: "Магічної стріли",
      defenseOrCheck: "Гарантоване попадання",
      impact: "3к4 + 3 (по 1к4 + 1 за кожну з 3 стріл)",
      damageType: "Силова",
      description: "Створює три світні магічні дротики, які автоматично влучають в обрані цілі в межах 24 м без кидків атаки чи порятунку.",
      classIds: [10, 11], // Чарівник, Чародій
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 13,
      name: "Перетворення",
      genitive: "Перетворення",
      defenseOrCheck: "Кидок порятунку Мудрості",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Перетворює істоту на обраного звіра (наприклад, вівцю) на 1 годину; ціль замінює свої параметри та хіти на параметри звіра, а при втраті всіх хітів форми повертається до звичайного вигляду.",
      classIds: [1, 10, 11, 12], // Бард, Чарівник, Чародій, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 14,
      name: "Кільце морозу",
      genitive: "Кільця морозу",
      defenseOrCheck: "Кидок порятунку Статури",
      impact: "10к6",
      damageType: "Холод",
      description: "Випускає хвилю крижаного повітря в конусі 12 м; істоти отримують шкоду (половину при успіху), а вбиті цим закляттям перетворюються на крижані статуї, доки не розтануть.",
      classIds: [10, 11, 12], // Чарівник, Чародій, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 15,
      name: "Телепортація",
      genitive: "Телепортації",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Миттєво переносить вас та до восьми згодних істот у межах 2 м до обраного місця призначення, яке відоме вам на тому ж плані існування (точність прибуття залежить від того, наскільки добре ви знаєте це місце).",
      classIds: [1, 10, 11], // Бард, Чарівник, Чародій
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 16,
      name: "Щит",
      genitive: "Щита",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Реакцією при влучанні по вас або націленні закляття «Магічна стріла» створює невидимий бар'єр, який додає +5 до Класу Броні до початку вашого наступного ходу та повністю блокує шкоду від «Магічної стріли».",
      classIds: [10, 11], // Чарівник, Чародій
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 17,
      name: "Дзеркальне відображення",
      genitive: "Дзеркального відображення",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Створює три ілюзорні копії вас самих, які рухаються разом із вами та повторюють ваші дії, змушуючи ворогів при атаці випадковим чином бити по двійниках замість вас, доки копії не будуть знищені.",
      classIds: [1, 9, 10, 11], // Бард, Чаклун, Чарівник, Чародій
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 18,
      name: "Сон",
      genitive: "Сну",
      defenseOrCheck: "Гарантоване попадання",
      impact: "5к8 (загальний пул хітів цілей)",
      damageType: "Без шкоди",
      description: "Занурює істот у магічний сон у радіусі 4 м від обраної точки, починаючи з тих, у кого найменше поточних хітів, доки не вичерпається викинутий запас очок (діє 1 хвилину або до отримання шкоди чи пробудження).",
      classIds: [1, 10, 11], // Бард, Чарівник, Чародій
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 19,
      name: "Настанова",
      genitive: "Настанови",
      defenseOrCheck: "Гарантоване попадання",
      impact: "1к4 (бонус до перевірки навички)",
      damageType: "Без шкоди",
      description: "Ви торкаєтеся згодної істоти, і один раз до завершення закляття ціль може кинути 1к4 та додати результат до однієї перевірки характеристики за власним вибором.",
      classIds: [4, 12], // Жрець, Друїд
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 20,
      name: "Дзвін за померлими",
      genitive: "Дзвону за померлими",
      defenseOrCheck: "Кидок порятунку Мудрості",
      impact: "1к8 (або 1к12, якщо у цілі неповні хіти)",
      damageType: "Некротична",
      description: "Ви вказуєте на одну істоту в межах 12 м, і повітря навколо неї наповнюється скорботним дзвоном; при провалі кидка порятунку ціль отримує шкоду некротичною енергією (кубик збільшується з к8 до к12, якщо ціль уже поранена).",
      classIds: [4, 9, 10], // Жрець, Чаклун, Чарівник
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 21,
      name: "Священне полум'я",
      genitive: "Священного полум'я",
      defenseOrCheck: "Кидок порятунку Спритності",
      impact: "1к8",
      damageType: "Промениста",
      description: "Сяйво, подібне до полум'я, сходить на істоту в межах 12 м; ціль не отримує жодних бонусів від укриття для цього кидка порятунку.",
      classIds: [4], // Жрець
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 22,
      name: "Лікувальне слово",
      genitive: "Лікувального слова",
      defenseOrCheck: "Гарантоване попадання",
      impact: "1к4 + мод. базової характеристики",
      damageType: "Без шкоди",
      description: "Бонусною дією ви відновлюєте хіти видимій істоті в межах 12 м; закляття не діє на нежить і конструктів (окрім скелетів партії).",
      classIds: [1, 4, 12], // Бард, Жрець, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 23,
      name: "Благословення",
      genitive: "Благословення",
      defenseOrCheck: "Гарантоване попадання",
      impact: "1к4 (бонус до кидків атаки та порятунку)",
      damageType: "Без шкоди",
      description: "Ви благословляєте до трьох істот на ваш вибір у межах 6 м; поки діє закляття, щоразу, коли ціль робить кидок атаки або кидок порятунку, вона може кинути 1к4 і додати результат до загального кидка.",
      classIds: [4, 6], // Жрець, Паладин
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 24,
      name: "Направляючий промінь",
      genitive: "Направляючого променя",
      defenseOrCheck: "Атака закляттям",
      impact: "4к6",
      damageType: "Промениста",
      description: "Спалах світла летить до обраної істоти в межах 24 м; при влучанні ціль отримує шкоду та починає світитися тьмяним світлом до кінця вашого наступного ходу, завдяки чому наступний кидок атаки по ній здійснюється з перевагою.",
      classIds: [4], // Жрець
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 25,
      name: "Духовна зброя",
      genitive: "Духовної зброї",
      defenseOrCheck: "Атака закляттям",
      impact: "1к8 + мод. базової характеристики",
      damageType: "Силова",
      description: "Бонусною дією створює примарну зброю в межах 12 м на 1 хвилину (без концентрації), яка одразу атакує ворога поруч і може переміщуватися на 4 м та атакувати знову вашою бонусною дією у наступних ходах.",
      classIds: [4], // Жрець
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 26,
      name: "Відродження",
      genitive: "Відродження",
      defenseOrCheck: "Гарантоване попадання",
      impact: "1 (відновлює до 1 хіта)",
      damageType: "Без шкоди",
      description: "Ви торкаєтеся істоти, яка померла не більше хвилини тому; істота повертається до життя з 1 хітом (не діє на істот, померлих від старості, і не відновлює втрачені частини тіла).",
      classIds: [4, 6, 7, 12], // Жрець, Паладин, Слідопит, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 27,
      name: "Захист від смерті",
      genitive: "Захисту від смерті",
      defenseOrCheck: "Гарантоване попадання",
      impact: "1 (залишає з 1 хітом замість падіння до 0)",
      damageType: "Без шкоди",
      description: "Ви торкаєтеся згодної істоти, надаючи їй захист на 8 годин (без концентрації); коли хіти цілі вперше впадуть до 0 внаслідок отриманої шкоди, вони натомість опускаються до 1, і закляття завершується (також скасовує ефект миттєвої смерті без шкоди).",
      classIds: [4, 6], // Жрець, Паладин
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 28,
      name: "Терновий батіг",
      genitive: "Тернового батога",
      defenseOrCheck: "Атака закляттям",
      impact: "1к6",
      damageType: "Колюча",
      description: "Ви створюєте довгий стебель, вкритий шипами, який б'є по істоті в межах 6 м; при влучанні ціль отримує шкоду, а якщо її розмір Великий або менше, ви можете притягнути її до себе на відстань до 2 м.",
      classIds: [12], // Друїд
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 29,
      name: "Палиця-шукалка",
      genitive: "Палиці-шукалки",
      defenseOrCheck: "Атака зброєю (ближній бій з базовою характеристикою)",
      impact: "1к8 + мод. базової характеристики",
      damageType: "Дробильна",
      description: "Бонусною дією наділяє деревину довбні або посоха силою природи на 1 хвилину; зброя стає магічною, використовує вашу базову характеристику замість Сили для кидків атаки та шкоди, а кубик шкоди змінюється на к8.",
      classIds: [12], // Друїд
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 30,
      name: "Обплутування",
      genitive: "Обплутування",
      defenseOrCheck: "Кидок порятунку Сили",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Викликає чіпкі бур'яни та лози у квадраті 4 м, перетворюючи зону на важкопрохідну місцевість на 1 хвилину; істоти в зоні на момент створення повинні пройти кидок порятунку Сили, інакше стають обплутаними (можуть витратити дію на перевірку Сили проти Складності заклять, щоб звільнитися).",
      classIds: [7, 12], // Слідопит, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 31,
      name: "Шипастий наріст",
      genitive: "Шипастого наросту",
      defenseOrCheck: "Гарантоване попадання",
      impact: "2к4 (за кожен 1 м переміщення в зоні)",
      damageType: "Колюча",
      description: "На 10 хвилин перетворює землю в радіусі 4 м на важкопрохідну місцевість, вкриту гострими шипами; будь-яка істота, що входить у зону або переміщається в ній, отримує шкоду за кожен 1 м руху (шипи замасковані й вимагають перевірки Мудрості/Уваги, щоб їх помітити).",
      classIds: [7, 12], // Слідопит, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 32,
      name: "Безслідне пересування",
      genitive: "Безслідного пересування",
      defenseOrCheck: "Гарантоване попадання",
      impact: "+10 (бонус до перевірок Спритності / Скритності)",
      damageType: "Без шкоди",
      description: "Випромінює ауру тіней і тиші у радіусі 6 м на 1 годину; кожна обрана вами істота в цій зоні отримує бонус +10 до перевірок Спритності (Скритність) і не може бути вистежена без застосування магії (істоти також не залишають за собою слідів).",
      classIds: [7, 12], // Слідопит, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 33,
      name: "Місячний промінь",
      genitive: "Місячного променя",
      defenseOrCheck: "Кидок порятунку Статури",
      impact: "2к10",
      damageType: "Промениста",
      description: "Створює сріблястий стовп світла радіусом 1 м і висотою 8 м на 1 хвилину; істота отримує шкоду (половину при успіху) при вході в зону вперше за хід або на початку свого ходу в ній (перевертні роблять кидок із завадою і при провалі повертаються до справжньої форми), а дією ви можете переміщати промінь на 12 м.",
      classIds: [12], // Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 34,
      name: "Мітка мисливця",
      genitive: "Мітки мисливця",
      defenseOrCheck: "Гарантоване попадання",
      impact: "1к6 (додаткова шкода від ваших атак зброєю)",
      damageType: "Відповідає типу шкоди зброї",
      description: "Бонусною дією ви позначаєте видиму істоту в межах 18 м на 1 годину; ви завдаєте їй додаткову шкоду щоразу, коли влучаєте по ній атакою зброєю, отримуєте перевагу на перевірки Мудрості (Увага) та (Виживання) для її пошуку, а якщо ціль впаде до 0 хітів до завершення закляття, ви можете бонусною дією в наступному ході перенести мітку на нову істоту.",
      classIds: [7], // Слідопит
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 35,
      name: "Град шипів",
      genitive: "Граду шипів",
      defenseOrCheck: "Кидок порятунку Спритності",
      impact: "1к10",
      damageType: "Колюча",
      description: "Бонусною дією ви наділяєте свою наступну атаку далекобійною зброєю магічною силою; при влучанні окрім звичайної шкоди від зброї вибухає злива шипів у радіусі 1 м від цілі, завдаючи шкоди цілі та всім істотам поруч (половину при успішному кидку порятунку).",
      classIds: [7], // Слідопит
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 36,
      name: "Кордонний вибух",
      genitive: "Кордонного вибуху",
      defenseOrCheck: "Кидок порятунку Спритності",
      impact: "1к6",
      damageType: "Колюча",
      description: "Ви встромляєте в землю до чотирьох стріл або болтів, зачаровуючи їх на 8 годин (без концентрації); щоразу, коли істота (окрім вас або вказаних вами союзників) підходить на 6 м до боєприпасів, один із них вилітає в неї і при провалі кидка порятунку завдає шкоди, після чого закляття закінчується, коли вичерпаються всі заряди.",
      classIds: [7], // Слідопит
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 37,
      name: "Блискавична стріла",
      genitive: "Блискавичної стріли",
      defenseOrCheck: "Кидок порятунку Спритності (для істот у радіусі 2 м)",
      impact: "4к8 (основній цілі) та 2к8 (істотам поруч)",
      damageType: "Блискавка",
      description: "Бонусною дією ви перетворюєте наступний боєприпас або метальну зброю на блискавку; при атаці по цілі в межах досяжності зброї вона замість звичайної шкоди зброї отримує 4к8 шкоди електрикою при влучанні (половину при промаху), після чого електрика вдаряє по всіх істотах у радіусі 2 м від цілі, завдаючи 2к8 шкоди (половину при успішному кидку порятунку).",
      classIds: [7], // Слідопит
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 38,
      name: "Призов загородження",
      genitive: "Призову загородження",
      defenseOrCheck: "Кидок порятунку Спритності",
      impact: "3к8",
      damageType: "Відповідає типу шкоди використаної зброї або боєприпасу",
      description: "Ви кидаєте немагічну зброю або випускаєте боєприпас у повітря, створюючи конус із сотень ідентичних копій довжиною 12 м; кожна істота в конусі повинна зробити кидок порятунку Спритності, отримуючи 3к8 шкоди при провалі або половину цієї шкоди при успіху.",
      classIds: [7], // Слідопит
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 39,
      name: "Пошук пасток",
      genitive: "Пошуку пасток",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Ви відчуваєте наявність будь-якої пастки в межах прямої видимості та на відстані до 24 м від вас (пасткою вважається все, що може завдати раптового чи небажаного ефекту, який ви вважаєте небезпечним, і було спеціально створене з цією метою — включно із закляттями на кшталт «Сигналу тривоги» чи «Охоронних рун», але не природні вади конструкції); закляття лише повідомляє, що пастка є, а також розкриває загальний характер небезпеки, яку вона становить, проте не вказує її точне місцезнаходження.",
      classIds: [4, 7, 12], // Жрець, Слідопит, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 40,
      name: "Шквал ударів",
      genitive: "Шквалу ударів",
      defenseOrCheck: "Броня цілі",
      impact: "2к6",
      damageType: "Дробильна",
      description: "Одразу після того, як ви виконали дію Атака у свій хід, ви можете витратити 1 заряд, щоб бонусною дією завдати два беззбройні удари.",
      classIds: [5], // Монах
      type: "Властивість класу",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 41,
      name: "Приголомшливий удар",
      genitive: "Приголомшливого удару",
      defenseOrCheck: "Кидок порятунку Статури",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Коли ви влучаєте по іншій істоті атакою зброєю ближнього бою або беззбройним ударом, ви можете витратити 1 заряд, щоб спробувати приголомшити її; ціль повинна пройти кидок порятунку Статури, інакше стає приголомшеною до кінця вашого наступного ходу.",
      classIds: [5], // Монах
      type: "Властивість класу",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 42,
      name: "Відбиття снарядів",
      genitive: "Відбиття снарядів",
      defenseOrCheck: "Атака зброєю (далекобійна, при кидку назад)",
      impact: "Зменшує шкоду на 1к10 + мод. Спритності + 1 (при поверненні завдає 1к4 + мод. Спритності)",
      damageType: "Відповідає типу шкоди снаряда",
      description: "Реакцією, коли у вас влучає далекобійна атака зброєю, ви зменшуєте отриману шкоду на 1к10 + модифікатор Спритності + 1; якщо шкоду зменшено до 0 і снаряд достатньо малий, щоб утримати його однією рукою (і у вас є вільна рука), ви можете витратити 1 заряд, щоб одразу кинути його назад з дальністю 4/12 м.",
      classIds: [5], // Монах
      type: "Властивість класу",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 43,
      name: "Ухилення",
      genitive: "Ухилення",
      defenseOrCheck: "Кидок порятунку Спритності",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Коли ви потрапляєте під дію ефекту, який дозволяє зробити кидок порятунку Спритності для отримання лише половини шкоди, ви натомість не отримуєте жодної шкоди при успішному кидку порятунку і отримуєте лише половину шкоди при провалі.",
      classIds: [5, 8], // Монах, Вор
      type: "Пасивна властивість",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 44,
      name: "Пісня відпочинку",
      genitive: "Пісні відпочинку",
      defenseOrCheck: "Гарантоване попадання",
      impact: "1к10",
      damageType: "Без шкоди",
      description: "Ви використовуєте заспокійливу музику або промову, щоб допомогти пораненим союзникам відновити сили під час короткого відпочинку; якщо ви або будь-які дружні істоти, які чують ваш виступ, відновлюють хіти наприкінці перекуру, кожна з цих істот додатково відновлює 1к10 хітів.",
      classIds: [1], // Бард
      type: "Властивість класу",
      charges: 1,
      resetOn: "short",
      rarity: 1
    },
    {
      id: 45,
      name: "Злісне висміювання",
      genitive: "Злісного висміювання",
      defenseOrCheck: "Кидок порятунку Мудрості",
      impact: "1к4",
      damageType: "Психічна",
      description: "Ви випускаєте потік тонко завуальованих образ у бік істоти, яку бачите в межах 12 м; якщо ціль чує вас (розуміти мову не обов'язково) і провалює кидок порятунку, вона отримує шкоду психічною енергією та матиме заваду на наступний кидок атаки до кінця свого наступного ходу.",
      classIds: [1], // Бард
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 46,
      name: "Мала ілюзія",
      genitive: "Малої ілюзії",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Ви створюєте звук або зображення об'єкта (не більше куба 1×1 м) у межах 6 м на 1 хвилину; фізична взаємодія розкриває ілюзію, оскільки речі проходять крізь неї, а істота може витратити дію на перевірку Інтелекту (Розслідування) проти Складності заклять, щоб зрозуміти, що це обман (після чого ілюзія стає для неї напівпрозорою).",
      classIds: [1, 9, 10, 11], // Бард, Чаклун, Чарівник, Чародій
      type: "Фокус",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 47,
      name: "Жахливий сміх Таші",
      genitive: "Жахливого сміху Таші",
      defenseOrCheck: "Кидок порятунку Мудрості",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Видима істота в межах 6 м починає сприймати все як неймовірно смішне; при провалі кидка порятунку вона падає ниць, стає недієздатною і не може встати на 1 хвилину (ціль повторює кидок наприкінці кожного свого ходу та щоразу, коли отримує шкоду — з перевагою, якщо шкода спричинила кидок; не діє на істот із Інтелектом 4 або менше).",
      classIds: [1, 10], // Бард, Чарівник
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 48,
      name: "Обладунки Агатіса",
      genitive: "Обладунків Агатіса",
      defenseOrCheck: "Гарантоване попадання",
      impact: "5 тимчасових хітів та 5 шкоди нападнику",
      damageType: "Холод",
      description: "Захисна магічна паморозь огортає вас на 1 годину, даруючи 5 тимчасових хітів; якщо істота влучає по вас атакою ближнього бою, поки у вас є ці тимчасові хіти, вона отримує 5 шкоди холодом.",
      classIds: [9], // Чаклун
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 49,
      name: "Пекельна відплата",
      genitive: "Пекельної відплати",
      defenseOrCheck: "Кидок порятунку Спритності",
      impact: "2к10",
      damageType: "Вогонь",
      description: "Реакцією у відповідь на отримання шкоди від істоти в межах 12 м, яку ви бачите, ви вказуєте на неї пальцем, і нападника миттєво охоплює пекельне полум'я, завдаючи 2к10 шкоди вогнем при провалі кидка порятунку або половину при успіху.",
      classIds: [9], // Чаклун
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 50,
      name: "Голод Хадара",
      genitive: "Голоду Хадара",
      defenseOrCheck: "Кидок порятунку Спритності",
      impact: "2к6 (холодом на початку ходу) та 2к6 (кислотою наприкінці ходу)",
      damageType: "Холод, Кислота",
      description: "Ви відкриваєте браму в темну порожнечу між зірками, створюючи сферу чорноти та гіркого холоду радіусом 4 м на 1 хвилину; жодне світло не може освітити цю зону, істоти всередині повністю засліплені, простір стає важкопрохідною місцевістю, кожна істота, що починає там хід, отримує 2к6 шкоди холодом, а кожна, що закінчує хід у зоні, повинна пройти кидок порятунку Спритності або отримати 2к6 шкоди кислотою.",
      classIds: [9], // Чаклун
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 51,
      name: "Хроматична сфера",
      genitive: "Хроматичної сфери",
      defenseOrCheck: "Атака закляттям (далекобійна)",
      impact: "3к8",
      damageType: "На вибір: Кислота, Холод, Вогонь, Блискавка, Отрута або Звук",
      description: "Ви кидаєте 10-сантиметрову сферу енергії в істоту, яку бачите в межах 18 м; ви обираєте один із шести типів шкоди, здійснюєте далекобійну атаку закляттям і при влучанні завдаєте 3к8 шкоди обраного типу.",
      classIds: [10, 11], // Чарівник, Чародій
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 52,
      name: "Павутиння",
      genitive: "Павутиння",
      defenseOrCheck: "Кидок порятунку Спритності (перевірка Сили для звільнення)",
      impact: "Без шкоди (2к4 вогнем при підпалі)",
      damageType: "Без шкоди (Вогонь при підпалі)",
      description: "Ви заповнюєте куб зі стороною 4 м у межах 12 м густими липкими тенетами на 1 годину, які створюють важкопрохідну місцевість і слабке затінення; кожна істота, що починає хід у павутинні або входить у нього, повинна пройти кидок порятунку Спритності або стати обплутаною, доки не звільниться дією через перевірку Сили проти Складності заклять (павутиння легкозаймисте: куб 1×1 м згорає за 1 раунд, завдаючи 2к4 шкоди вогнем усім у полум'ї).",
      classIds: [10, 11], // Чарівник, Чародій
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 53,
      name: "Туманний крок",
      genitive: "Туманного кроку",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Бонусною дією вас ненадовго огортає сріблястий туман, і ви телепортуєтеся на відстань до 6 м у вільний простір, який ви бачите.",
      classIds: [9, 10, 11], // Чаклун, Чарівник, Чародій
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 54,
      name: "Контрзакляття",
      genitive: "Контрзакляття",
      defenseOrCheck: "Гарантоване попадання (або перевірка базової характеристики)",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Реакцією, коли ви бачите істоту в межах 12 м, яка створює закляття, ви намагаєтеся перервати її в процесі накладання; якщо закляття 3-го рівня або нижче, воно провалюється без ефекту, а якщо 4-го рівня або вище — ви робите перевірку базової характеристики заклять зі Складністю 10 + рівень закляття.",
      classIds: [9, 10, 11], // Чаклун, Чарівник, Чародій
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 55,
      name: "Божественна кара",
      genitive: "Божественної кари",
      defenseOrCheck: "Атака зброєю ближнього бою",
      impact: "2к8 (+1к8 проти невмерлих та демонів/бісів)",
      damageType: "Промениста",
      description: "Коли ви влучаєте по істоті атакою зброєю ближнього бою, ви можете витратити 1 заряд, щоб завдати цілі додаткової шкоди променистою енергією понад шкоду зброї (базова шкода становить 2к8, а проти невмерлих та бісів додається ще 1к8).",
      classIds: [6], // Паладин
      type: "Властивість класу",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 56,
      name: "Аура захисту",
      genitive: "Аури захисту",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Бонус до всіх кидків порятунку = мод. Харизми (мінімум +1)",
      damageType: "Без шкоди",
      description: "Щоразу, коли ви або дружня істота в межах 2 м від вас повинні зробити кидок порятунку, ця істота отримує бонус до кидка, що дорівнює вашому модифікатору Харизми (з мінімальним бонусом +1); ви повинні бути при тямі, щоб надавати цей бонус.",
      classIds: [6], // Паладин
      type: "Пасивна властивість",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 57,
      name: "Щит віри",
      genitive: "Щита віри",
      defenseOrCheck: "Гарантоване попадання",
      impact: "+2 (бонус до Класу Броні / КБ)",
      damageType: "Без шкоди",
      description: "Бонусною дією ви створюєте мерехтливе силове поле, яке оточує істоту на ваш вибір у межах 12 м на 10 хвилин, надаючи їй бонус +2 до КБ на час дії закляття.",
      classIds: [4, 6], // Жрець, Паладин
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 58,
      name: "Наказ",
      genitive: "Наказу",
      defenseOrCheck: "Кидок порятунку Мудрості",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Ви промовляєте наказ із одного слова істоті, яку бачите в межах 12 м; якщо ціль провалює кидок порятунку, вона виконує команду у свій наступний хід (типові команди: «Підійди», «Кинь», «Втікай», «Впади», «Стій»), але закляття не діє, якщо ціль є невмерлим, не розуміє вашої мови або якщо наказ безпосередньо шкодить їй.",
      classIds: [4, 6], // Жрець, Паладин
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 59,
      name: "Мале відновлення",
      genitive: "Малого відновлення",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Ви торкаєтеся істоти і можете закінчити дію однієї хвороби або одного стану, що вражає її; цим станом може бути засліплення, оглушення, параліч або отруєння.",
      classIds: [1, 4, 6, 7, 12], // Бард, Жрець, Паладин, Слідопит, Друїд
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 60,
      name: "Чарівна зброя",
      genitive: "Чарівної зброї",
      defenseOrCheck: "Гарантоване попадання",
      impact: "+1 бонус до кидків атаки та шкоди",
      damageType: "Магічна (тип шкоди зброї)",
      description: "Бонусною дією ви торкаєтеся немагічної зброї, і на 1 годину вона стає магічною, отримуючи бонус +1 до кидків атаки та кидків шкоди.",
      classIds: [6, 10], // Паладин, Чарівник
      type: "Пасивна властивість",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 61,
      name: "Сліпуча кара",
      genitive: "Сліпучої кари",
      defenseOrCheck: "Атака зброєю ближнього бою",
      impact: "3к8",
      damageType: "Промениста",
      description: "Наступного разу, коли ви влучите по істоті атакою зброєю ближнього бою під час дії цього закляття (бонусна дія, до 1 хвилини), ваша зброя спалахує яскравим світлом, і атака завдає цілі додаткові 3к8 шкоди променистою енергією; крім того, ціль повинна пройти кидок порятунку Статури, інакше буде засліплена до завершення закляття (вона повторює кидок наприкінці кожного свого ходу, закінчуючи ефект при успіху).",
      classIds: [6], // Паладин
      type: "Магія",
      charges: 1,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 62,
      name: "Друге дихання",
      genitive: "Другого дихання",
      defenseOrCheck: "Гарантоване попадання",
      impact: "1к10 + 1 (лікування)",
      damageType: "Без шкоди",
      description: "Ви володієте обмеженим запасом витривалості, який можете використати, щоб захистити себе від шкоди; у свій хід бонусною дією ви можете відновити 1к10 + 1 хітів (відновлюється після перекуру або тривалого відпочинку).",
      classIds: [2], // Воїн
      type: "Властивість класу",
      charges: 1,
      resetOn: "short",
      rarity: 1
    },
    {
      id: 63,
      name: "Сплеск дій",
      genitive: "Сплеску дій",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Ви можете на мить вийти за межі своїх звичайних можливостей; у свій хід ви можете зробити одну додаткову дію понад вашу звичайну дію та можливу бонусну дію (один раз за хід, відновлюється після перекуру або тривалого відпочинку).",
      classIds: [2], // Воїн
      type: "Властивість класу",
      charges: 1,
      resetOn: "short",
      rarity: 1
    },
    {
      id: 64,
      name: "Додаткова атака",
      genitive: "Додаткової атаки",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Ви можете атакувати двічі замість одного разу щоразу, коли здійснюєте дію «Атака» у свій хід.",
      classIds: [2, 3, 5, 6, 7], // Воїн, Варвар, Монах, Паладин, Слідопит
      type: "Пасивна властивість",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 65,
      name: "Лють",
      genitive: "Люті",
      defenseOrCheck: "Гарантоване попадання",
      impact: "+2 бонус до шкоди",
      damageType: "Без шкоди",
      description: "У бою ви б'єтеся з первісною люттю; бонусною дією у свій хід ви входите в стан люті на 1 хвилину (якщо не носите важких обладунків), отримуючи перевагу на перевірки та кидки порятунку Сили, бонус +2 до кидків шкоди від атак зброєю ближнього бою на основі Сили, а також опір до дробильної, колючої та рубальної шкоди (лють закінчується достроково, якщо ви знепритомніли або завершили хід, не атакувавши ворожу істоту і не отримавши шкоди з минулого ходу; відновлюється після тривалого відпочинку).",
      classIds: [3], // Варвар
      type: "Властивість класу",
      charges: 2,
      resetOn: "long",
      rarity: 1
    },
    {
      id: 66,
      name: "Хитра дія",
      genitive: "Хитрої дії",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Ваше швидке мислення та спритність дозволяють вам рухатися й діяти миттєво; у бою ви можете використовувати бонусну дію у кожен свій хід, щоб здійснити дію «Ривок», «Відхід» або «Сховатися».",
      classIds: [8], // Вор
      type: "Пасивна властивість",
      charges: 0,
      resetOn: "none",
      rarity: 1
    },
    {
      id: 67,
      name: "Сліпе чуття",
      genitive: "Сліпого чуття",
      defenseOrCheck: "Гарантоване попадання",
      impact: "Без шкоди",
      damageType: "Без шкоди",
      description: "Ви знаєте місцезнаходження будь-якої прихованої або невидимої істоти в межах 2 м від вас.",
      classIds: [8], // Вор
      type: "Пасивна властивість",
      charges: 0,
      resetOn: "none",
      rarity: 1
    }
  ]
};