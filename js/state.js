import { GAME_CONSTANTS, SOULS, CLASSES, BONE_STATES } from './data.js';
import {
  destroyBoneAndPrune,
  canEquipItem,
  calculateCharacterStats,
  getAvailableParentBones
} from './engine.js';
import {
  generateUid,
  generateBone,
  generateWeapon,
  pickWeighted
} from './generator.js';

const STORAGE_KEY = 'skeleton_dnd_single_player_v1';

const defaultState = {
  character: null,
  shortRestsUsed: 0,
  inventory: {
    bones: [], // Запасні кістки в рюкзаку гравця
    items: []  // Зброя, броня, зілля в рюкзаку гравця
  },
  log: []
};

let state = loadState();
const listeners = new Set();

function notify() {
  saveState();
  for (const listener of listeners) {
    listener(state);
  }
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getState() {
  return state;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Помилка збереження у localStorage:', e);
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...defaultState,
        ...parsed,
        inventory: {
          bones: parsed.inventory?.bones || [],
          items: parsed.inventory?.items || []
        }
      };
    }
  } catch (e) {
    console.error('Помилка читання збереження:', e);
  }
  return structuredClone(defaultState);
}

function rollDiceExpression(expr) {
  const match = String(expr || '').match(/(\d+)\s*[кk]\s*(\d+)/i);
  if (!match) return { total: 0, rolls: [], formula: '' };

  const count = Number(match[1]);
  const sides = Number(match[2]);
  const rolls = [];
  let total = 0;

  for (let i = 0; i < count; i++) {
    const r = Math.floor(Math.random() * sides) + 1;
    rolls.push(r);
    total += r;
  }

  return { total, rolls, formula: `${count}к${sides}` };
}

export function addLog(message) {
  const time = new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  state.log = [{ id: generateUid('log'), time, message }, ...state.log].slice(0, 100);
  notify();
}

export function rollDie(sides) {
  const max = Number(sides);
  if (!Number.isFinite(max) || max < 2) return null;

  const result = Math.floor(Math.random() * max) + 1;
  let note = '';
  if ((max === 20 || max === 100) && result === max) {
    note = ' 🌟 (Крит!)';
  } else if ((max === 20 || max === 100) && result === 1) {
    note = ' 💀 (Провал!)';
  }

  addLog(`🎲 Кидок к${max}: випало <strong>${result}</strong>${note}`);
  return result;
}

export function generateCharacter({ name, soulId, classId, randomizeBones = true } = {}) {
  const chosenSoul = soulId ? SOULS.find(s => s.id === soulId) : pickWeighted(SOULS);
  const chosenClass = classId ? CLASSES.find(c => c.id === classId) : pickWeighted(CLASSES);

  const isNormis = chosenSoul?.onCreate?.type === 'full_normal_skeleton';
  const isGorynych = chosenSoul?.onCreate?.type === 'extra_neck_and_head';
  const isChampion = chosenSoul?.onCreate?.type === 'random_weapon';

  const boneOpts = (typeId, parentId = null, side = null) => ({
    typeId,
    parentId,
    side,
    sizeId: isNormis || !randomizeBones ? 3 : undefined,
    sourceId: isNormis || !randomizeBones ? 1 : undefined,
    stateId: 2
  });

  const torso = generateBone(boneOpts(3, null));
  const neck = generateBone(boneOpts(2, torso.uid));
  const head = generateBone(boneOpts(1, neck.uid));
  const pelvis = generateBone(boneOpts(4, torso.uid));
  const leftArm = generateBone({ ...boneOpts(5, torso.uid), attachSlot: 'leftArm' });
  const rightArm = generateBone({ ...boneOpts(6, torso.uid), attachSlot: 'rightArm' });
  const leftLeg = generateBone({ ...boneOpts(7, pelvis.uid), attachSlot: 'leftLeg' });
  const rightLeg = generateBone({ ...boneOpts(8, pelvis.uid), attachSlot: 'rightLeg' });

  const bones = [torso, neck, head, pelvis, leftArm, rightArm, leftLeg, rightLeg];

  if (isGorynych) {
    const neck2 = generateBone(boneOpts(2, torso.uid));
    const head2 = generateBone(boneOpts(1, neck2.uid));
    bones.push(neck2, head2);
  }

  const equipment = [];
  if (isChampion) {
    const wpn = generateWeapon();
    if (wpn) {
      wpn.equipped = true;
      equipment.push(wpn);
    }
  }

  const char = {
    uid: generateUid('char'),
    name: name?.trim() || 'Кістян',
    soulId: chosenSoul?.id ?? 1,
    classId: chosenClass?.id ?? 1,
    baseStats: { ...GAME_CONSTANTS.soulBase.stats },
    bones,
    equipment,
    abilityCharges: {},
    activeBuffs: [],
    hpCurrent: GAME_CONSTANTS.soulBase.hp
  };

  const computed = calculateCharacterStats(char);
  char.hpCurrent = computed.hpMax;

  state.character = char;
  state.shortRestsUsed = 0;
  state.inventory = { bones: [], items: [] };
  state.log = [];

  addLog(`💀 Створено скелета: ${char.name} (${chosenSoul?.name}, ${chosenClass?.name}).`);
  return char;
}

export function adjustHp(delta) {
  const char = state.character;
  if (!char) return;
  const { hpMax } = calculateCharacterStats(char);
  char.hpCurrent = Math.max(0, Math.min(hpMax, (char.hpCurrent ?? hpMax) + delta));
  notify();
}

export function changeBoneState(boneUid, delta) {
  const char = state.character;
  if (!char) return;

  const bone = char.bones.find(b => b.uid === boneUid);
  if (!bone) return;

  const minState = Math.min(...BONE_STATES.map(s => s.id));
  const maxState = Math.max(...BONE_STATES.map(s => s.id));
  const nextStateId = bone.stateId + delta;

  if (nextStateId < minState) {
    return destroyBone(boneUid);
  }

  bone.stateId = Math.min(maxState, nextStateId);
  notify();
}

export function destroyBone(boneUid) {
  const char = state.character;
  if (!char) return;

  const targetBone = char.bones.find(b => b.uid === boneUid);
  if (!targetBone) return;

  const { bones, detachedBones, droppedEquipment } = destroyBoneAndPrune(char, boneUid);

  char.bones = bones;
  const droppedUids = new Set(droppedEquipment.map(i => i.uid));
  char.equipment = char.equipment.filter(i => !droppedUids.has(i.uid));

  for (const b of detachedBones) {
    state.inventory.bones.push({ ...b, parentId: null });
  }
  for (const item of droppedEquipment) {
    state.inventory.items.push({ ...item, equipped: false, boneUid: null });
  }

  addLog(
    `💥 Знищено «${targetBone.name}»` +
    (detachedBones.length ? ` (відпало в рюкзак: ${detachedBones.length} кіст.)` : '') +
    (droppedEquipment.length ? ` (знято речей: ${droppedEquipment.length})` : '') + '.'
  );
}

export function attachBoneFromInventory(invBoneUid, parentBoneUid, targetSlotName = null) {
  const char = state.character;
  const idx = state.inventory.bones.findIndex(b => b.uid === invBoneUid);
  if (!char || idx === -1) return { ok: false, reason: 'Кістку не знайдено.' };

  const bone = state.inventory.bones[idx];
  const validParents = getAvailableParentBones(char.bones, bone.typeId);

  if (validParents.length === 0) {
    return { ok: false, reason: 'На скелеті немає вільного слота для цієї кістки.' };
  }

  const chosenParent = (parentBoneUid && targetSlotName)
    ? validParents.find(p => p.parentUid === parentBoneUid && p.slotName === targetSlotName)
    : (parentBoneUid ? validParents.find(p => p.parentUid === parentBoneUid) : validParents[0]);

  if (!chosenParent) {
    return { ok: false, reason: 'Обрана кістка не підходить для кріплення.' };
  }

  state.inventory.bones.splice(idx, 1);
  bone.parentId = chosenParent.parentUid;
  bone.attachSlot = chosenParent.slotName;
  char.bones.push(bone);

  addLog(`🦴 Прикручено «${bone.name}».`);
  return { ok: true };
}

export function addToInventory({ bones = [], items = [] }) {
  const cap = getInventoryCapacity(state.character);
  const incomingCount = bones.length + items.length;

  if (cap.used + incomingCount > cap.max) {
    addLog(`⚠️ Недостатньо місця в інвентарі (${cap.used}/${cap.max} слотів за модифікатором Статури)! Звільніть місце або підвищте Статуру.`);
    return false;
  }

  state.inventory.bones.push(...bones);
  state.inventory.items.push(...items);
  addLog(`🎒 Додано в інвентар: кісток — ${bones.length}, предметів — ${items.length}.`);
  return true;
}

export function equipItemFromInventory(itemUid, targetBoneUid = null) {
  const char = state.character;
  const idx = state.inventory.items.findIndex(i => i.uid === itemUid);
  if (!char || idx === -1) return { ok: false, reason: 'Предмет не знайдено.' };

  const item = { ...state.inventory.items[idx], equipped: true, boneUid: targetBoneUid };
  const check = canEquipItem(char, item);
  if (!check.ok) return check;

  state.inventory.items.splice(idx, 1);
  char.equipment.push(item);

  addLog(`🛡️ Надіто «${item.name}».`);
  return { ok: true };
}

export function unequipItemToInventory(itemUid) {
  const char = state.character;
  if (!char) return;

  const idx = char.equipment.findIndex(i => i.uid === itemUid);
  if (idx === -1) return;

  const [item] = char.equipment.splice(idx, 1);
  state.inventory.items.push({ ...item, equipped: false, boneUid: null });

  const updatedStats = calculateCharacterStats(char);
  const nextCharges = {};
  for (const ab of updatedStats.activeAbilities) {
    if (ab.maxCharges > 0) {
      nextCharges[ab.id] = ab.currentCharges;
    }
  }
  char.abilityCharges = nextCharges;

  addLog(`🎒 Знято «${item.name}» в інвентар.`);
}

export function drinkPotionFromInventory(itemUid) {
  const idx = state.inventory.items.findIndex(i => i.uid === itemUid && i.category === 'potion');
  if (idx === -1) return;

  const [potion] = state.inventory.items.splice(idx, 1);
  const char = state.character;
  let rollDetails = '';

  if (char) {
    const { hpMax } = calculateCharacterStats(char);
    const prevHp = char.hpCurrent ?? hpMax;
    const effectText = String(potion.effect || '');
    const isHealPotion = potion.healDice || /відновлює\s+\d+\s*[кk]\s*\d+\s*хп/i.test(effectText);
    const isSelfDamagePotion = /урону по собі/i.test(effectText);

    if (isHealPotion) {
      const roll = rollDiceExpression(potion.healDice || effectText);
      if (roll.total > 0) {
        char.hpCurrent = Math.min(hpMax, prevHp + roll.total);
        const healedActual = char.hpCurrent - prevHp;
        const rollsStr = roll.rolls.length > 1 ? ` [${roll.rolls.join(' + ')}]` : '';
        rollDetails = ` 🎲 ${roll.formula} = ${roll.total}${rollsStr} → ❤️ +${healedActual} ХП (${char.hpCurrent}/${hpMax}).`;
      }
    } else if (isSelfDamagePotion) {
      const roll = rollDiceExpression(effectText);
      if (roll.total > 0) {
        char.hpCurrent = Math.max(0, prevHp - roll.total);
        rollDetails = ` 🎲 ${roll.formula} = ${roll.total} → 💔 −${roll.total} ХП (${char.hpCurrent}/${hpMax}).`;
      }
    } else if (/як після довгого відпочинку/i.test(effectText)) {
      char.hpCurrent = hpMax;
      rollDetails = ` ❤️ ХП повністю відновлено (${char.hpCurrent}/${hpMax}).`;
    }
  }

  addLog(`🧪 Випито невідоме зілля — це «${potion.name}»! Ефект: ${potion.effect}${rollDetails}`);
}

export function dropFromInventory(kind, uid) {
  if (kind === 'bone') {
    state.inventory.bones = state.inventory.bones.filter(b => b.uid !== uid);
  } else {
    state.inventory.items = state.inventory.items.filter(i => i.uid !== uid);
  }
  notify();
}

export function adjustAbilityCharge(abilityId, delta) {
  const char = state.character;
  if (!char) return;

  const stats = calculateCharacterStats(char);
  const ability = stats.activeAbilities.find(a => a.id === abilityId);
  if (!ability || ability.maxCharges === 0) return;

  const current = ability.currentCharges;
  char.abilityCharges[abilityId] = Math.max(0, Math.min(ability.maxCharges, current + delta));
  notify();
}

export function restCharacter(type = 'long') {
  const char = state.character;
  if (!char) return false;

  if (type === 'short') {
    const maxShort = GAME_CONSTANTS.limits.shortRestsMax ?? 2;
    if ((state.shortRestsUsed || 0) >= maxShort) {
      addLog(`⚠️ Ліміт перекурів (${maxShort}/${maxShort}) вичерпано!`);
      return false;
    }
    state.shortRestsUsed = (state.shortRestsUsed || 0) + 1;
  } else {
    state.shortRestsUsed = 0;
  }

  const stats = calculateCharacterStats(char);
  let shortRestHealed = 0;

  if (type === 'long') {
    char.hpCurrent = stats.hpMax;
  } else {
    const prevHp = char.hpCurrent ?? stats.hpMax;
    const halfMaxHp = Math.floor(stats.hpMax / 2);
    char.hpCurrent = Math.min(stats.hpMax, prevHp + halfMaxHp);
    shortRestHealed = char.hpCurrent - prevHp;
  }

  for (const ab of stats.activeAbilities) {
    if (ab.maxCharges === 0) continue;
    if (type === 'long' && (ab.resetOn === 'long' || ab.resetOn === 'short')) {
      char.abilityCharges[ab.id] = ab.maxCharges;
    } else if (type === 'short' && ab.resetOn === 'short') {
      char.abilityCharges[ab.id] = ab.maxCharges;
    }
  }

  addLog(type === 'long'
    ? '⛺ Довгий відпочинок (ХП та всі заряди відновлено).'
    : `🔥 Перекур (${state.shortRestsUsed}/${GAME_CONSTANTS.limits.shortRestsMax}): ❤️ +${shortRestHealed} ХП (${char.hpCurrent}/${stats.hpMax}).`
  );
  return true;
}

export function exportStateJson() {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (!parsed || typeof parsed !== 'object' || !parsed.character) {
    throw new Error('Некоректний файл збереження скелета.');
  }
  state = {
    ...defaultState,
    ...parsed,
    inventory: {
      bones: parsed.inventory?.bones || [],
      items: parsed.inventory?.items || []
    }
  };
  notify();
}

export function getInventoryCapacity(char) {
  if (!char) return { used: 0, max: 0, isOverloaded: false };
  const calc = calculateCharacterStats(char);
  const max = Math.max(GAME_CONSTANTS.limits.inventoryMin, calc.statMods.con);
  const used = state.inventory.bones.length + state.inventory.items.length;
  return {
    used,
    max,
    isOverloaded: used > max
  };
}