// js/ui.js

import {
  GAME_CONSTANTS,
  SOULS,
  CLASSES,
  BONE_STATES,
  BONE_SIZES,
  BONE_TYPES,
  ARMOR_TYPES,
  APPENDIX_ABILITIES,
  WEAPON_TYPES,
  WEAPON_EXTRA_MODS,
  ELEMENT_AFFIXES
} from './data.js';
import {
  calculateCharacterStats,
  getAvailableParentBones,
  getBoneBonusSummary,
  getItemBonusSummary,
  getSkeletonAttachmentSummary,
  canEquipItem
} from './engine.js';
import { generateBone, generateWeapon, generateArmor, generatePotion } from './generator.js';
import {
  getState,
  subscribe,
  generateCharacter,
  adjustHp,
  changeBoneState,
  destroyBone,
  attachBoneFromInventory,
  addToInventory,
  equipItemFromInventory,
  unequipItemToInventory,
  throwEquippedWeapon,
  drinkPotionFromInventory,
  dropFromInventory,
  adjustAbilityCharge,
  restCharacter,
  exportStateJson,
  importStateJson,
  getInventoryCapacity,
  rollDie,
  setLootDropHandler
} from './state.js';
import {
  buildHeadSvg,
  buildNeckSvg,
  buildTorsoSvg,
  buildArmSvg,
  buildPelvisSvg,
  buildLegSvg
} from './svg-builder.js';
import {
  buildWeaponSvg,
  buildMultiHandGripLines,
  buildMultiHandGripMarkers
} from './svg-weapon.js';
import { connectPlayerToLobby, sendDroppedLootToDm, isFirebaseConfigured } from './sync.js';

let selectedBoneUid = null;

const STAT_LABELS = {
  str: 'СИЛ', dex: 'СПР', con: 'СТА', int: 'ІНТ', wis: 'МУД', cha: 'ХАР'
};

const ACTION_TYPE_ICONS = {
  'Магія': '🔮',
  'Фокус': '✨',
  'Властивість класу': '⚔️',
  'Пасивна властивість': '🛡️'
};

const ELEMENT_ICONS = {
  'Отрута': '🧪',
  'Вогонь': '🔥',
  'Холод': '❄️',
  'Психічна': '🧠',
  'Блискавка': '⚡',
  'Кислота': '🧫',
  'Промениста': '☀️',
  'Некротична': '💀',
  'Силова': '💫',
  'Звук': '🔊'
};

const ABILITIES_BY_ID = Object.fromEntries(APPENDIX_ABILITIES.items.map(a => [a.id, a]));
const WEAPON_TYPES_BY_NAME = Object.fromEntries(WEAPON_TYPES.items.map(w => [w.name, w]));
const WEAPON_TYPES_BY_ID = Object.fromEntries(WEAPON_TYPES.items.map(w => [w.id, w]));
const EXTRA_MODS_BY_ID = Object.fromEntries(WEAPON_EXTRA_MODS.items.map(m => [m.id, m]));
const ELEMENT_AFFIXES_BY_ID = Object.fromEntries(ELEMENT_AFFIXES.items.map(e => [e.id, e]));

const ARM_TYPE_IDS = [5, 6];
const LEG_TYPE_IDS = [7, 8];
const BONE_TYPE_TO_SLOT = { 1: 'head', 3: 'torso', 4: 'pelvis', 5: 'arm', 6: 'arm' };

function isArmBone(b) {
  return ARM_TYPE_IDS.includes(b.typeId);
}

function isLegBone(b) {
  return LEG_TYPE_IDS.includes(b.typeId);
}

function isLeftSideArm(arm) {
  return arm.attachSlot ? arm.attachSlot === 'leftArm' : arm.typeId === 5;
}

function isLeftSideLeg(leg) {
  return leg.attachSlot ? leg.attachSlot === 'leftLeg' : leg.typeId === 7;
}

function fmtMod(n) {
  return n >= 0 ? `+${n}` : `${n}`;
}

function formatDiceText(text) {
  if (!text) return '';
  return String(text).replace(/(^|[^\p{L}\d])(\d+к\d+)/gu, '$1🎲 $2');
}

function getActionTypeEmoji(type) {
  return ACTION_TYPE_ICONS[type] || '📜';
}

function getElementEmoji(damageType) {
  return ELEMENT_ICONS[damageType] || '✨';
}

function parseDiceAvg(diceStr) {
  const m = String(diceStr || '1к4').match(/(\d+)\s*[кk]\s*(\d+)/i);
  if (!m) return 1;
  const count = Number(m[1]);
  const sides = Number(m[2]);
  return count * ((sides + 1) / 2);
}

function resolveWeaponMeta(item) {
  if (item.typeId && WEAPON_TYPES_BY_ID[item.typeId]) {
    return WEAPON_TYPES_BY_ID[item.typeId];
  }
  return Object.values(WEAPON_TYPES_BY_NAME).find(wt => item.name?.includes(wt.name)) || null;
}

function resolveWeaponElement(item) {
  if (item.elementId && ELEMENT_AFFIXES_BY_ID[item.elementId]) {
    return ELEMENT_AFFIXES_BY_ID[item.elementId];
  }
  if (item.elementAffix && typeof item.elementAffix === 'object') {
    return item.elementAffix;
  }
  return ELEMENT_AFFIXES.items.find(el => item.name?.includes(el.name)) || null;
}

function getWeaponExtraEffectText(item) {
  if (item.extraEffect) return item.extraEffect;
  if (item.extraModId && EXTRA_MODS_BY_ID[item.extraModId]) {
    return EXTRA_MODS_BY_ID[item.extraModId].effect;
  }
  const foundMod = WEAPON_EXTRA_MODS.items.find(m => item.name?.includes(m.name));
  return foundMod ? foundMod.effect : '';
}

function buildWeaponEntriesForActions(char, calc, state) {
  const equippedWeapons = (char.equipment || []).filter(i => i.equipped && i.category === 'weapon');
  const invWeapons = (state.inventory?.items || []).filter(i => i.category === 'weapon');
  const invBones = state.inventory?.bones || [];

  const strMod = calc.statMods.str || 0;
  const dexMod = calc.statMods.dex || 0;
  const globalDmgBonus = calc.damageBonus || 0;
  const isMonk = char.classId === 5;

  const evaluateWeapon = (item, forceThrown = false) => {
    const meta = resolveWeaponMeta(item);
    const element = resolveWeaponElement(item);
    const isThrownOnly = Boolean(item.thrownOnly ?? meta?.thrownOnly);
    const isThrown = Boolean(forceThrown || item.thrown || meta?.thrown || isThrownOnly);
    const hands = Number(item.handsRequired || meta?.hands || 1);

    let statMod = strMod;
    let statName = 'СИЛ';

    if (isThrownOnly) {
      statMod = dexMod;
      statName = 'СПР';
    } else if (isThrown || isMonk || item.finesse) {
      if (dexMod > strMod) {
        statMod = dexMod;
        statName = 'СПР';
      }
    }

    const rawItemDmgMod = Number(item.modifiers?.damage || 0);
    const elementDmg = Number(element?.modifiers?.damage || 0);
    const elementIcon = element ? getElementEmoji(element.damageType) : '';

    const hasMergedElementMod = Boolean(element && item.modifiers && Object.prototype.hasOwnProperty.call(item.modifiers, 'damage') && rawItemDmgMod >= elementDmg && !item.separateElementDamage);
    const qualityDmgMod = hasMergedElementMod ? (rawItemDmgMod - elementDmg) : rawItemDmgMod;

    const itemAtkMod = Number(item.modifiers?.attack || 0);
    const baseDmgMod = statMod + qualityDmgMod + globalDmgBonus;
    const totalDmgMod = baseDmgMod + elementDmg;
    const hitBonus = statMod + itemAtkMod;
    const avgScore = parseDiceAvg(item.dice) + totalDmgMod;

    const basePart = baseDmgMod === 0
      ? `🎲 ${item.dice}`
      : `🎲 ${item.dice} ${baseDmgMod > 0 ? `+ ${baseDmgMod}` : `− ${Math.abs(baseDmgMod)}`}`;

    const elementPart = element && elementDmg !== 0
      ? ` ${elementDmg > 0 ? `+ ${elementDmg}` : `− ${Math.abs(elementDmg)}`} ${elementIcon} ${element.damageType}`
      : (element ? ` (${elementIcon} ${element.damageType})` : '');

    const dmgFormula = `${basePart}${elementPart}`;

    const modBreakdown = [
      `${statName} ${fmtMod(statMod)}`,
      qualityDmgMod !== 0 ? `зброя ${fmtMod(qualityDmgMod)}` : null,
      element && elementDmg !== 0 ? `${elementIcon} ${element.damageType} ${fmtMod(elementDmg)}` : null,
      globalDmgBonus !== 0 ? `бонус ${fmtMod(globalDmgBonus)}` : null
    ].filter(Boolean).join(', ');

    return {
      uid: item.uid,
      name: item.name,
      dice: item.dice,
      hands,
      isThrown,
      isThrownOnly,
      isEquipped: Boolean(item.equipped),
      dmgFormula,
      modBreakdown,
      hitBonus,
      avgScore,
      extraEffect: getWeaponExtraEffectText(item),
      kind: isThrown ? 'thrown_weapon' : (hands >= 2 ? 'two_hand' : 'one_hand')
    };
  };

  const entries = [];

  if (equippedWeapons.length === 0) {
    const fistDice = isMonk ? '1к4' : '1к1';
    const fistStatMod = isMonk ? Math.max(strMod, dexMod) : strMod;
    const fistStatName = isMonk && dexMod > strMod ? 'СПР' : 'СИЛ';
    const totalDmg = fistStatMod + globalDmgBonus;
    const dmgFormula = totalDmg === 0
      ? `🎲 ${fistDice}`
      : `🎲 ${fistDice} ${totalDmg > 0 ? `+ ${totalDmg}` : `− ${Math.abs(totalDmg)}`}`;

    entries.push({
      uid: 'fist',
      icon: '👊',
      tag: 'Без зброї',
      name: 'Кулак',
      dmgFormula,
      modBreakdown: `${fistStatName} ${fmtMod(fistStatMod)}${globalDmgBonus !== 0 ? `, бонус ${fmtMod(globalDmgBonus)}` : ''}`,
      hitBonus: fistStatMod,
      extraEffect: '',
      throwAction: null
    });
  } else {
    const evaluatedEquipped = equippedWeapons.map(w => evaluateWeapon(w, false));

    const twoHanded = evaluatedEquipped
      .filter(w => w.hands >= 2)
      .sort((a, b) => b.avgScore - a.avgScore);

    if (twoHanded.length > 0) {
      const best2H = twoHanded[0];
      entries.push({
        uid: best2H.uid,
        icon: '⚔️',
        tag: `Дворучна (${best2H.hands} р.)`,
        name: best2H.name,
        dmgFormula: best2H.dmgFormula,
        modBreakdown: best2H.modBreakdown,
        hitBonus: best2H.hitBonus,
        extraEffect: best2H.extraEffect,
        throwAction: best2H.isThrown
          ? { label: '💥 Кинути з руки', attr: `data-throw-hand="${best2H.uid}"` }
          : null
      });
    }

    const oneHanded = evaluatedEquipped
      .filter(w => w.hands === 1 && !w.isThrownOnly)
      .sort((a, b) => b.avgScore - a.avgScore)
      .slice(0, 2);

    oneHanded.forEach((w, idx) => {
      entries.push({
        uid: w.uid,
        icon: '🗡️',
        tag: oneHanded.length > 1 ? `Одноручна #${idx + 1}` : 'Одноручна',
        name: w.name,
        dmgFormula: w.dmgFormula,
        modBreakdown: w.modBreakdown,
        hitBonus: w.hitBonus,
        extraEffect: w.extraEffect,
        throwAction: w.isThrown
          ? { label: '💥 Кинути з руки', attr: `data-throw-hand="${w.uid}"` }
          : null
      });
    });

    const thrownCandidates = [
      ...equippedWeapons.filter(w => {
        const meta = resolveWeaponMeta(w);
        return Boolean(w.thrown || w.thrownOnly || meta?.thrown || meta?.thrownOnly);
      }).map(w => evaluateWeapon(w, true)),
      ...invWeapons.filter(w => {
        const meta = resolveWeaponMeta(w);
        return Boolean(w.thrown || w.thrownOnly || meta?.thrown || meta?.thrownOnly);
      }).map(w => evaluateWeapon(w, true))
    ].sort((a, b) => b.avgScore - a.avgScore);

    if (thrownCandidates.length > 0) {
      const bestThrown = thrownCandidates[0];
      const alreadyShown = entries.some(e => e.uid === bestThrown.uid);
      if (!alreadyShown) {
        entries.push({
          uid: bestThrown.uid,
          icon: '🏹',
          tag: 'Метальна',
          name: bestThrown.name,
          dmgFormula: bestThrown.dmgFormula,
          modBreakdown: bestThrown.modBreakdown,
          hitBonus: bestThrown.hitBonus,
          extraEffect: bestThrown.extraEffect,
          throwAction: bestThrown.isEquipped
            ? { label: '💥 Кинути з руки', attr: `data-throw-hand="${bestThrown.uid}"` }
            : { label: '💥 Кинути з інвентаря', attr: `data-throw-inv="item" data-drop-uid="${bestThrown.uid}"` }
        });
      }
    }
  }

  const hasAnyThrownWeapon = [...equippedWeapons, ...invWeapons].some(w => {
    const meta = resolveWeaponMeta(w);
    return Boolean(w.thrown || w.thrownOnly || meta?.thrown || meta?.thrownOnly);
  });

  if (!hasAnyThrownWeapon && invBones.length > 0) {
    const bone = invBones[0];
    const totalDmg = dexMod + globalDmgBonus;
    const dmgFormula = totalDmg === 0
      ? '🎲 1к4'
      : `🎲 1к4 ${totalDmg > 0 ? `+ ${totalDmg}` : `− ${Math.abs(totalDmg)}`}`;

    entries.push({
      uid: `bone_throw_${bone.uid}`,
      icon: '🦴',
      tag: 'Метальна (кістка)',
      name: bone.name,
      dmgFormula,
      modBreakdown: `СПР ${fmtMod(dexMod)}${globalDmgBonus !== 0 ? `, бонус ${fmtMod(globalDmgBonus)}` : ''}`,
      hitBonus: dexMod,
      extraEffect: 'Імпровізована метальна зброя з інвентаря (1к4).',
      throwAction: {
        label: '💥 Кинути кістку',
        attr: `data-throw-inv="bone" data-drop-uid="${bone.uid}"`
      }
    });
  }

  return entries;
}

function isAbilityAllowedForClass(ab, cls, soul) {
  if (!cls) return true;

  const meta = ABILITIES_BY_ID[ab.id] || ab;
  const classIds = meta.classIds;

  if (!Array.isArray(classIds) || classIds.length === 0) return true;
  if (classIds.includes(cls.id)) return true;

  if (Array.isArray(soul?.ignoreClassRequirementsFor)) {
    const ignoredClassIds = CLASSES
      .filter(c => soul.ignoreClassRequirementsFor.includes(c.name))
      .map(c => c.id);
    if (classIds.some(id => ignoredClassIds.includes(id))) {
      return true;
    }
  }

  return false;
}

// ==========================================
// СИНХРОНІЗАЦІЯ З ГРОБНИЦЕЮ МАЙСТРА (FIREBASE)
// ==========================================

const LOBBY_STORAGE_KEY = 'dark_lord_player_lobby_code';
let activeLobbySession = null;

setLootDropHandler((payload) => {
  if (!activeLobbySession?.code) return false;
  sendDroppedLootToDm(activeLobbySession.code, payload);
  return true;
});

function handleIncomingDmCommand(cmd) {
  if (!cmd || !cmd.type) return;

  switch (cmd.type) {
    case 'HP_DELTA':
      adjustHp(Number(cmd.delta || 0));
      break;

    case 'BONE_STATE':
      changeBoneState(cmd.boneUid, Number(cmd.delta || 0));
      break;

    case 'BONE_DESTROY':
      destroyBone(cmd.boneUid);
      break;

    case 'GIVE_LOOT':
      if (cmd.bone) {
        addToInventory({ bones: [cmd.bone] });
      } else if (cmd.item) {
        addToInventory({ items: [cmd.item] });
      }
      break;

    case 'PARTY_REST':
      restCharacter(cmd.restType === 'long' ? 'long' : 'short');
      break;
  }
}

function updateLobbyUiStatus({ connected, code, error }) {
  const dot = document.getElementById('lobbyDot');
  const btnLabel = document.getElementById('lobbyBtnLabel');
  const statusText = document.getElementById('lobbyStatusText');
  const inputCode = document.getElementById('inputLobbyCode');
  const btnConnect = document.getElementById('btnConnectLobby');
  const btnDisconnect = document.getElementById('btnDisconnectLobby');

  if (dot) dot.classList.toggle('connected', Boolean(connected));

  if (btnLabel) {
    btnLabel.textContent = connected
      ? `⚰️ Гробниця: ${code}`
      : '⚰️ Гробниця (Лобі): Офлайн';
  }

  if (inputCode) inputCode.disabled = Boolean(connected);
  if (btnConnect) btnConnect.hidden = Boolean(connected);
  if (btnDisconnect) btnDisconnect.hidden = !connected;

  if (statusText) {
    if (error) {
      statusText.innerHTML = `<span style="color: var(--danger);">⚠️ ${error}</span>`;
    } else if (connected) {
      statusText.innerHTML = `<span style="color: var(--success);">🟢 Підключено до гробниці <strong>${code}</strong>.</span> Зміни синхронізуються автоматично.`;
    } else {
      statusText.textContent = 'Введи код гробниці від Майстра, щоб синхронізувати перекури, довгий відпочинок та роздачу луту.';
    }
  }
}

function joinPlayerLobby(rawCode) {
  const cleanCode = String(rawCode || '').trim().toUpperCase();
  const inputCode = document.getElementById('inputLobbyCode');

  if (!cleanCode) {
    updateLobbyUiStatus({
      connected: false,
      error: 'Спочатку введи номер гробниці (наприклад, SKEL-666).'
    });
    inputCode?.focus();
    return;
  }

  if (activeLobbySession) {
    activeLobbySession.disconnect();
    activeLobbySession = null;
  }

  activeLobbySession = connectPlayerToLobby(
    cleanCode,
    () => getState(),
    handleIncomingDmCommand,
    (status) => {
      updateLobbyUiStatus(status);
      if (status.connected) {
        localStorage.setItem(LOBBY_STORAGE_KEY, cleanCode);
      }
    }
  );
}

function render() {
  const state = getState();
  const char = state.character;

  if (activeLobbySession && char) {
    activeLobbySession.pushState(state);
  }

  const counterEl = document.getElementById('shortRestCounter');
  if (counterEl) {
    counterEl.textContent = `${state.shortRestsUsed || 0}/${GAME_CONSTANTS.limits.shortRestsMax}`;
  }

  renderCharacterSheet(char, state);
  renderSkeletonPanel(char);
  renderInventoryPanel(state, char);
  renderLogPanel(state);
}

function renderCharacterSheet(char, state) {
  const container = document.getElementById('characterSheet');
  if (!char) {
    container.innerHTML = `<div class="card"><p class="muted">Скелета ще немає. Натисни «🎲 Створити / Перегенерувати».</p></div>`;
    return;
  }

  const calc = calculateCharacterStats(char);
  const soul = SOULS.find(s => s.id === char.soulId);
  const cls = CLASSES.find(c => c.id === char.classId);

  const statsHtml = Object.entries(STAT_LABELS).map(([key, label]) => `
    <div class="stat-box">
      <div class="label">${label}</div>
      <div class="mod">${fmtMod(calc.statMods[key])}</div>
      <div class="val">${calc.stats[key]}</div>
    </div>
  `).join('');

  const setsHtml = calc.activeSets.length
    ? calc.activeSets.map(s => `<span class="badge badge-set" title="${s.description}">✨ ${s.name}</span>`).join(' ')
    : `<span class="muted">Активних сетів кісток немає</span>`;

  const weaponEntries = buildWeaponEntriesForActions(char, calc, state);
  const weaponsHtml = weaponEntries.map(w => `
    <div class="list-item" style="flex-direction:column;align-items:stretch;gap:4px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <span>${w.icon}</span>
          <strong>${w.name}</strong>
          <span class="badge">${w.tag}</span>
        </div>
        ${w.throwAction ? `
          <button class="btn btn-sm" ${w.throwAction.attr} title="Викинути / кинути зброю">${w.throwAction.label}</button>
        ` : ''}
      </div>
      <div class="muted" style="font-size:12px">
        Урон: <strong>${w.dmgFormula}</strong> <span style="opacity:0.8">(${w.modBreakdown})</span>
• 🎯 Попадання: <strong>${fmtMod(w.hitBonus)}</strong>
      </div>
      ${w.extraEffect ? `
        <div style="font-size:11px;color:var(--accent)">✨ ${w.extraEffect}</div>
      ` : ''}
    </div>
  `).join('');

  const classAbilities = calc.activeAbilities.filter(ab => isAbilityAllowedForClass(ab, cls, soul));

  const abilitiesHtml = classAbilities.map(ab => {
    const meta = ABILITIES_BY_ID[ab.id] || ab;
    const typeEmoji = getActionTypeEmoji(meta.type);
    const defenseText = formatDiceText(meta.defenseOrCheck);
    const impactText = formatDiceText(meta.impact);
    const damageTypeBadge = meta.damageType && meta.damageType !== 'Без шкоди'
      ? ` • ${getElementEmoji(meta.damageType)} ${meta.damageType}`
      : '';

    return `
      <details class="list-item" style="display:block">
        <summary style="list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span title="${meta.type}" style="font-size:14px">${typeEmoji}</span>
              <strong>${meta.name}</strong>
              ${ab.stackCount > 1 ? `<span class="badge">x${ab.stackCount}</span>` : ''}
            </div>
            <div class="muted" style="font-size:12px;margin-top:2px">
              ${defenseText} • <strong>${impactText}</strong>${damageTypeBadge}
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
            ${ab.maxCharges > 0 ? `
              <div style="display:flex;align-items:center;gap:4px" onclick="event.preventDefault()">
                <button class="btn btn-sm" data-charge="${ab.id}" data-delta="-1">−</button>
                <strong style="font-size:12px">${ab.currentCharges}/${ab.maxCharges}</strong>
                <button class="btn btn-sm" data-charge="${ab.id}" data-delta="1">+</button>
              </div>
            ` : ''}
            <span class="badge" title="Розгорнути / згорнути опис" style="user-select:none">▾</span>
          </div>
        </summary>

        <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
          <div style="font-size:12px;line-height:1.45">${formatDiceText(meta.description)}</div>
          <div class="muted" style="font-size:11px;margin-top:4px">
            Тип: ${meta.type} • Джерела: ${ab.sources.join(', ')}
          </div>
        </div>
      </details>
    `;
  }).join('');

  container.innerHTML = `
    <div class="card">
      <div style="margin-bottom:8px">
        <h3 style="margin:0">${char.name}</h3>
        <div class="muted">Душа: <strong>${soul?.name}</strong> • Клас: <strong>${cls?.name}</strong></div>
      </div>
      <div class="muted" style="margin-bottom:10px">${soul?.description || ''}</div>

      <div class="vitals-bar">
        <div>
          ❤️ ХП: <strong>${calc.hpCurrent} / ${calc.hpMax}</strong>
          <button class="btn btn-sm" data-hp="-1">−1</button>
          <button class="btn btn-sm" data-hp="1">+1</button>
        </div>
        <div>🛡️ КБ: <strong>${calc.ac}</strong></div>
        <div>👟 Хід: <strong>${calc.speed} м</strong></div>
        <div>✋ Руки: <strong>${calc.handsSummary.usedHands}/${calc.handsSummary.totalHands}</strong></div>
      </div>

      <div class="vitals-bar">
        <div>🎯 Скл. заклять: <strong>${calc.spellSaveDC}</strong></div>
        <div>⚡ Атака закляттям: <strong>${fmtMod(calc.spellAttackBonus)}</strong></div>
      </div>

      <div class="stats-grid">${statsHtml}</div>
      <div style="margin-top:10px">${setsHtml}</div>
    </div>

    <div class="card">
      <h3>📜 Дії</h3>
      <div style="margin-bottom:8px">${weaponsHtml}</div>
      ${abilitiesHtml || '<div class="muted">Немає додаткових класових дій</div>'}
    </div>
  `;
}

const BONE_SIZES_BY_ID = Object.fromEntries(BONE_SIZES.items.map(s => [s.id, s]));

function getBoneScale(bone) {
  const sz = bone ? BONE_SIZES_BY_ID[bone.sizeId] : null;
  return {
    len: sz?.lengthScale ?? 1,
    wid: sz?.widthScale ?? 1
  };
}

function getCenterFirstOffsets(count) {
  if (count <= 0) return [];
  const offsets = [];
  if (count % 2 === 1) {
    offsets.push(0);
    for (let step = 1; offsets.length < count; step++) {
      offsets.push(-step);
      if (offsets.length < count) offsets.push(step);
    }
  } else {
    for (let step = 0.5; offsets.length < count; step += 1) {
      offsets.push(-step);
      if (offsets.length < count) offsets.push(step);
    }
  }
  return offsets;
}

function renderVisualSkeletonContent(char, bones, eq, freeSlots) {
  if (!bones.some(b => b.uid === selectedBoneUid)) {
    selectedBoneUid = bones[0]?.uid || null;
  }

  const torsos = bones.filter(b => b.typeId === 3);
  const pelvises = bones.filter(b => b.typeId === 4);
  const necks = bones.filter(b => b.typeId === 2);
  const heads = bones.filter(b => b.typeId === 1);
  const arms = bones.filter(isArmBone);
  const legs = bones.filter(isLegBone);

  const hasFreeSlot = (typeId) => freeSlots.some(s => s.typeId === typeId);
  const hasArmorOn = (boneUid) =>
    eq.some(item => item.equipped && item.category === 'armor' && item.equipSlot !== 'hand' && item.boneUid === boneUid);

  const getHandItem = (armUid) =>
    eq.find(item => item.equipped && (item.category === 'weapon' || item.equipSlot === 'hand') && item.boneUid === armUid);

  const bgLinksLayer = [];
  const skeletonLayer = [];
  const weaponLayer = [];
  const handAnchors = new Map();

  // 1. ТОРСИ
  const orderedTorsos = [...torsos].sort((a, b) => {
    if (b.parentId === a.uid) return -1;
    if (a.parentId === b.uid) return 1;
    return 0;
  });

  const torsoMetaMap = new Map();
  let currentTorsoBottomY = 169;

  if (orderedTorsos.length > 0) {
    orderedTorsos.forEach((t) => {
      const { len, wid } = getBoneScale(t);
      const halfH = 34 * len;
      const halfW = 28 * wid;
      const ty = currentTorsoBottomY - halfH;
      currentTorsoBottomY = ty - halfH;

      torsoMetaMap.set(t.uid, { y: ty, halfH, halfW });
      const sel = t.uid === selectedBoneUid ? 'selected' : '';

      skeletonLayer.push(`
        <g class="svg-bone bone-state-${t.stateId} ${sel}" data-select-bone="${t.uid}" transform="translate(150, ${ty})">
          ${buildTorsoSvg(t, { halfW, halfH, len, wid })}
          ${hasArmorOn(t.uid) ? `<rect class="svg-armor-overlay" x="${-halfW - 4}" y="${-halfH + 4}" width="${(halfW + 4) * 2}" height="${(halfH - 4) * 2}" rx="8" />` : ''}
        </g>
      `);
    });
  } else if (hasFreeSlot(3)) {
    skeletonLayer.push(`<rect class="svg-empty-slot" x="122" y="105" width="56" height="60" rx="8" />`);
  }

  const topTorsoMeta = orderedTorsos.length > 0
    ? torsoMetaMap.get(orderedTorsos[orderedTorsos.length - 1].uid)
    : { y: 135, halfH: 34, halfW: 28 };
  const topTorsoTopEdge = topTorsoMeta.y - topTorsoMeta.halfH;

  // 2. ШИЇ ТА ГОЛОВИ (тільки від верхнього торса)
  const neckSlotsInfo = getAvailableParentBones(bones, 2);
  const topTorso = orderedTorsos[orderedTorsos.length - 1];

  const topTorsoNecks = topTorso
    ? necks.filter(n => n.parentId === topTorso.uid)
    : necks;

  const freeNecksOnTopTorso = topTorso
    ? (neckSlotsInfo.find(s => s.parentUid === topTorso.uid)?.freeCount ?? 0)
    : 0;

  const headCount = Math.max(
    topTorsoNecks.length + freeNecksOnTopTorso,
    heads.length,
    (hasFreeSlot(1) || hasFreeSlot(2)) ? 1 : 0
  );
  let highestPointY = topTorsoTopEdge - 50;
  const headOffsets = getCenterFirstOffsets(headCount);

  for (let i = 0; i < headCount; i++) {
    const offsetIndex = headOffsets[i];
    const neck = topTorsoNecks[i];
    const head = heads[i];

    const nScale = getBoneScale(neck);
    const hScale = getBoneScale(head);

    const neckH = 24 * nScale.len;
    const neckW = 12 * nScale.wid;
    const neckX = 150 + offsetIndex * (38 * Math.max(1, topTorsoMeta.halfW / 28));
    const neckY = topTorsoTopEdge - neckH / 2 + 2;
    const neckAngle = offsetIndex * 24;

    const headR = 18 * hScale.wid;
    const headTopH = 20 * hScale.len;
    const headJawH = 18 * hScale.len;
    const headX = 150 + offsetIndex * (52 + (headR - 18));
    const headY = topTorsoTopEdge - neckH - headJawH + 4;

    highestPointY = Math.min(highestPointY, headY - headTopH);

    if (neck) {
      const sel = neck.uid === selectedBoneUid ? 'selected' : '';
      skeletonLayer.push(`
        <g class="svg-bone bone-state-${neck.stateId} ${sel}" data-select-bone="${neck.uid}" transform="translate(${neckX}, ${neckY}) rotate(${neckAngle})">
          ${buildNeckSvg(neck, neckW, neckH)}
        </g>
      `);
    } else if (hasFreeSlot(2)) {
      skeletonLayer.push(`<rect class="svg-empty-slot" x="${neckX - 6}" y="${neckY - 12}" width="12" height="24" rx="4" transform="rotate(${neckAngle} ${neckX} ${neckY})" />`);
    }

    if (head) {
      const sel = head.uid === selectedBoneUid ? 'selected' : '';
      skeletonLayer.push(`
        <g class="svg-bone bone-state-${head.stateId} ${sel}" data-select-bone="${head.uid}" transform="translate(${headX}, ${headY}) scale(${hScale.wid}, ${hScale.len})">
          ${buildHeadSvg(head)}
          ${hasArmorOn(head.uid) ? `<path class="svg-armor-overlay" d="M -21,-6 C -21,-22 21,-22 21,-6 L 21,3 L -21,3 Z" />` : ''}
        </g>
      `);
    } else if (neck || hasFreeSlot(1)) {
      skeletonLayer.push(`<path class="svg-empty-slot" d="M ${headX - 18},${headY - 6} C ${headX - 18},${headY - 20} ${headX + 18},${headY - 20} ${headX + 18},${headY - 6} C ${headX + 18},${headY + 3} ${headX + 13},${headY + 7} ${headX + 10},${headY + 10} L ${headX + 10},${headY + 18} L ${headX - 10},${headY + 18} L ${headX - 10},${headY + 10} C ${headX - 13},${headY + 7} ${headX - 18},${headY + 3} ${headX - 18},${headY - 6} Z" />`);
    }
  }

  // 3. РУКИ
  const armSlotsInfo = getAvailableParentBones(bones, 5);
  const freeLeftArmByTorso = new Map(
    armSlotsInfo.filter(s => s.slotName === 'leftArm').map(s => [s.parentUid, s.freeCount])
  );
  const freeRightArmByTorso = new Map(
    armSlotsInfo.filter(s => s.slotName === 'rightArm').map(s => [s.parentUid, s.freeCount])
  );

  orderedTorsos.forEach((torso) => {
    const tMeta = torsoMetaMap.get(torso.uid);
    const ty = tMeta.y;
    const shoulderLeftX = 150 - tMeta.halfW - 4;
    const shoulderRightX = 150 + tMeta.halfW + 4;

    const torsoLeftArms = arms.filter(a => a.parentId === torso.uid && isLeftSideArm(a));
    const torsoRightArms = arms.filter(a => a.parentId === torso.uid && !isLeftSideArm(a));

    const freeLeft = freeLeftArmByTorso.get(torso.uid) ?? 0;
    const freeRight = freeRightArmByTorso.get(torso.uid) ?? 0;

    const leftSlotsTotal = torsoLeftArms.length + freeLeft;
    for (let i = 0; i < leftSlotsTotal; i++) {
      const arm = torsoLeftArms[i];
      const armY = ty - (tMeta.halfH * 0.65) + i * (15 * (tMeta.halfH / 34));
      const angle = 22 - i * 20;
      const rad = (angle * Math.PI) / 180;

      if (arm) {
        const { len, wid } = getBoneScale(arm);
        const upperLen = 44 * len;
        const foreLen = 36 * len;
        const handDist = upperLen + foreLen + 6;
        const thick = 12 * wid;
        const foreThick = 10 * wid;
        const fistR = Math.max(5, 7 * wid);

        const hx = shoulderLeftX - handDist * Math.cos(rad);
        const hy = armY - handDist * Math.sin(rad);
        handAnchors.set(arm.uid, { x: hx, y: hy, side: 'left' });

        const sel = arm.uid === selectedBoneUid ? 'selected' : '';
        const handItem = getHandItem(arm.uid);

        skeletonLayer.push(`
          <g class="svg-bone bone-state-${arm.stateId} ${sel}" data-select-bone="${arm.uid}" transform="translate(${shoulderLeftX}, ${armY}) rotate(${angle})">
            ${buildArmSvg(arm, { upperLen, foreLen, handDist, thick, foreThick, fistR, dir: -1 })}
            ${hasArmorOn(arm.uid) ? `<rect class="svg-armor-overlay" x="${-upperLen - foreLen + 2}" y="${-foreThick / 2 - 3}" width="${foreLen * 0.85}" height="${foreThick + 6}" rx="4" />` : ''}
          </g>
        `);

        if (handItem) {
          weaponLayer.push(`
            <g data-select-bone="${arm.uid}" style="cursor:pointer">
              ${buildWeaponSvg(handItem, hx, hy, true, angle - 28)}
            </g>
          `);
        }
      } else {
        skeletonLayer.push(`
          <rect class="svg-empty-slot" x="-78" y="-5" width="72" height="10" rx="5"
                transform="translate(${shoulderLeftX}, ${armY}) rotate(${angle})" />
        `);
      }
    }

    const rightSlotsTotal = torsoRightArms.length + freeRight;
    for (let i = 0; i < rightSlotsTotal; i++) {
      const arm = torsoRightArms[i];
      const armY = ty - (tMeta.halfH * 0.65) + i * (15 * (tMeta.halfH / 34));
      const angle = -22 + i * 20;
      const rad = (angle * Math.PI) / 180;

      if (arm) {
        const { len, wid } = getBoneScale(arm);
        const upperLen = 44 * len;
        const foreLen = 36 * len;
        const handDist = upperLen + foreLen + 6;
        const thick = 12 * wid;
        const foreThick = 10 * wid;
        const fistR = Math.max(5, 7 * wid);

        const hx = shoulderRightX + handDist * Math.cos(rad);
        const hy = armY + handDist * Math.sin(rad);
        handAnchors.set(arm.uid, { x: hx, y: hy, side: 'right' });

        const sel = arm.uid === selectedBoneUid ? 'selected' : '';
        const handItem = getHandItem(arm.uid);

        skeletonLayer.push(`
          <g class="svg-bone bone-state-${arm.stateId} ${sel}" data-select-bone="${arm.uid}" transform="translate(${shoulderRightX}, ${armY}) rotate(${angle})">
            ${buildArmSvg(arm, { upperLen, foreLen, handDist, thick, foreThick, fistR, dir: 1 })}
            ${hasArmorOn(arm.uid) ? `<rect class="svg-armor-overlay" x="${upperLen + 4}" y="${-foreThick / 2 - 3}" width="${foreLen * 0.85}" height="${foreThick + 6}" rx="4" />` : ''}
          </g>
        `);

        if (handItem) {
          weaponLayer.push(`
            <g data-select-bone="${arm.uid}" style="cursor:pointer">
              ${buildWeaponSvg(handItem, hx, hy, false, angle + 28)}
            </g>
          `);
        }
      } else {
        skeletonLayer.push(`
          <rect class="svg-empty-slot" x="6" y="-5" width="72" height="10" rx="5"
                transform="translate(${shoulderRightX}, ${armY}) rotate(${angle})" />
        `);
      }
    }
  });

  // 4. ТАЗИ
  const orderedPelvises = [...pelvises].sort((a, b) => {
    if (b.parentId === a.uid) return -1;
    if (a.parentId === b.uid) return 1;
    return 0;
  });

  const pelvisMetaMap = new Map();
  let currentPelvisTopY = 178;

  if (orderedPelvises.length > 0) {
    orderedPelvises.forEach((p) => {
      const { len, wid } = getBoneScale(p);
      const halfW = 24 * wid;
      const topH = 10 * len;
      const botH = 11 * len;
      const py = currentPelvisTopY + topH;
      currentPelvisTopY = py + botH + 24;

      pelvisMetaMap.set(p.uid, { y: py, halfW, botH, scaleLen: len, scaleWid: wid });
      const sel = p.uid === selectedBoneUid ? 'selected' : '';
      skeletonLayer.push(`
        <g class="svg-bone bone-state-${p.stateId} ${sel}" data-select-bone="${p.uid}" transform="translate(150, ${py}) scale(${wid}, ${len})">
          ${buildPelvisSvg(p)}
          ${hasArmorOn(p.uid) ? `<rect class="svg-armor-overlay" x="-26" y="-12" width="52" height="25" rx="6" />` : ''}
        </g>
      `);
    });
  } else if (hasFreeSlot(4)) {
    skeletonLayer.push(`<rect class="svg-empty-slot" x="126" y="178" width="48" height="22" rx="6" />`);
  }

  // 5. НОГИ
  const legSlotsInfo = getAvailableParentBones(bones, 7);
  const freeLeftLegByPelvis = new Map(
    legSlotsInfo.filter(s => s.slotName === 'leftLeg').map(s => [s.parentUid, s.freeCount])
  );
  const freeRightLegByPelvis = new Map(
    legSlotsInfo.filter(s => s.slotName === 'rightLeg').map(s => [s.parentUid, s.freeCount])
  );

  let leftLegOrderIndex = 0;
  let rightLegOrderIndex = 0;
  let lowestPointY = currentPelvisTopY + 90;

  for (let pIdx = orderedPelvises.length - 1; pIdx >= 0; pIdx--) {
    const pelvis = orderedPelvises[pIdx];
    const pMeta = pelvisMetaMap.get(pelvis.uid);
    const py = pMeta.y;

    const pelvisLeftLegs = legs.filter(l => l.parentId === pelvis.uid && isLeftSideLeg(l));
    const pelvisRightLegs = legs.filter(l => l.parentId === pelvis.uid && !isLeftSideLeg(l));

    const leftLegSlots = pelvisLeftLegs.length + (freeLeftLegByPelvis.get(pelvis.uid) ?? 0);
    for (let i = 0; i < leftLegSlots; i++) {
      const lLeg = pelvisLeftLegs[i];
      const thighAngle = 8 + leftLegOrderIndex * 15;
      const kneeCounterAngle = -(thighAngle * 0.62);
      const startX = 150 - (pMeta.halfW * 0.72) - leftLegOrderIndex * 3;
      const legY = py + pMeta.botH - 2 - i * 8;
      leftLegOrderIndex++;

      if (lLeg) {
        const { len, wid } = getBoneScale(lLeg);
        const thighLen = 44 * len;
        const shinLen = 42 * len;
        const thighW = 12 * wid;
        const shinW = 10 * wid;
        const kneeR = Math.max(4, 5 * wid);
        const footW = 18 * wid;

        lowestPointY = Math.max(lowestPointY, legY + thighLen + shinLen + 14);

        const sel = lLeg.uid === selectedBoneUid ? 'selected' : '';
        skeletonLayer.push(`
          <g class="svg-bone bone-state-${lLeg.stateId} ${sel}" data-select-bone="${lLeg.uid}" transform="translate(${startX}, ${legY}) rotate(${thighAngle})">
            ${buildLegSvg(lLeg, { thighLen, shinLen, thighW, shinW, kneeR, footW, len, dir: -1, kneeCounterAngle })}
          </g>
        `);
      } else {
        skeletonLayer.push(`
          <g class="svg-empty-slot" transform="translate(${startX}, ${legY}) rotate(${thighAngle})">
            <rect x="-6" y="0" width="12" height="44" rx="5" />
            <g transform="translate(0, 44) rotate(${kneeCounterAngle})">
              <rect x="-5" y="2" width="10" height="42" rx="4" />
            </g>
          </g>
        `);
      }
    }

    const rightLegSlots = pelvisRightLegs.length + (freeRightLegByPelvis.get(pelvis.uid) ?? 0);
    for (let i = 0; i < rightLegSlots; i++) {
      const rLeg = pelvisRightLegs[i];
      const thighAngle = -(8 + rightLegOrderIndex * 15);
      const kneeCounterAngle = -(thighAngle * 0.62);
      const startX = 150 + (pMeta.halfW * 0.72) + rightLegOrderIndex * 3;
      const legY = py + pMeta.botH - 2 - i * 8;
      rightLegOrderIndex++;

      if (rLeg) {
        const { len, wid } = getBoneScale(rLeg);
        const thighLen = 44 * len;
        const shinLen = 42 * len;
        const thighW = 12 * wid;
        const shinW = 10 * wid;
        const kneeR = Math.max(4, 5 * wid);
        const footW = 18 * wid;

        lowestPointY = Math.max(lowestPointY, legY + thighLen + shinLen + 14);

        const sel = rLeg.uid === selectedBoneUid ? 'selected' : '';
        skeletonLayer.push(`
          <g class="svg-bone bone-state-${rLeg.stateId} ${sel}" data-select-bone="${rLeg.uid}" transform="translate(${startX}, ${legY}) rotate(${thighAngle})">
            ${buildLegSvg(rLeg, { thighLen, shinLen, thighW, shinW, kneeR, footW, len, dir: 1, kneeCounterAngle })}
          </g>
        `);
      } else {
        skeletonLayer.push(`
          <g class="svg-empty-slot" transform="translate(${startX}, ${legY}) rotate(${thighAngle})">
            <rect x="-6" y="0" width="12" height="44" rx="5" />
            <g transform="translate(0, 44) rotate(${kneeCounterAngle})">
              <rect x="-5" y="2" width="10" height="42" rx="4" />
            </g>
          </g>
        `);
      }
    }
  }

  // 6. ПІДТРИМКА БАГАТОРУЧНОЇ ЗБРОЇ
  const multiHandItems = eq.filter(
    item => item.equipped && item.category === 'weapon' && Number(item.handsRequired || 1) >= 2
  );

  if (multiHandItems.length > 0) {
    const primaryBusyUids = new Set(
      eq.filter(i => i.equipped && (i.category === 'weapon' || i.equipSlot === 'hand') && i.boneUid)
        .map(i => i.boneUid)
    );

    const availableSupportUids = Array.from(handAnchors.keys()).filter(uid => !primaryBusyUids.has(uid));

    for (const item of multiHandItems) {
      const extraHandsNeeded = Number(item.handsRequired || 1) - 1;
      const primaryAnchor = handAnchors.get(item.boneUid) || Array.from(handAnchors.values())[0];
      if (!primaryAnchor || extraHandsNeeded <= 0) continue;

      const supportAnchors = [];
      for (let h = 0; h < extraHandsNeeded && availableSupportUids.length > 0; h++) {
        const supportUid = availableSupportUids.shift();
        const anchor = handAnchors.get(supportUid);
        if (anchor) supportAnchors.push(anchor);
      }

      bgLinksLayer.push(buildMultiHandGripLines(primaryAnchor, supportAnchors));
      weaponLayer.push(buildMultiHandGripMarkers(supportAnchors));
    }
  }

  const topBound = Math.min(-10, highestPointY - 24);
  const bottomBound = Math.max(335, lowestPointY + 20);
  const viewBoxHeight = bottomBound - topBound;

  const selectedBone = bones.find(b => b.uid === selectedBoneUid);
  let selectedBarHtml = '';

  if (selectedBone) {
    const boneBonusText = getBoneBonusSummary(selectedBone);
    const parentBone = selectedBone.parentId ? bones.find(b => b.uid === selectedBone.parentId) : null;
    const wornOnSelected = eq.filter(item => item.equipped && item.boneUid === selectedBone.uid);

    const wornItemsHtml = wornOnSelected.length
      ? `
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:6px">
          ${wornOnSelected.map(item => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:rgba(255,255,255,0.03);padding:6px 8px;border-radius:6px">
              <div>
                <div style="font-size:13px">
                  <strong>${item.category === 'weapon' ? '⚔️' : '🛡️'} ${item.name}</strong>
                </div>
                <div class="muted" style="font-size:12px">${getItemBonusSummary(item)}</div>
              </div>
              <button class="btn btn-sm" data-unequip="${item.uid}" title="Зняти в інвентар">Зняти</button>
            </div>
          `).join('')}
        </div>
      `
      : `<div class="muted" style="font-size:11px;margin-top:6px">Спорядження на цій кістці відсутнє</div>`;

    selectedBarHtml = `
      <div class="inspector-box" style="margin-bottom:0">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <strong>🦴 ${selectedBone.name}</strong>
              <span class="badge">${BONE_STATES.find(s => s.id === selectedBone.stateId)?.name || ''}</span>
              ${parentBone ? `<span class="muted" style="font-size:11px">← ${parentBone.name}</span>` : `<span class="badge">Основа</span>`}
            </div>
            <div class="muted" style="margin-top:4px;color:#b8c2d8;font-size:12px">${boneBonusText}</div>
          </div>
          <div style="display:flex;gap:4px;flex-shrink:0">
            <button class="btn btn-sm" data-bone-state="${selectedBone.uid}" data-delta="-1" title="Пошкодити">−</button>
            <button class="btn btn-sm" data-bone-state="${selectedBone.uid}" data-delta="1" title="Полагодити">+</button>
            <button class="btn btn-sm btn-danger" data-bone-destroy="${selectedBone.uid}" title="Знищити кістку">💥</button>
          </div>
        </div>
        ${wornItemsHtml}
      </div>
    `;
  }

  return `
    <div class="skeleton-stage">
      <svg class="skeleton-svg" viewBox="-30 ${topBound} 360 ${viewBoxHeight}">
        <g class="layer-bg-links">${bgLinksLayer.join('')}</g>
        <g class="layer-bones">${skeletonLayer.join('')}</g>
        <g class="layer-weapons">${weaponLayer.join('')}</g>
      </svg>
      <div class="legend-row">
        <span><i class="dot" style="background:#cbe8d0"></i>Новенька</span>
        <span><i class="dot" style="background:#d8d2c5"></i>Нормальна</span>
        <span><i class="dot" style="background:#d9534f"></i>Пошкоджена</span>
        <span><i class="dot" style="border:1px dashed #6b7280"></i>Вільний слот</span>
      </div>
    </div>
    ${selectedBarHtml}
  `;
}

function renderSkeletonPanel(char) {
  const container = document.getElementById('skeletonPanel');
  if (!char) {
    container.innerHTML = '';
    return;
  }

  const bones = char.bones;
  const eq = char.equipment || [];
  const freeSlots = getSkeletonAttachmentSummary(bones);
  const bodyHtml = renderVisualSkeletonContent(char, bones, eq, freeSlots);

  container.innerHTML = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px">
        <h3 style="margin:0">🦴 Скелет (${bones.length})</h3>
      </div>
      ${bodyHtml}
    </div>
  `;
}

function renderInventoryPanel(state, char) {
  const container = document.getElementById('inventoryPanel');
  const cap = getInventoryCapacity(char);

  const bonesHtml = state.inventory.bones.map(b => {
    const parents = char ? getAvailableParentBones(char.bones, b.typeId) : [];
    const options = parents.map(p => `<option value="${p.parentUid || ''}|${p.slotName || ''}">${p.label}</option>`).join('');
    const bonusText = getBoneBonusSummary(b);
    return `
      <div class="list-item">
        <div>
          <strong>🦴 ${b.name}</strong>
          <div class="muted">${bonusText}</div>
          ${parents.length
        ? `<select id="attach_target_${b.uid}" style="margin-top:4px;max-width:240px">${options}</select>`
        : `<div class="muted" style="margin-top:4px;color:#d9534f">Немає вільного слота на скелеті</div>`}
        </div>
        <div style="display:flex;gap:4px">
          ${parents.length ? `<button class="btn btn-sm" data-attach-bone="${b.uid}">Прикрутити</button>` : ''}
          <button class="btn btn-sm btn-danger" data-drop-kind="bone" data-drop-uid="${b.uid}" title="Викинути">✕</button>
        </div>
      </div>
    `;
  }).join('');

  const itemsHtml = state.inventory.items.map(item => {
    if (item.category === 'potion') {
      return `
        <div class="list-item">
          <div>
            <strong>🧪 Невідоме зілля</strong>
            <div class="muted">Невідомо до вживання</div>
          </div>
          <div style="display:flex;gap:4px">
            <button class="btn btn-sm" data-drink-potion="${item.uid}">Випити</button>
            <button class="btn btn-sm btn-danger" data-drop-kind="item" data-drop-uid="${item.uid}" title="Викинути">✕</button>
          </div>
        </div>
      `;
    }

    let boneSelect = '';
    let canWearNow = true;

    if (char) {
      const isHandItem = item.category === 'weapon' || item.equipSlot === 'hand';
      const candidateBones = isHandItem
        ? char.bones.filter(isArmBone)
        : char.bones.filter(b => BONE_TYPE_TO_SLOT[b.typeId] === item.equipSlot.replace('_armor', ''));

      const validBones = candidateBones.filter(b =>
        canEquipItem(char, { ...item, equipped: true, boneUid: b.uid }).ok
      );

      if (validBones.length === 0) {
        canWearNow = false;
        const checkAny = canEquipItem(char, { ...item, equipped: true, boneUid: candidateBones[0]?.uid || null });
        boneSelect = `<div class="muted" style="margin-top:4px;color:#d9534f">${checkAny.reason || 'Немає вільного слота'}</div>`;
      } else {
        boneSelect = `<select id="equip_bone_${item.uid}" style="margin-top:4px">
          ${validBones.map(b => `<option value="${b.uid}">${b.name}</option>`).join('')}
        </select>`;
      }
    }

    return `
      <div class="list-item">
        <div>
          <strong>${item.category === 'weapon' ? '⚔️' : '🛡️'} ${item.name}</strong>
          <div class="muted">
            ${item.category === 'weapon' ? `Шкода: ${formatDiceText(item.dice)} | Рук: ${item.handsRequired}` : `Слот: ${item.equipSlot}`}
          </div>
          ${boneSelect}
        </div>
        <div style="display:flex;gap:4px">
          <button class="btn btn-sm" data-equip-item="${item.uid}" ${!canWearNow ? 'disabled' : ''}>Надіти</button>
          <button class="btn btn-sm btn-danger" data-drop-kind="item" data-drop-uid="${item.uid}" title="Викинути">✕</button>
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <h3 style="margin:0">🎒 Інвентар гравця</h3>
      <span class="badge ${cap.isOverloaded ? 'badge-warn' : ''}" title="Місткість дорівнює модифікатору Статури">
        Слоти: ${cap.used} / ${cap.max}
      </span>
    </div>
    ${cap.isOverloaded ? `<div class="badge badge-warn" style="margin-bottom:8px;display:block">⚠️ Перевантаження! Викиньте зайве або збільште Статуру.</div>` : ''}
    ${bonesHtml}
    ${itemsHtml}
    ${!bonesHtml && !itemsHtml ? '<div class="muted">Рюкзак порожній</div>' : ''}
  `;
}

const DICE_BUTTONS = [2, 4, 6, 10, 12, 20, 100];

function renderLogPanel(state) {
  const container = document.getElementById('logPanel');
  const diceBarHtml = DICE_BUTTONS.map(sides => `
    <button class="btn btn-sm" data-roll-die="${sides}" title="Кинути 1к${sides}">🎲 к${sides}</button>
  `).join('');

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <h3 style="margin:0">📜 Журнал</h3>
      <div style="display:flex;gap:4px;flex-wrap:wrap">${diceBarHtml}</div>
    </div>
    ${state.log.map(l => `<div class="log-entry"><span class="muted">[${l.time}]</span> ${l.message}</div>`).join('')
    || '<div class="muted">Поки що порожньо...</div>'}
  `;
}

// ==========================================
// ПОДІЇ
// ==========================================

function initEvents() {
  const modal = document.getElementById('newCharModal');
  const selectSoul = document.getElementById('selectSoul');
  const selectClass = document.getElementById('selectClass');
  const lootBoneSelect = document.getElementById('lootBoneType');
  if (lootBoneSelect) {
    lootBoneSelect.innerHTML = `<option value="">🎲 Випадкова кістка</option>` +
      BONE_TYPES.items.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
  }

  const lootArmorSelect = document.getElementById('lootArmorType');
  if (lootArmorSelect) {
    lootArmorSelect.innerHTML = `<option value="">🎲 Випадкова броня</option>` +
      ARMOR_TYPES.items.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
  }

  selectSoul.innerHTML = `<option value="">🎲 Випадкова душа</option>` +
    SOULS.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
  selectClass.innerHTML = `<option value="">🎲 Випадковий клас</option>` +
    CLASSES.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

  document.getElementById('btnGenerateChar').addEventListener('click', () => {
    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }
  });

  document.getElementById('btnCancelModal').addEventListener('click', () => modal.close());

  document.getElementById('newCharForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    generateCharacter({
      name: fd.get('name'),
      soulId: fd.get('soulId') ? Number(fd.get('soulId')) : null,
      classId: fd.get('classId') ? Number(fd.get('classId')) : null,
      randomizeBones: fd.get('randomizeBones') === 'on'
    });
    e.target.reset();
    modal.close();
  });

  document.getElementById('btnShortRest').addEventListener('click', () => restCharacter('short'));
  document.getElementById('btnLongRest').addEventListener('click', () => restCharacter('long'));

  document.getElementById('btnExport').addEventListener('click', () => {
    const charName = getState().character?.name || 'skeleton';
    const blob = new Blob([exportStateJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${charName}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('inputImport').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importStateJson(text);
    } catch (err) {
      alert(err.message);
    }
    e.target.value = '';
  });

  document.body.addEventListener('click', (e) => {
    // 1. Клік по кістці на SVG-манекені або по зброї в руці
    const svgBoneEl = e.target.closest('[data-select-bone]');
    if (svgBoneEl) {
      selectedBoneUid = svgBoneEl.dataset.selectBone;
      render();
      return;
    }

    // 2. Кнопки інтерфейсу
    const btn = e.target.closest('button');
    if (!btn) return;

    if (btn.dataset.loot) {
      const type = btn.dataset.loot;

      if (type === 'bone') {
        const selectedBoneType = document.getElementById('lootBoneType')?.value;
        const bone = generateBone(selectedBoneType ? { typeId: Number(selectedBoneType) } : {});
        if (bone) addToInventory({ bones: [bone] });
      }

      if (type === 'weapon') {
        const w = generateWeapon();
        if (w) addToInventory({ items: [w] });
      }

      if (type === 'armor') {
        const selectedArmorType = document.getElementById('lootArmorType')?.value;
        const a = generateArmor(selectedArmorType ? { typeId: Number(selectedArmorType) } : {});
        if (a) addToInventory({ items: [a] });
      }

      if (type === 'potion') {
        const p = generatePotion();
        if (p) addToInventory({ items: [p] });
      }
    }

    if (btn.dataset.hp) adjustHp(Number(btn.dataset.hp));
    if (btn.dataset.boneState) changeBoneState(btn.dataset.boneState, Number(btn.dataset.delta));
    if (btn.dataset.boneDestroy) destroyBone(btn.dataset.boneDestroy);

    if (btn.dataset.attachBone) {
      const select = document.getElementById(`attach_target_${btn.dataset.attachBone}`);
      const [parentUid, slotName] = (select?.value || '').split('|');
      const res = attachBoneFromInventory(btn.dataset.attachBone, parentUid || null, slotName || null);
      if (!res.ok) alert(res.reason);
    }

    if (btn.dataset.equipItem) {
      const boneSelect = document.getElementById(`equip_bone_${btn.dataset.equipItem}`);
      const res = equipItemFromInventory(btn.dataset.equipItem, boneSelect?.value || null);
      if (!res.ok) alert(res.reason);
    }

    if (btn.dataset.unequip) unequipItemToInventory(btn.dataset.unequip);
    if (btn.dataset.throwHand) throwEquippedWeapon(btn.dataset.throwHand);
    if (btn.dataset.throwInv) dropFromInventory(btn.dataset.throwInv, btn.dataset.dropUid, 'thrown');
    if (btn.dataset.drinkPotion) drinkPotionFromInventory(btn.dataset.drinkPotion);
    if (btn.dataset.dropKind) dropFromInventory(btn.dataset.dropKind, btn.dataset.dropUid, 'dropped');
    if (btn.dataset.charge) adjustAbilityCharge(Number(btn.dataset.charge), Number(btn.dataset.delta));

    if (btn.dataset.rollDie) rollDie(Number(btn.dataset.rollDie));
  });

  const btnToggleLobby = document.getElementById('btnToggleLobby');
  const lobbyDrawer = document.getElementById('lobbyDrawer');
  const lobbyForm = document.getElementById('lobbyForm');
  const inputLobbyCode = document.getElementById('inputLobbyCode');
  const btnDisconnectLobby = document.getElementById('btnDisconnectLobby');

  if (btnToggleLobby && lobbyDrawer) {
    btnToggleLobby.addEventListener('click', () => {
      lobbyDrawer.classList.toggle('open');
      if (lobbyDrawer.classList.contains('open') && inputLobbyCode && !inputLobbyCode.disabled) {
        inputLobbyCode.focus();
      }
    });
  }

  if (lobbyForm && inputLobbyCode) {
    lobbyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      joinPlayerLobby(inputLobbyCode.value);
    });
  }

  if (btnDisconnectLobby) {
    btnDisconnectLobby.addEventListener('click', () => {
      if (activeLobbySession) {
        activeLobbySession.disconnect();
        activeLobbySession = null;
      }
      localStorage.removeItem(LOBBY_STORAGE_KEY);
      updateLobbyUiStatus({ connected: false });
    });
  }

  // Автопідключення, якщо код гробниці вже був збережений у браузері гравця
  const savedCode = localStorage.getItem(LOBBY_STORAGE_KEY);
  if (savedCode && isFirebaseConfigured()) {
    if (inputLobbyCode) inputLobbyCode.value = savedCode;
    joinPlayerLobby(savedCode);
  }
}

subscribe(render);
initEvents();

if (!getState().character) {
  generateCharacter({ name: 'Кістян' });
} else {
  render();
}