// generator.js

import {
  BONE_SOURCES,
  BONE_TYPES,
  BONE_SIZES,
  BONE_STATES,
  WEAPON_TYPES,
  WEAPON_QUALITIES,
  WEAPON_EXTRA_MODS,
  STAT_AFFIXES,
  ELEMENT_AFFIXES,
  ARMOR_TYPES,
  ARMOR_MATERIALS,
  ARMOR_QUALITIES,
  ARMOR_ENGRAVINGS,
  APPENDIX_ABILITIES,
  POTIONS
} from './data.js';

export function generateUid(prefix = 'item') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function pickWeighted(items) {
  if (!items || items.length === 0) return null;

  const weights = items.map(item => 1 / Math.max(0.1, Number(item.rarity) || 1));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let roll = Math.random() * totalWeight;

  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

function rollLayer(layerObj, explicitId) {
  if (!layerObj || !layerObj.items?.length) return null;
  if (explicitId !== undefined) {
    return explicitId === null ? null : layerObj.items.find(i => i.id === explicitId) || null;
  }
  if (Math.random() < (layerObj.emptyChance ?? 0)) return null;
  return pickWeighted(layerObj.items);
}

function detectGender(noun) {
  const firstWord = (noun || '').trim().toLowerCase().split(' ')[0];
  if (firstWord.endsWith('а') || firstWord.endsWith('я')) return 'f';
  if (firstWord.endsWith('о') || firstWord.endsWith('е')) return 'n';
  return 'm';
}

function inflectAdjective(adj, gender) {
  if (!adj || gender === 'm') return adj;
  if (adj.endsWith('ий')) {
    const stem = adj.slice(0, -2);
    return gender === 'f' ? `${stem}а` : `${stem}е`;
  }
  if (adj.endsWith('ій')) {
    const stem = adj.slice(0, -2);
    return gender === 'f' ? `${stem}я` : `${stem}є`;
  }
  return adj;
}

export function generateBone(options = {}) {
  const type = rollLayer(BONE_TYPES, options.typeId) || BONE_TYPES.items[0];
  const size = rollLayer(BONE_SIZES, options.sizeId) || BONE_SIZES.items[2];
  const source = rollLayer(BONE_SOURCES, options.sourceId) || BONE_SOURCES.items[0];

  const stateId = options.stateId ?? 2;
  const state = BONE_STATES.find(s => s.id === stateId) || BONE_STATES[1];

  const side = type.side || null;

  return {
    uid: generateUid('bone'),
    typeId: type.id,
    sizeId: size.id,
    sourceId: source.id,
    stateId: state.id,
    side,
    attachSlot: options.attachSlot ?? null,
    parentId: options.parentId ?? null,
    name: `${type.name} (${size.name}, ${source.name})`
  };
}

export function generateWeapon(options = {}) {
  const wType = rollLayer(WEAPON_TYPES, options.typeId);
  if (!wType) return null;

  const quality = rollLayer(WEAPON_QUALITIES, options.qualityId);
  const extraMod = rollLayer(WEAPON_EXTRA_MODS, options.extraModId);
  const statAffix = rollLayer(STAT_AFFIXES, options.statAffixId);
  const elementAffix = rollLayer(ELEMENT_AFFIXES, options.elementAffixId);
  const ability = rollLayer(APPENDIX_ABILITIES, options.abilityId);

  const gender = detectGender(wType.name);
  const adjectives = [quality?.name, extraMod?.name]
    .filter(Boolean)
    .map(adj => inflectAdjective(adj, gender));

  const prefix = adjectives.length ? adjectives.join(' ') + ' ' : '';
  const affixes = [statAffix?.name, elementAffix?.name].filter(Boolean);
  const suffixAffix = affixes.length ? ' ' + affixes.join(' та ') : '';
  const suffixAbility = ability ? ` із присмаком ${ability.genitive}` : '';

  const fullName = `${prefix}${wType.name}${suffixAffix}${suffixAbility}`;
  const handsRequired = (wType.hands ?? 1) + (extraMod?.extraHands ?? 0);

  return {
    uid: generateUid('wpn'),
    category: 'weapon',
    typeId: wType.id,
    qualityId: quality?.id ?? null,
    extraModId: extraMod?.id ?? null,
    statAffixId: statAffix?.id ?? null,
    elementAffixId: elementAffix?.id ?? null,
    abilityId: ability?.id ?? null,
    name: fullName,
    dice: wType.dice,
    thrown: wType.thrown,
    thrownOnly: wType.thrownOnly,
    extraEffect: extraMod?.effect || null,
    elementDamageType: elementAffix?.damageType || null,
    handsRequired,
    equipped: false,
    boneUid: null
  };
}

export function generateArmor(options = {}) {
  const aType = rollLayer(ARMOR_TYPES, options.typeId);
  if (!aType) return null;

  const material = rollLayer(ARMOR_MATERIALS, options.materialId);
  const quality = rollLayer(ARMOR_QUALITIES, options.qualityId);
  const engraving = rollLayer(ARMOR_ENGRAVINGS, options.engravingId);
  const ability = rollLayer(APPENDIX_ABILITIES, options.abilityId);

  const gender = detectGender(aType.name);
  const adjectives = [material?.name, quality?.name]
    .filter(Boolean)
    .map(adj => inflectAdjective(adj, gender));

  const prefix = adjectives.length ? adjectives.join(' ') + ' ' : '';
  const suffixEngraving = engraving ? ` ${engraving.name.toLowerCase()}` : '';
  const suffixAbility = ability ? ` із присмаком ${ability.genitive}` : '';

  const fullName = `${prefix}${aType.name}${suffixEngraving}${suffixAbility}`;

  return {
    uid: generateUid('arm'),
    category: 'armor',
    typeId: aType.id,
    materialId: material?.id ?? null,
    qualityId: quality?.id ?? null,
    engravingId: engraving?.id ?? null,
    abilityId: ability?.id ?? null,
    name: fullName,
    equipSlot: aType.equipSlot,
    handsRequired: aType.handsRequired ?? 0,
    equipped: false,
    boneUid: null
  };
}

export function generatePotion(options = {}) {
  if (!POTIONS.length) return null;
  const potion = options.potionId
    ? POTIONS.find(p => p.id === options.potionId)
    : pickWeighted(POTIONS);

  return {
    uid: generateUid('pot'),
    category: 'potion',
    potionId: potion.id,
    name: potion.name,
    effect: potion.effect,
    identified: false
  };
}

export function generateLootBundle({ bones = 1, weapons = 1, armors = 1, potions = 1 } = {}) {
  const loot = { bones: [], items: [] };
  for (let i = 0; i < bones; i++) loot.bones.push(generateBone());
  for (let i = 0; i < weapons; i++) {
    const w = generateWeapon();
    if (w) loot.items.push(w);
  }
  for (let i = 0; i < armors; i++) {
    const a = generateArmor();
    if (a) loot.items.push(a);
  }
  for (let i = 0; i < potions; i++) {
    const p = generatePotion();
    if (p) loot.items.push(p);
  }
  return loot;
}