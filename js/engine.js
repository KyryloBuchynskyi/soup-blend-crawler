import {
  GAME_CONSTANTS,
  SOULS,
  CLASSES,
  BONE_SOURCES,
  BONE_TYPES,
  BONE_SIZES,
  BONE_STATES,
  BONE_SETS,
  WEAPON_TYPES,
  WEAPON_QUALITIES,
  WEAPON_EXTRA_MODS,
  STAT_AFFIXES,
  ELEMENT_AFFIXES,
  ARMOR_TYPES,
  ARMOR_MATERIALS,
  ARMOR_QUALITIES,
  ARMOR_ENGRAVINGS,
  APPENDIX_ABILITIES
} from './data.js';

const byId = (arr) => Object.fromEntries((arr || []).map(item => [item.id, item]));

const SOULS_MAP = byId(SOULS);
const CLASSES_MAP = byId(CLASSES);
const BONE_SOURCES_MAP = byId(BONE_SOURCES.items);
const BONE_TYPES_MAP = byId(BONE_TYPES.items);
const BONE_SIZES_MAP = byId(BONE_SIZES.items);
const BONE_STATES_MAP = byId(BONE_STATES);
const WEAPON_TYPES_MAP = byId(WEAPON_TYPES.items);
const WEAPON_QUALS_MAP = byId(WEAPON_QUALITIES.items);
const WEAPON_EXTRAS_MAP = byId(WEAPON_EXTRA_MODS.items);
const STAT_AFFIXES_MAP = byId(STAT_AFFIXES.items);
const ELEMENT_AFFIXES_MAP = byId(ELEMENT_AFFIXES.items);
const ARMOR_TYPES_MAP = byId(ARMOR_TYPES.items);
const ARMOR_MATS_MAP = byId(ARMOR_MATERIALS.items);
const ARMOR_QUALS_MAP = byId(ARMOR_QUALITIES.items);
const ARMOR_ENGR_MAP = byId(ARMOR_ENGRAVINGS.items);
const ABILITIES_MAP = byId(APPENDIX_ABILITIES.items);

const STAT_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

const ARM_TYPE_IDS = [5, 6];
const LEG_TYPE_IDS = [7, 8];

const BONE_TYPE_TO_EQUIP_SLOT = {
  1: 'head',
  3: 'torso',
  4: 'pelvis',
  5: 'arm',
  6: 'arm'
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function applyModifiers(acc, mods) {
  if (!mods) return;
  for (const [key, val] of Object.entries(mods)) {
    if (typeof val === 'number') {
      acc[key] = (acc[key] || 0) + val;
    }
  }
}

export function getStatModifiers(stats) {
  const mods = {};
  for (const key of STAT_KEYS) {
    mods[key] = Math.floor(((stats[key] ?? 10) - 10) / 2);
  }
  return mods;
}

function evaluateChargesFormula(formula, baseCharges, statMods) {
  if (!formula) return baseCharges || 0;
  if (formula === 'max(1, chaMod)') {
    return Math.max(1, statMods.cha || 0);
  }
  return baseCharges || 0;
}

// ==========================================
// ГРАФ СКЕЛЕТА ТА ОБРІЗКА
// ==========================================

export function getConnectedComponents(bones) {
  const boneMap = new Map(bones.map(b => [b.uid, b]));
  const adj = new Map(bones.map(b => [b.uid, []]));

  for (const bone of bones) {
    if (bone.parentId && boneMap.has(bone.parentId)) {
      adj.get(bone.uid).push(bone.parentId);
      adj.get(bone.parentId).push(bone.uid);
    }
  }

  const visited = new Set();
  const components = [];

  for (const bone of bones) {
    if (visited.has(bone.uid)) continue;

    const component = [];
    const queue = [bone.uid];
    visited.add(bone.uid);

    while (queue.length > 0) {
      const currentUid = queue.shift();
      component.push(boneMap.get(currentUid));

      for (const neighborUid of adj.get(currentUid)) {
        if (!visited.has(neighborUid)) {
          visited.add(neighborUid);
          queue.push(neighborUid);
        }
      }
    }
    components.push(component);
  }

  return components;
}

function reorientTree(componentBones) {
  if (componentBones.length === 0) return [];

  const boneMap = new Map(componentBones.map(b => [b.uid, { ...b }]));
  const adj = new Map(componentBones.map(b => [b.uid, []]));

  for (const b of componentBones) {
    if (b.parentId && boneMap.has(b.parentId)) {
      adj.get(b.uid).push(b.parentId);
      adj.get(b.parentId).push(b.uid);
    }
  }

  // Пріоритет кореня: Торс(3) -> Таз(4) -> Шия(2) -> Голова(1)
  const priorityOrder = [3, 4, 2, 1];
  let root = componentBones.find(b => !b.parentId || !boneMap.has(b.parentId));
  if (!root) {
    root = [...componentBones].sort((a, b) => {
      const pa = priorityOrder.indexOf(a.typeId);
      const pb = priorityOrder.indexOf(b.typeId);
      return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
    })[0];
  }

  const visited = new Set([root.uid]);
  const queue = [root.uid];
  boneMap.get(root.uid).parentId = null;

  while (queue.length > 0) {
    const currUid = queue.shift();
    for (const nextUid of adj.get(currUid)) {
      if (!visited.has(nextUid)) {
        visited.add(nextUid);
        boneMap.get(nextUid).parentId = currUid;
        queue.push(nextUid);
      }
    }
  }

  return Array.from(boneMap.values());
}

export function destroyBoneAndPrune(character, targetBoneUid) {
  const remainingBones = character.bones.filter(b => b.uid !== targetBoneUid);

  if (remainingBones.length === 0) {
    return {
      bones: [],
      detachedBones: [],
      droppedEquipment: [...(character.equipment || [])]
    };
  }

  const components = getConnectedComponents(remainingBones);

  components.sort((a, b) => {
    if (b.length !== a.length) return b.length - a.length;
    const aHasHead = a.some(bone => bone.typeId === 1) ? 1 : 0;
    const bHasHead = b.some(bone => bone.typeId === 1) ? 1 : 0;
    return bHasHead - aHasHead;
  });

  const survivingComponent = reorientTree(components[0]);
  const survivingUids = new Set(survivingComponent.map(b => b.uid));
  const detachedBones = remainingBones.filter(b => !survivingUids.has(b.uid));

  const droppedEquipment = [];
  for (const item of character.equipment || []) {
    if (item.boneUid && !survivingUids.has(item.boneUid)) {
      droppedEquipment.push({ ...item, boneUid: null });
    }
  }

  return {
    bones: survivingComponent,
    detachedBones,
    droppedEquipment
  };
}

// ==========================================
// ВАЛІДАЦІЯ СЛОТІВ КРІПЛЕННЯ КІСТОК
// ==========================================

function getAttachSlotKey(parentTypeId, childTypeId, attachSlot = null) {
  if (attachSlot) return attachSlot;
  if (parentTypeId === 2 && childTypeId === 1) return 'head';
  if (parentTypeId === 3 && childTypeId === 2) return 'neck';
  if (parentTypeId === 3 && ARM_TYPE_IDS.includes(childTypeId)) {
    return childTypeId === 6 ? 'rightArm' : 'leftArm';
  }
  if (parentTypeId === 3 && childTypeId === 4) return 'pelvis';
  if (parentTypeId === 3 && childTypeId === 3) return 'torsoTop';
  if (parentTypeId === 4 && childTypeId === 4) return 'pelvisBottom';
  if (parentTypeId === 4 && LEG_TYPE_IDS.includes(childTypeId)) {
    return childTypeId === 8 ? 'rightLeg' : 'leftLeg';
  }
  if (parentTypeId === 4 && childTypeId === 3) return 'torso';
  return null;
}

const SLOT_UI_NAMES = {
  head: 'Голова',
  neck: 'Шия',
  leftArm: 'Ліве плече',
  rightArm: 'Праве плече',
  pelvis: 'Таз',
  torsoTop: 'Верхній торс',
  pelvisBottom: 'Нижній таз',
  leftLeg: 'Ліве стегно',
  rightLeg: 'Праве стегно',
  torso: 'Торс'
};

// Перевірка, чи може дочірній тип встати у вказаний слот батька
function canChildUseSlot(candidateType, parentTypeId, slotName) {
  if (parentTypeId === 2 && slotName === 'head') return candidateType.id === 1;
  if (parentTypeId === 3 && slotName === 'neck') return candidateType.id === 2;
  if (parentTypeId === 3 && (slotName === 'leftArm' || slotName === 'rightArm')) {
    return ARM_TYPE_IDS.includes(candidateType.id);
  }
  if (parentTypeId === 3 && slotName === 'pelvis') return candidateType.id === 4;
  if (parentTypeId === 3 && slotName === 'torsoTop') return candidateType.id === 3;
  if (parentTypeId === 4 && slotName === 'pelvisBottom') return candidateType.id === 4;
  if (parentTypeId === 4 && (slotName === 'leftLeg' || slotName === 'rightLeg')) {
    return LEG_TYPE_IDS.includes(candidateType.id);
  }
  if (parentTypeId === 4 && slotName === 'torso') return candidateType.id === 3;
  return false;
}

export function getAvailableParentBones(bones, candidateTypeId) {
  const candidateType = BONE_TYPES_MAP[candidateTypeId];
  if (!candidateType) return [];

  if (bones.length === 0) {
    return [{ parentUid: null, slotName: 'root', freeCount: 1, label: 'Основа скелета' }];
  }

  const childrenByParent = new Map(bones.map(b => [b.uid, []]));
  for (const b of bones) {
    if (b.parentId && childrenByParent.has(b.parentId)) {
      childrenByParent.get(b.parentId).push(b);
    }
  }

  const hasAnyTorso = bones.some(b => b.typeId === 3);
  const available = [];

  for (const parent of bones) {
    const parentType = BONE_TYPES_MAP[parent.typeId];
    if (!parentType?.baseSlots) continue;

    const disabledSlots = new Set();

    if (parent.parentId) {
      const grandParent = bones.find(b => b.uid === parent.parentId);
      const attachKey = getAttachSlotKey(grandParent?.typeId, parent.typeId, parent.attachSlot);
      const ownRules = parentType.whenAttachedTo?.[attachKey];
      ownRules?.disableOwnSlots?.forEach(s => disabledSlots.add(s));

      if (parent.typeId === 4 && (grandParent?.typeId === 3 || grandParent?.typeId === 4)) {
        disabledSlots.add('torso');
      }
    }

    if (parent.typeId === 4 && hasAnyTorso) {
      disabledSlots.add('torso');
    }

    const children = childrenByParent.get(parent.uid) || [];
    for (const child of children) {
      const childType = BONE_TYPES_MAP[child.typeId];
      const attachKey = getAttachSlotKey(parent.typeId, child.typeId, child.attachSlot);
      const childRules = childType?.whenAttachedTo?.[attachKey];
      childRules?.disableParentSlots?.forEach(s => disabledSlots.add(s));

      // Якщо зверху на торсі стоїть ще один торс — шию в нижній торс вставити не можна
      if (parent.typeId === 3 && child.typeId === 3 && attachKey === 'torsoTop') {
        disabledSlots.add('neck');
      }
    }

    const sizeSlotMod = parentType.scaleSlotsWithSize
      ? (BONE_SIZES_MAP[parent.sizeId]?.slotMod ?? 0)
      : 0;

    for (const [slotName, slotCfg] of Object.entries(parentType.baseSlots)) {
      if (disabledSlots.has(slotName)) continue;
      if (!canChildUseSlot(candidateType, parent.typeId, slotName)) continue;

      const isAxialSpineSlot = ['torsoTop', 'torso', 'pelvis', 'pelvisBottom'].includes(slotName);
      const maxCount = isAxialSpineSlot
        ? 1
        : Math.max(slotCfg.min ?? 1, (slotCfg.base ?? 1) + sizeSlotMod);

      const usedCount = children.filter(
        c => getAttachSlotKey(parent.typeId, c.typeId, c.attachSlot) === slotName
      ).length;

      if (usedCount < maxCount) {
        const uiSlot = SLOT_UI_NAMES[slotName] || slotName;
        available.push({
          parentUid: parent.uid,
          slotName,
          freeCount: maxCount - usedCount,
          label: `${parent.name} → ${uiSlot} (вільно: ${maxCount - usedCount})`
        });
      }
    }
  }

  return available;
}

// ==========================================
// СЕТИ КІСТОК
// ==========================================

export function evaluateBoneSets(bones) {
  if (!bones || bones.length === 0) return [];

  const matchedSets = [];

  for (const set of BONE_SETS) {
    const { rule } = set;
    if (!rule) continue;

    let isMatch = false;

    if (rule.type === 'same_source') {
      const counts = {};
      for (const b of bones) {
        counts[b.sourceId] = (counts[b.sourceId] || 0) + 1;
      }
      const maxCount = Math.max(0, ...Object.values(counts));
      isMatch = maxCount >= rule.minCount;
    }

    if (rule.type === 'limb_asymmetry') {
      const isLimb = (b) => ARM_TYPE_IDS.includes(b.typeId) || LEG_TYPE_IDS.includes(b.typeId);
      const isLeft = (b) => b.attachSlot
        ? (b.attachSlot === 'leftArm' || b.attachSlot === 'leftLeg')
        : (b.typeId === 5 || b.typeId === 7);

      const leftLimbs = bones.filter(b => isLimb(b) && isLeft(b));
      const rightLimbs = bones.filter(b => isLimb(b) && !isLeft(b));

      if (leftLimbs.length >= (rule.minLeft || 1) && rightLimbs.length >= (rule.minRight || 1)) {
        const leftSizes = new Set(leftLimbs.map(b => b.sizeId));
        const rightSizes = new Set(rightLimbs.map(b => b.sizeId));

        if (leftSizes.size === 1 && rightSizes.size === 1) {
          const [leftSize] = leftSizes;
          const [rightSize] = rightSizes;
          isMatch = leftSize !== rightSize;
        }
      }
    }

    if (rule.type === 'size_hierarchy') {
      let validHierarchy = true;
      let prevMaxRank = -Infinity;

      for (const step of rule.order) {
        const groupBones = bones.filter(b => step.boneTypeIds.includes(b.typeId));
        if (step.requireAtLeastOne && groupBones.length === 0) {
          validHierarchy = false;
          break;
        }
        if (groupBones.length > 0) {
          const ranks = groupBones.map(b => BONE_SIZES_MAP[b.sizeId]?.rank ?? 0);
          const minRank = Math.min(...ranks);
          const maxRank = Math.max(...ranks);

          if (minRank <= prevMaxRank) {
            validHierarchy = false;
            break;
          }
          prevMaxRank = maxRank;
        }
      }
      isMatch = validHierarchy;
    }

    if (isMatch) {
      matchedSets.push(set);
    }
  }

  const replacedIds = new Set(matchedSets.map(s => s.replacesSetId).filter(Boolean));
  return matchedSets.filter(s => !replacedIds.has(s.id));
}

// ==========================================
// РУКИ, СПОРЯДЖЕННЯ ТА АБІЛІТІС
// ==========================================

export function getWeaponHandsRequired(item) {
  const wType = WEAPON_TYPES_MAP[item.typeId];
  const extraMod = item.extraModId ? WEAPON_EXTRAS_MAP[item.extraModId] : null;
  return (wType?.hands ?? 1) + (extraMod?.extraHands ?? 0);
}

export function getQTYLegs(bones) {
  return (bones || []).filter(b => LEG_TYPE_IDS.includes(b.typeId)).length;
}

export function getQTYArms(bones) {
  return (bones || []).filter(b => ARM_TYPE_IDS.includes(b.typeId)).length;
}

export function getHandSlotsSummary(char) {
  const bones = char?.bones || [];
  const handBones = bones.filter(b => ARM_TYPE_IDS.includes(b.typeId));
  const totalHands = handBones.length;

  let usedHands = 0;
  for (const item of char?.equipment || []) {
    if (!item.equipped) continue;
    if (item.category === 'weapon') {
      usedHands += Number(item.handsRequired || 1);
    } else if (item.equipSlot === 'hand') {
      usedHands += 1;
    }
  }

  return {
    totalHands,
    usedHands,
    freeHands: Math.max(0, totalHands - usedHands)
  };
}

export function canEquipItem(char, itemToEquip) {
  const bones = char?.bones || [];
  const equipped = (char?.equipment || []).filter(i => i.equipped);

  if (itemToEquip.category === 'weapon' || itemToEquip.equipSlot === 'hand') {
    const neededHands = itemToEquip.category === 'weapon' ? Number(itemToEquip.handsRequired || 1) : 1;
    const { totalHands, freeHands } = getHandSlotsSummary(char);

    if (totalHands === 0) {
      return { ok: false, reason: 'У скелета немає жодної руки.' };
    }
    if (freeHands < neededHands) {
      return { ok: false, reason: `Недостатньо вільних рук (потрібно: ${neededHands}, вільно: ${freeHands}).` };
    }

    if (itemToEquip.boneUid) {
      const targetArm = bones.find(b => b.uid === itemToEquip.boneUid && ARM_TYPE_IDS.includes(b.typeId));
      if (!targetArm) {
        return { ok: false, reason: 'Оберіть наявну руку скелета.' };
      }
      const armAlreadyBusy = equipped.some(
        i => (i.category === 'weapon' || i.equipSlot === 'hand') && i.boneUid === targetArm.uid
      );
      if (armAlreadyBusy) {
        return { ok: false, reason: 'Ця рука вже зайнята іншою зброєю чи щитом.' };
      }
    }

    return { ok: true };
  }

  if (itemToEquip.category === 'armor') {
    const expectedSlot = itemToEquip.equipSlot.replace('_armor', '');
    const matchingBones = bones.filter(b => BONE_TYPE_TO_EQUIP_SLOT[b.typeId] === expectedSlot);

    if (matchingBones.length === 0) {
      return { ok: false, reason: `Немає відповідної кістки для слота «${itemToEquip.equipSlot}».` };
    }

    if (itemToEquip.boneUid) {
      const targetBone = matchingBones.find(b => b.uid === itemToEquip.boneUid);
      if (!targetBone) {
        return { ok: false, reason: 'Обрана кістка не підходить для цієї броні.' };
      }
      const slotBusy = equipped.some(
        i => i.category === 'armor' && i.equipSlot === itemToEquip.equipSlot && i.boneUid === targetBone.uid
      );
      if (slotBusy) {
        return { ok: false, reason: 'На цій кістці вже надіто броню цього типу.' };
      }
    }

    return { ok: true };
  }

  return { ok: false, reason: 'Цей предмет не можна екіпірувати.' };
}

export function collectActiveAbilities(character, statMods) {
  const sourceCounts = new Map();

  const registerSource = (abilityId, sourceLabel) => {
    if (!abilityId || !ABILITIES_MAP[abilityId]) return;
    if (!sourceCounts.has(abilityId)) {
      sourceCounts.set(abilityId, { count: 0, sources: [] });
    }
    const entry = sourceCounts.get(abilityId);
    entry.count += 1;
    entry.sources.push(sourceLabel);
  };

  const soul = SOULS_MAP[character.soulId];
  if (soul?.addAbility) {
    registerSource(soul.addAbility, `Душа: ${soul.name}`);
  }

  const charClass = CLASSES_MAP[character.classId];
  if (charClass?.addAbilities) {
    for (const abId of charClass.addAbilities) {
      registerSource(abId, `Клас: ${charClass.name}`);
    }
  }

  for (const item of character.equipment || []) {
    if (!item.equipped || !item.abilityId) continue;
    registerSource(item.abilityId, item.name || 'Спорядження');
  }

  const savedCharges = character.abilityCharges || {};
  const result = [];

  for (const [abilityId, { count, sources }] of sourceCounts.entries()) {
    const ability = ABILITIES_MAP[abilityId];
    const perSourceCharges = evaluateChargesFormula(ability.chargesFormula, ability.charges, statMods);
    const maxCharges = perSourceCharges * count;

    const currentCharges = maxCharges === 0
      ? 0
      : Math.min(savedCharges[abilityId] ?? maxCharges, maxCharges);

    result.push({
      ...ability,
      stackCount: count,
      sources,
      maxCharges,
      currentCharges
    });
  }

  return result;
}

// ==========================================
// ГОЛОВНИЙ РОЗРАХУНОК ХАРАКТЕРИСТИК
// ==========================================

export function calculateCharacterStats(character) {
  const { soulBase, limits } = GAME_CONSTANTS;

  const acc = {
    str: character.baseStats?.str ?? soulBase.stats.str,
    dex: character.baseStats?.dex ?? soulBase.stats.dex,
    con: character.baseStats?.con ?? soulBase.stats.con,
    int: character.baseStats?.int ?? soulBase.stats.int,
    wis: character.baseStats?.wis ?? soulBase.stats.wis,
    cha: character.baseStats?.cha ?? soulBase.stats.cha,
    hpMax: soulBase.hp,
    ac: soulBase.ac,
    speed: soulBase.speed,
    damage: 0
  };

  // 1. Душа (з перевіркою condition: "no_defects" для "Сина маминої подруги")
  const soul = SOULS_MAP[character.soulId];
  if (soul) {
    const hasDefects = (character.bones || []).some(b => b.stateId === 1); // 1 = Пошкоджено
    if (soul.condition !== 'no_defects' || !hasDefects) {
      applyModifiers(acc, soul.modifiers);
    }
  }

  // 2. Кістки та стани
  for (const bone of character.bones || []) {
    const bType = BONE_TYPES_MAP[bone.typeId];
    const bSize = BONE_SIZES_MAP[bone.sizeId];
    const bSource = BONE_SOURCES_MAP[bone.sourceId];
    const bState = BONE_STATES_MAP[bone.stateId];

    if (!bState?.losesTypeBonus) {
      applyModifiers(acc, bType?.modifiers);
      applyModifiers(acc, bSize?.modifiers);
      applyModifiers(acc, bSource?.modifiers);
    }
    applyModifiers(acc, bState?.modifiers);
  }

  // 3. Активні сети кісток
  const activeSets = evaluateBoneSets(character.bones || []);
  for (const set of activeSets) {
    applyModifiers(acc, set.modifiers);
  }

  // 4. Спорядження (усі шари зброї та обладунків)
  for (const item of character.equipment || []) {
    if (!item.equipped) continue;

    if (item.category === 'weapon') {
      applyModifiers(acc, WEAPON_QUALS_MAP[item.qualityId]?.modifiers);
      applyModifiers(acc, STAT_AFFIXES_MAP[item.statAffixId]?.modifiers);
      applyModifiers(acc, ELEMENT_AFFIXES_MAP[item.elementAffixId]?.modifiers);
    } else if (item.category === 'armor') {
      applyModifiers(acc, ARMOR_TYPES_MAP[item.typeId]?.modifiers);
      applyModifiers(acc, ARMOR_MATS_MAP[item.materialId]?.modifiers);
      applyModifiers(acc, ARMOR_QUALS_MAP[item.qualityId]?.modifiers);
      applyModifiers(acc, ARMOR_ENGR_MAP[item.engravingId]?.modifiers);
    }
  }

  // 5. Тимчасові бафи
  for (const buff of character.activeBuffs || []) {
    applyModifiers(acc, buff.modifiers);
  }

  // 6. Застосування лімітів із GAME_CONSTANTS
  const stats = {};
  for (const key of STAT_KEYS) {
    stats[key] = clamp(acc[key], limits.statMin, limits.statMax);
  }
  const statMods = getStatModifiers(stats);

  const hpMax = Math.max(character.bones.length + soulBase.hp, acc.hpMax + statMods.con);
  const ac = clamp(acc.ac + statMods.dex, limits.acMin, limits.acMax);
  let speed = GAME_CONSTANTS.limits.speedMin; // стартова 1м
  const legsCount = getQTYLegs(character.bones);
  const armsCount = getQTYArms(character.bones);
  if (legsCount > 0) {
    speed = 1 + (GAME_CONSTANTS.limits.speedPerLeg * legsCount);
  } else if (armsCount > 0) {
    speed = 1 + (GAME_CONSTANTS.limits.speedPerArm * armsCount);
  }

  const charClass = CLASSES_MAP[character.classId];
  const primaryStat = charClass?.primaryStat || 'str';
  const primaryMod = statMods[primaryStat] || 0;
  const proficiencyBonus = 2;

  return {
    stats,
    statMods,
    hpMax,
    hpCurrent: clamp(character.hpCurrent ?? hpMax, 0, hpMax),
    ac,
    speed,
    damageBonus: acc.damage,
    primaryStat,
    spellSaveDC: 8 + proficiencyBonus + primaryMod,
    spellAttackBonus: proficiencyBonus + primaryMod,
    activeSets,
    handsSummary: getHandSlotsSummary(character),
    activeAbilities: collectActiveAbilities(character, statMods)
  };
}

/**
 * Повертає людиночитаний опис усіх бонусів конкретної кістки з урахуванням її стану.
 */
export function getBoneBonusSummary(bone) {
  const bType = BONE_TYPES_MAP[bone.typeId];
  const bSize = BONE_SIZES_MAP[bone.sizeId];
  const bSource = BONE_SOURCES_MAP[bone.sourceId];
  const bState = BONE_STATES_MAP[bone.stateId];

  const labels = {
    str: 'СИЛ', dex: 'СПР', con: 'СТА', int: 'ІНТ', wis: 'МУД', cha: 'ХАР',
    hpMax: 'Макс. ХП', ac: 'КБ', speed: 'Швидкість', damage: 'Шкода'
  };

  const parts = [];
  const collect = (mods, sourceTag) => {
    if (!mods) return;
    for (const [k, v] of Object.entries(mods)) {
      if (typeof v === 'number' && v !== 0) {
        parts.push(`${v > 0 ? '+' : ''}${v} ${labels[k] || k} (${sourceTag})`);
      }
    }
  };

  if (bState?.losesTypeBonus) {
    parts.push('⚠️ Бонуси кістки втрачено (пошкоджена)');
  } else {
    collect(bType?.modifiers, bType.name);
    collect(bSize?.modifiers, bSize.name);
    collect(bSource?.modifiers, bSource.name);
  }
  collect(bState?.modifiers, bState.name);

  return parts.length ? parts.join(' • ') : 'Без модифікаторів';
}

/**
 * Повертає зведення по всіх доступних слотах кріплення на скелеті.
 */
export function getSkeletonAttachmentSummary(bones) {
  const summary = [];
  for (const bType of BONE_TYPES.items) {
    const slots = getAvailableParentBones(bones, bType.id);
    const totalFree = slots.reduce((sum, s) => sum + s.freeCount, 0);
    if (totalFree > 0) {
      summary.push({
        typeId: bType.id,
        typeName: bType.name,
        freeCount: totalFree,
        details: slots.map(s => `${SLOT_UI_NAMES[s.slotName] || s.slotName}: ${s.freeCount}`).join(', ')
      });
    }
  }
  return summary;
}

/**
 * Повертає людиночитаний опис усіх характеристик і бонусів зброї чи обладунку.
 */
export function getItemBonusSummary(item) {
  if (!item) return '';

  const labels = {
    str: 'СИЛ', dex: 'СПР', con: 'СТА', int: 'ІНТ', wis: 'МУД', cha: 'ХАР',
    hpMax: 'Макс. ХП', ac: 'КБ', speed: 'Швидкість', damage: 'Шкода'
  };

  const parts = [];

  if (item.category === 'weapon') {
    if (item.dice) parts.push(`Кубик: ${item.dice}`);
    if (item.handsRequired) parts.push(`Рук: ${item.handsRequired}`);
  } else if (item.category === 'armor') {
    const slotLabels = {
      head_armor: 'Голова',
      torso_armor: 'Торс',
      pelvis_armor: 'Таз',
      arm_armor: 'Рука',
      hand: 'Кисть (щит)'
    };
    parts.push(`Слот: ${slotLabels[item.equipSlot] || item.equipSlot}`);
  }

  const collect = (mods) => {
    if (!mods) return;
    for (const [k, v] of Object.entries(mods)) {
      if (typeof v === 'number' && v !== 0) {
        parts.push(`${v > 0 ? '+' : ''}${v} ${labels[k] || k}`);
      }
    }
  };

  if (item.category === 'weapon') {
    collect(WEAPON_QUALS_MAP[item.qualityId]?.modifiers);
    collect(STAT_AFFIXES_MAP[item.statAffixId]?.modifiers);
    collect(ELEMENT_AFFIXES_MAP[item.elementAffixId]?.modifiers);
  } else if (item.category === 'armor') {
    collect(ARMOR_TYPES_MAP[item.typeId]?.modifiers);
    collect(ARMOR_MATS_MAP[item.materialId]?.modifiers);
    collect(ARMOR_QUALS_MAP[item.qualityId]?.modifiers);
    collect(ARMOR_ENGR_MAP[item.engravingId]?.modifiers);
  }

  if (item.extraEffect) {
    parts.push(item.extraEffect);
  }

  return parts.length ? parts.join(' • ') : 'Без додаткових бонусів';
}