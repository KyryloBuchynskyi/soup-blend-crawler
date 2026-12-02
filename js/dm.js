// js/dm.js

import {
  GAME_CONSTANTS,
  SOULS,
  CLASSES,
  BONE_SOURCES,
  BONE_TYPES,
  BONE_STATES,
  ARMOR_TYPES
} from './data.js';
import {
  calculateCharacterStats,
  destroyBoneAndPrune,
  getBoneBonusSummary,
  getItemBonusSummary
} from './engine.js';
import {
  generateUid,
  generateBone,
  generateWeapon,
  generateArmor,
  generatePotion,
  pickWeighted
} from './generator.js';
import {
  isFirebaseConfigured,
  listenLobbyPlayers,
  listenLobbyDroppedLoot,
  sendDmCommand
} from './sync.js';

const DM_STORAGE_KEY = 'dark_lord_dm_state_v3';

const DEMO_NAMES = [
  'Кістян (демо)',
  'Черепуха (демо)',
  'Реброслав (демо)',
  'Гремій Зубастий (демо)',
  'Моща Дмитрівна (демо)',
  'Суповий Барон (демо)'
];

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const SOULS_BY_ID = Object.fromEntries(SOULS.map(s => [s.id, s]));
const CLASSES_BY_ID = Object.fromEntries(CLASSES.map(c => [c.id, c]));
const BONE_SOURCES_BY_ID = Object.fromEntries(BONE_SOURCES.items.map(src => [src.id, src]));
const BONE_STATES_BY_ID = Object.fromEntries(BONE_STATES.map(st => [st.id, st]));

const MIN_BONE_STATE_ID = Math.min(...BONE_STATES.map(s => s.id));
const MAX_BONE_STATE_ID = Math.max(...BONE_STATES.map(s => s.id));

let unsubscribeLobby = null;
let unsubscribeDroppedLoot = null;

function generateLobbyCode() {
  const prefixes = ['SKEL', 'TOMB', 'BONE', 'LORD', 'CRYPT'];
  const num = Math.floor(100 + Math.random() * 900);
  return `${pickRandom(prefixes)}-${num}`;
}

function getEquippedOnBone(char, boneUid) {
  return (char.equipment || []).filter(item => {
    if (item.equipped === false) return false;
    const linkedUid = item.boneUid ?? item.attachedBoneUid;
    return linkedUid === boneUid;
  });
}

function createDemoPlayerPacket(index) {
  const soul = pickWeighted(SOULS);
  const cls = pickWeighted(CLASSES);
  const name = DEMO_NAMES[index % DEMO_NAMES.length];

  const torso = generateBone({ typeId: 3, parentId: null, stateId: 2 });
  const neck = generateBone({ typeId: 2, parentId: torso.uid, attachSlot: 'neck', stateId: 2 });
  const head = generateBone({ typeId: 1, parentId: neck.uid, attachSlot: 'head', stateId: 2 });
  const pelvis = generateBone({ typeId: 4, parentId: torso.uid, attachSlot: 'pelvis', stateId: 2 });
  const leftArm = generateBone({ typeId: 5, parentId: torso.uid, attachSlot: 'leftArm', stateId: 2 });
  const rightArm = generateBone({ typeId: 6, parentId: torso.uid, attachSlot: 'rightArm', stateId: 2 });
  const leftLeg = generateBone({ typeId: 7, parentId: pelvis.uid, attachSlot: 'leftLeg', stateId: 2 });
  const rightLeg = generateBone({ typeId: 8, parentId: pelvis.uid, attachSlot: 'rightLeg', stateId: 2 });

  const bones = [torso, neck, head, pelvis, leftArm, rightArm, leftLeg, rightLeg];
  const equipment = [];
  const wpn = generateWeapon();
  if (wpn) {
    wpn.equipped = true;
    wpn.boneUid = rightArm.uid;
    equipment.push(wpn);
  }

  const char = {
    uid: generateUid('demo_char'),
    name,
    soulId: soul.id,
    classId: cls.id,
    baseStats: { ...GAME_CONSTANTS.soulBase.stats },
    bones,
    equipment,
    abilityCharges: {},
    activeBuffs: [],
    hpCurrent: GAME_CONSTANTS.soulBase.hp
  };

  const { hpMax } = calculateCharacterStats(char);
  char.hpCurrent = hpMax;

  return {
    isRemote: false,
    character: char,
    shortRestsUsed: 0,
    inventory: { bones: [], items: [] }
  };
}

function loadDmState() {
  try {
    const raw = localStorage.getItem(DM_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn(e);
  }

  return {
    lobbyCode: generateLobbyCode(),
    shortRestsUsed: 0,
    party: [],
    expandedUid: null,
    selectedBoneUid: null,
    sharedInventory: [generateWeapon(), generateBone(), generatePotion()].filter(Boolean),
    logs: [
      '🔮 Кухня Темного Лорда розпалена. Поділіться кодом гробниці з гравцями!'
    ]
  };
}

const dmState = loadDmState();

function saveDmState() {
  try {
    const toSave = {
      ...dmState,
      party: dmState.party.filter(p => !p.isRemote)
    };
    localStorage.setItem(DM_STORAGE_KEY, JSON.stringify(toSave));
  } catch (e) {
    console.warn(e);
  }
}

function addDmLog(text) {
  const time = new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
  dmState.logs.unshift(`[${time}] ${text}`);
  if (dmState.logs.length > 60) dmState.logs.pop();
  saveDmState();
  renderLogs();
}

function subscribeToCurrentLobby() {
  if (unsubscribeLobby) {
    unsubscribeLobby();
    unsubscribeLobby = null;
  }
  if (unsubscribeDroppedLoot) {
    unsubscribeDroppedLoot();
    unsubscribeDroppedLoot = null;
  }

  const syncBadge = document.getElementById('syncStatusBadge');
  if (!syncBadge) return;

  if (!isFirebaseConfigured()) {
    syncBadge.textContent = '⚪ Firebase не налаштовано (sync.js)';
    return;
  }

  syncBadge.textContent = '🟢 Гробниця онлайн';
  syncBadge.classList.add('badge-set');

  unsubscribeLobby = listenLobbyPlayers(dmState.lobbyCode, (remotePlayers) => {
    const prevOrder = dmState.party.map(p => p.character.uid);
    const localDemos = dmState.party.filter(p => !p.isRemote);

    const normalizedRemote = remotePlayers.map(rp => ({
      isRemote: true,
      online: rp.online !== false,
      character: {
        ...rp.character,
        bones: rp.character.bones || [],
        equipment: rp.character.equipment || [],
        abilityCharges: rp.character.abilityCharges || {},
        activeBuffs: rp.character.activeBuffs || []
      },
      shortRestsUsed: rp.shortRestsUsed || 0,
      inventory: {
        bones: rp.inventory?.bones || [],
        items: rp.inventory?.items || []
      }
    }));

    const merged = [...normalizedRemote, ...localDemos];
    merged.sort((a, b) => {
      const ia = prevOrder.indexOf(a.character.uid);
      const ib = prevOrder.indexOf(b.character.uid);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });

    dmState.party = merged;
    if (!dmState.expandedUid && dmState.party.length > 0) {
      dmState.expandedUid = dmState.party[0].character.uid;
      dmState.selectedBoneUid = dmState.party[0].character.bones[0]?.uid || null;
    }

    renderParty();
    renderSharedInventory();
  });

  unsubscribeDroppedLoot = listenLobbyDroppedLoot(dmState.lobbyCode, (packet) => {
    const incomingBones = packet.bones || [];
    const incomingItems = packet.items || [];
    if (!incomingBones.length && !incomingItems.length) return;

    dmState.sharedInventory.unshift(...incomingBones, ...incomingItems);
    saveDmState();
    renderSharedInventory();

    const names = [...incomingBones, ...incomingItems].map(x => `«${x.name}»`).join(', ');
    const who = packet.sourceName || 'Гравець';
    const actionText = packet.reason === 'collapsed'
      ? 'відпало при обвалі скелета'
      : (packet.reason === 'thrown' || packet.reason === 'thrown_hand' ? 'кинув у бій' : 'викинув');

    addDmLog(`📥 <strong>${who}</strong> (${actionText}): ${names} → у спільному інвентарі.`);
  });
}

function destroyBoneWithEngine(packet, boneUid) {
  const char = packet.character;
  const targetBone = char.bones.find(b => b.uid === boneUid);
  const targetName = targetBone ? targetBone.name : 'Кістка';

  const { bones, detachedBones, droppedEquipment } = destroyBoneAndPrune(char, boneUid);
  char.bones = bones;

  const droppedUids = new Set(droppedEquipment.map(i => i.uid));
  char.equipment = (char.equipment || []).filter(i => !droppedUids.has(i.uid));

  const cleanBones = detachedBones.map(b => ({ ...b, parentId: null, attachSlot: null }));
  const cleanItems = droppedEquipment.map(item => ({ ...item, equipped: false, boneUid: null }));

  if (cleanBones.length || cleanItems.length) {
    dmState.sharedInventory.unshift(...cleanBones, ...cleanItems);
    renderSharedInventory();
  }

  const { hpMax } = calculateCharacterStats(char);
  if (char.hpCurrent > hpMax) char.hpCurrent = hpMax;
  if (char.bones.length === 0) char.hpCurrent = 0;

  return { targetName, detachedCount: cleanBones.length, droppedCount: cleanItems.length };
}

function renderTopbar() {
  const maxShort = GAME_CONSTANTS.limits.shortRestsMax ?? 2;
  const demoCount = dmState.party.filter(p => !p.isRemote).length;
  document.getElementById('lobbyCodeDisplay').textContent = dmState.lobbyCode;
  document.getElementById('partyShortRestCount').textContent = `${dmState.shortRestsUsed}/${maxShort}`;
  document.getElementById('partyCount').textContent = dmState.party.length;
  document.getElementById('selectDemoCount').value = String(demoCount);
}

function groupBonesByZone(bones) {
  const zones = [
    { label: 'Голови та Шиї', types: [1, 2], items: [] },
    { label: 'Торси та Руки', types: [3, 5, 6], items: [] },
    { label: 'Тази та Ноги', types: [4, 7, 8], items: [] }
  ];
  bones.forEach(b => {
    const z = zones.find(zone => zone.types.includes(b.typeId)) || zones[1];
    z.items.push(b);
  });
  return zones;
}

function renderParty() {
  renderTopbar();
  const partyList = document.getElementById('partyList');

  if (!dmState.party.length) {
    partyList.innerHTML = `<div class="card muted" style="text-align:center;">
      У гробниці поки нікого немає. Передай гравцям код <strong>${dmState.lobbyCode}</strong> або додай демо-NPC зверху.
    </div>`;
    return;
  }

  partyList.innerHTML = dmState.party.map((packet, idx) => {
    const char = packet.character;
    const soul = SOULS_BY_ID[char.soulId];
    const cls = CLASSES_BY_ID[char.classId];
    const { stats, ac, hpMax, speed } = calculateCharacterStats(char);
    if (char.hpCurrent > hpMax) char.hpCurrent = hpMax;

    const isExpanded = dmState.expandedUid === char.uid;
    const hpColor = char.hpCurrent <= 0 ? 'var(--danger)' : (char.hpCurrent < hpMax / 2 ? '#f0ad4e' : 'var(--success)');
    const statusDot = packet.isRemote
      ? (packet.online ? '🟢' : '⚫')
      : '🤖';

    let expandedHtml = '';
    if (isExpanded) {
      let activeBone = char.bones.find(b => b.uid === dmState.selectedBoneUid) || char.bones[0] || null;
      if (activeBone && dmState.selectedBoneUid !== activeBone.uid) {
        dmState.selectedBoneUid = activeBone.uid;
      }

      const zones = groupBonesByZone(char.bones);
      const zonesHtml = zones.map(z => {
        if (!z.items.length) return '';
        const nodesHtml = z.items.map(b => {
          const stObj = BONE_STATES_BY_ID[b.stateId];
          const hasGear = getEquippedOnBone(char, b.uid).length > 0;
          const selCls = activeBone && activeBone.uid === b.uid ? 'selected' : '';
          return `
            <button type="button" class="bone-node ${selCls} state-${b.stateId}" data-select-bone="${b.uid}">
              <span class="bone-node-title">${b.name.split('(')[0].trim()} ${hasGear ? '🛡️' : ''}</span>
              <span class="bone-node-sub">${stObj ? stObj.name : ''} • ${BONE_SOURCES_BY_ID[b.sourceId]?.name || ''}</span>
            </button>
          `;
        }).join('');

        return `
          <div class="mannequin-zone">
            <span class="zone-label">${z.label}</span>
            <div class="zone-nodes">${nodesHtml}</div>
          </div>
        `;
      }).join('');

      let inspectorHtml = '<div class="muted">У цього скелета не залишилося жодної кістки (гола душа).</div>';
      if (activeBone) {
        const stateObj = BONE_STATES_BY_ID[activeBone.stateId];
        const attachedGear = getEquippedOnBone(char, activeBone.uid);

        inspectorHtml = `
          <h4>🦴 ${activeBone.name}</h4>
          <div class="muted" style="font-size: 12px;">
            ${getBoneBonusSummary(activeBone)}
          </div>

          <div class="bone-state-bar">
            <span>Стан: <strong>${stateObj ? stateObj.name : activeBone.stateId}</strong></span>
            <div class="bone-state-controls">
              <button type="button" class="btn-hp minus" data-bone-state-delta="-1" data-char-uid="${char.uid}" data-bone-uid="${activeBone.uid}" title="Пошкодити кістку">−</button>
              <button type="button" class="btn-hp plus" data-bone-state-delta="1" data-char-uid="${char.uid}" data-bone-uid="${activeBone.uid}" title="Полагодити кістку">+</button>
              <button type="button" class="btn btn-danger btn-sm" data-destroy-bone="${activeBone.uid}" data-char-uid="${char.uid}" title="Знищити кістку повністю">💥 Знищити</button>
            </div>
          </div>

          <div class="inspector-section">
            <strong>🛡️ Спорядження на цій кістці:</strong>
            ${attachedGear.length ? attachedGear.map(g => `
              <div class="inspector-gear-tag">
                <div><strong>${g.name}</strong></div>
                <div class="muted" style="margin-top: 2px;">${getItemBonusSummary(g) || g.details || ''}</div>
              </div>
            `).join('') : '<div class="muted" style="margin-top: 4px;">Нічого не надягнуто.</div>'}
          </div>

          <div class="inspector-section muted" style="font-size: 12px;">
            <strong>Душа (${soul ? soul.name : 'Невідома'}):</strong> ${soul ? soul.description : '—'}
          </div>
        `;
      }

      const invBonesCount = packet.inventory?.bones?.length || 0;
      const invItemsCount = packet.inventory?.items?.length || 0;

      expandedHtml = `
        <div class="skel-body">
          <div class="skel-mini-stats">
            <span class="mini-stat-pill">СИЛ <strong>${stats.str}</strong></span>
            <span class="mini-stat-pill">СПР <strong>${stats.dex}</strong></span>
            <span class="mini-stat-pill">СТА <strong>${stats.con}</strong></span>
            <span class="mini-stat-pill">ІНТ <strong>${stats.int}</strong></span>
            <span class="mini-stat-pill">МУД <strong>${stats.wis}</strong></span>
            <span class="mini-stat-pill">ХАР <strong>${stats.cha}</strong></span>
            <span class="mini-stat-pill">👟 Хід: <strong>${speed} м</strong></span>
            <span class="mini-stat-pill">🦴 Кісток: <strong>${char.bones.length}</strong></span>
            <span class="mini-stat-pill">🎒 Рюкзак: <strong>${invBonesCount + invItemsCount}</strong></span>
          </div>

          <div class="mannequin-inspector-grid">
            <div class="dm-mannequin">
              ${zonesHtml || '<div class="muted">Немає кісток</div>'}
            </div>
            <div class="bone-inspector">
              ${inspectorHtml}
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="skel-accordion-item ${isExpanded ? 'expanded' : ''}">
        <div class="skel-row-header" data-toggle-skel="${char.uid}">
          <div class="skel-row-left">
            <div class="init-arrows">
              <button type="button" class="btn-arrow" data-move-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Вище в ініціативі">▲</button>
              <button type="button" class="btn-arrow" data-move-down="${idx}" ${idx === dmState.party.length - 1 ? 'disabled' : ''} title="Нижче в ініціативі">▼</button>
            </div>
            <div class="skel-name-block">
              <strong>#${idx + 1} ${statusDot} ${char.name} ${isExpanded ? '▾' : '▸'}</strong>
              <span>${cls ? cls.name : 'Без класу'} • ${soul ? soul.name : 'Без душі'}</span>
            </div>
          </div>

          <div class="skel-row-stats">
            <span class="stat-chip">🛡️ КБ ${ac}</span>
            <div class="hp-controls">
              <button type="button" class="btn-hp minus" data-hp-delta="-1" data-char-uid="${char.uid}" title="Зменшити ХП">−</button>
              <span class="stat-chip" style="color: ${hpColor};">❤️ ${char.hpCurrent}/${hpMax}</span>
              <button type="button" class="btn-hp plus" data-hp-delta="1" data-char-uid="${char.uid}" title="Збільшити ХП">+</button>
            </div>
          </div>
        </div>
        ${expandedHtml}
      </div>
    `;
  }).join('');
}

function renderSharedInventory() {
  const listEl = document.getElementById('dmInventoryList');
  document.getElementById('dmInvCount').textContent = dmState.sharedInventory.length;

  if (!dmState.sharedInventory.length) {
    listEl.innerHTML = '<div class="muted" style="text-align:center; padding: 14px 0;">Спільний склад порожній. Згенеруй трохи луту зверху!</div>';
    return;
  }

  const playerOptions = dmState.party.map(p => `<option value="${p.character.uid}">${p.character.name}</option>`).join('');

  listEl.innerHTML = dmState.sharedInventory.map((item, idx) => {
    const isBone = item.typeId !== undefined && item.stateId !== undefined;

    const qualitySelect = isBone
      ? `
        <select class="dm-select-sm" data-bone-quality-idx="${idx}" title="Змінити стан/якість кістки">
          ${BONE_STATES.map(st => `<option value="${st.id}" ${st.id === item.stateId ? 'selected' : ''}>Стан: ${st.name}</option>`).join('')}
        </select>
      `
      : '';

    const giveControls = dmState.party.length
      ? `
        <select class="dm-select-sm" id="giveTarget_${idx}">
          <option value="">Кому віддати...</option>
          ${playerOptions}
        </select>
        <button type="button" class="btn btn-primary btn-sm" data-give-idx="${idx}">Віддати</button>
      `
      : '<span class="muted" style="font-size: 11.5px;">Немає гравців у гробниці</span>';

    let title = item.name;
    let subtitle = '';
    if (isBone) {
      subtitle = getBoneBonusSummary(item);
    } else if (item.category === 'potion' || item.kind === 'potion') {
      title = `🧪 Невідоме вариво — [${item.name}]`;
      subtitle = item.effect || item.details || '';
    } else {
      subtitle = getItemBonusSummary(item) || item.details || '';
    }

    return `
      <div class="dm-inv-item">
        <div class="dm-inv-item-top">
          <strong>${title}</strong>
          <button type="button" class="btn btn-ghost btn-sm" data-del-inv="${idx}" title="Видалити предмет">✕</button>
        </div>
        <div class="muted" style="font-size: 12px;">${subtitle}</div>
        <div class="dm-inv-item-controls">
          ${qualitySelect}
          ${giveControls}
        </div>
      </div>
    `;
  }).join('');
}

function renderLogs() {
  const logList = document.getElementById('dmLogList');
  logList.innerHTML = dmState.logs.map(line => `<div class="dm-log-entry">${line}</div>`).join('');
}

function initDmPage() {
  const dmLootBoneType = document.getElementById('dmLootBoneType');
  BONE_TYPES.items.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = t.name;
    dmLootBoneType.appendChild(opt);
  });

  const dmLootArmorType = document.getElementById('dmLootArmorType');
  ARMOR_TYPES.items.forEach(a => {
    const opt = document.createElement('option');
    opt.value = a.id;
    opt.textContent = a.name;
    dmLootArmorType.appendChild(opt);
  });

  document.getElementById('partyList').addEventListener('click', (e) => {
    const upBtn = e.target.closest('[data-move-up]');
    if (upBtn) {
      const i = Number(upBtn.dataset.moveUp);
      if (i > 0) {
        [dmState.party[i - 1], dmState.party[i]] = [dmState.party[i], dmState.party[i - 1]];
        saveDmState();
        renderParty();
      }
      return;
    }

    const downBtn = e.target.closest('[data-move-down]');
    if (downBtn) {
      const i = Number(downBtn.dataset.moveDown);
      if (i < dmState.party.length - 1) {
        [dmState.party[i + 1], dmState.party[i]] = [dmState.party[i], dmState.party[i + 1]];
        saveDmState();
        renderParty();
      }
      return;
    }

    const hpBtn = e.target.closest('[data-hp-delta]');
    if (hpBtn) {
      const delta = Number(hpBtn.dataset.hpDelta);
      const packet = dmState.party.find(p => p.character.uid === hpBtn.dataset.charUid);
      if (packet) {
        const { hpMax } = calculateCharacterStats(packet.character);
        packet.character.hpCurrent = Math.max(0, Math.min(hpMax, packet.character.hpCurrent + delta));
        if (packet.isRemote) {
          sendDmCommand(dmState.lobbyCode, packet.character.uid, { type: 'HP_DELTA', delta });
        }
        saveDmState();
        renderParty();
      }
      return;
    }

    const boneBtn = e.target.closest('[data-select-bone]');
    if (boneBtn) {
      dmState.selectedBoneUid = boneBtn.dataset.selectBone;
      saveDmState();
      renderParty();
      return;
    }

    const stateBtn = e.target.closest('[data-bone-state-delta]');
    if (stateBtn) {
      const delta = Number(stateBtn.dataset.boneStateDelta);
      const packet = dmState.party.find(p => p.character.uid === stateBtn.dataset.charUid);
      if (packet) {
        const bone = packet.character.bones.find(b => b.uid === stateBtn.dataset.boneUid);
        if (bone) {
          const nextStateId = bone.stateId + delta;
          if (nextStateId < MIN_BONE_STATE_ID) {
            const res = destroyBoneWithEngine(packet, bone.uid);
            dmState.selectedBoneUid = packet.character.bones[0]?.uid || null;
            const dropInfo = (res.detachedCount || res.droppedCount)
              ? ` (уламки у спільному інвентарі: кісток — ${res.detachedCount}, речей — ${res.droppedCount})`
              : '';
            addDmLog(`💥 У <strong>${packet.character.name}</strong> знищено: <strong>${res.targetName}</strong>${dropInfo}.`);
          } else {
            bone.stateId = Math.min(MAX_BONE_STATE_ID, nextStateId);
            const { hpMax } = calculateCharacterStats(packet.character);
            if (packet.character.hpCurrent > hpMax) packet.character.hpCurrent = hpMax;
            const stName = BONE_STATES_BY_ID[bone.stateId]?.name || bone.stateId;
            addDmLog(`🦴 У <strong>${packet.character.name}</strong> кістка «${bone.name}» тепер має стан: <strong>${stName}</strong>.`);
          }

          if (packet.isRemote) {
            sendDmCommand(dmState.lobbyCode, packet.character.uid, {
              type: 'BONE_STATE',
              boneUid: bone.uid,
              delta
            });
          }

          saveDmState();
          renderParty();
        }
      }
      return;
    }

    const destroyBtn = e.target.closest('[data-destroy-bone]');
    if (destroyBtn) {
      const packet = dmState.party.find(p => p.character.uid === destroyBtn.dataset.charUid);
      if (packet) {
        const boneUid = destroyBtn.dataset.destroyBone;
        const res = destroyBoneWithEngine(packet, boneUid);
        dmState.selectedBoneUid = packet.character.bones[0]?.uid || null;

        if (packet.isRemote) {
          sendDmCommand(dmState.lobbyCode, packet.character.uid, {
            type: 'BONE_DESTROY',
            boneUid
          });
        }

        saveDmState();
        renderParty();
        const dropInfo = (res.detachedCount || res.droppedCount)
          ? ` (відпало у спільний інвентар: кісток — ${res.detachedCount}, речей — ${res.droppedCount})`
          : '';
        addDmLog(`💥 У <strong>${packet.character.name}</strong> відірвано: <strong>${res.targetName}</strong>${dropInfo}!`);
      }
      return;
    }

    const toggleHeader = e.target.closest('[data-toggle-skel]');
    if (toggleHeader) {
      const targetUid = toggleHeader.dataset.toggleSkel;
      dmState.expandedUid = dmState.expandedUid === targetUid ? null : targetUid;
      if (dmState.expandedUid) {
        const packet = dmState.party.find(p => p.character.uid === dmState.expandedUid);
        dmState.selectedBoneUid = packet?.character.bones[0]?.uid || null;
      }
      saveDmState();
      renderParty();
    }
  });

  document.getElementById('btnCopyLobbyCode').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(dmState.lobbyCode);
      addDmLog(`📋 Код гробниці <strong>${dmState.lobbyCode}</strong> скопійовано.`);
    } catch {
      prompt('Код гробниці:', dmState.lobbyCode);
    }
  });

  document.getElementById('btnNewLobbyCode').addEventListener('click', () => {
    dmState.lobbyCode = generateLobbyCode();
    dmState.shortRestsUsed = 0;
    dmState.party = dmState.party.filter(p => !p.isRemote);
    saveDmState();
    renderParty();
    subscribeToCurrentLobby();
    addDmLog(`⚰️ Відкрито нову гробницю: <strong>${dmState.lobbyCode}</strong>.`);
  });

  document.getElementById('btnPartyShortRest').addEventListener('click', () => {
    const maxShort = GAME_CONSTANTS.limits.shortRestsMax ?? 2;
    if (dmState.shortRestsUsed >= maxShort) {
      addDmLog(`⚠️ Ліміт перекурів на цю вилазку (${maxShort}/${maxShort}) вже вичерпано!`);
      return;
    }
    dmState.shortRestsUsed += 1;
    const healedSummary = [];

    dmState.party.forEach(p => {
      p.shortRestsUsed = dmState.shortRestsUsed;
      const stats = calculateCharacterStats(p.character);
      const prevHp = p.character.hpCurrent ?? stats.hpMax;
      const halfMaxHp = Math.floor(stats.hpMax / 2);
      p.character.hpCurrent = Math.min(stats.hpMax, prevHp + halfMaxHp);
      const healedActual = p.character.hpCurrent - prevHp;

      if (p.isRemote) {
        sendDmCommand(dmState.lobbyCode, p.character.uid, { type: 'PARTY_REST', restType: 'short' });
      }

      healedSummary.push(`${p.character.name} (+${healedActual} ХП)`);
    });

    saveDmState();
    renderParty();
    addDmLog(
      `🔥 Загальний перекур <strong>(${dmState.shortRestsUsed}/${maxShort})</strong>: відновлено 50% макс. ХП` +
      (healedSummary.length ? ` — ${healedSummary.join(', ')}` : '') + '.'
    );
  });

  document.getElementById('btnPartyLongRest').addEventListener('click', () => {
    const years = Math.floor(Math.random() * 20) + 1;
    dmState.shortRestsUsed = 0;
    dmState.party.forEach(packet => {
      packet.shortRestsUsed = 0;
      packet.character.bones.forEach(b => {
        if (b.stateId === 1) b.stateId = 2;
      });
      const stats = calculateCharacterStats(packet.character);
      packet.character.hpCurrent = stats.hpMax;

      if (packet.isRemote) {
        sendDmCommand(dmState.lobbyCode, packet.character.uid, { type: 'PARTY_REST', restType: 'long' });
      }
    });
    saveDmState();
    renderParty();
    addDmLog(`⏳ Загін розсипався на довгий відпочинок і збирався <strong>${years} р.</strong>! Усі скелети повністю відновили ХП, кістки та перекури.`);
  });

  function rebuildDemoParty(count) {
    const remotes = dmState.party.filter(p => p.isRemote);
    const demos = Array.from({ length: count }, (_, i) => createDemoPlayerPacket(i));
    dmState.party = [...remotes, ...demos];
    if (!dmState.expandedUid && dmState.party.length) {
      dmState.expandedUid = dmState.party[0].character.uid;
      dmState.selectedBoneUid = dmState.party[0].character.bones[0]?.uid || null;
    }
    saveDmState();
    renderParty();
    renderSharedInventory();
    addDmLog(`🤖 Кількість демо-NPC оновлено: <strong>${count}</strong>.`);
  }

  document.getElementById('selectDemoCount').addEventListener('change', (e) => {
    rebuildDemoParty(Number(e.target.value));
  });

  document.getElementById('btnRegenParty').addEventListener('click', () => {
    rebuildDemoParty(Number(document.getElementById('selectDemoCount').value));
  });

  document.querySelectorAll('[data-dm-loot]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.dmLoot;
      let item = null;

      if (mode === 'bone') {
        item = generateBone(dmLootBoneType.value ? { typeId: Number(dmLootBoneType.value) } : {});
      } else if (mode === 'armor') {
        item = generateArmor(dmLootArmorType.value ? { typeId: Number(dmLootArmorType.value) } : {});
      } else if (mode === 'weapon') {
        item = generateWeapon();
      } else if (mode === 'potion') {
        item = generatePotion();
      } else {
        const pick = pickRandom(['bone', 'armor', 'weapon', 'potion']);
        item = pick === 'bone' ? generateBone()
          : pick === 'armor' ? generateArmor()
          : pick === 'weapon' ? generateWeapon()
          : generatePotion();
      }

      if (!item) return;

      dmState.sharedInventory.unshift(item);
      saveDmState();
      renderSharedInventory();
      const logName = (item.category === 'potion' || item.kind === 'potion')
        ? `🧪 Невідоме вариво — [${item.name}]`
        : item.name;
      addDmLog(`✨ У спільний інвентар додано: <strong>${logName}</strong>.`);
    });
  });

  const dmInventoryList = document.getElementById('dmInventoryList');

  dmInventoryList.addEventListener('change', (e) => {
    const qualSelect = e.target.closest('[data-bone-quality-idx]');
    if (qualSelect) {
      const idx = Number(qualSelect.dataset.boneQualityIdx);
      const item = dmState.sharedInventory[idx];
      if (item && item.stateId !== undefined) {
        item.stateId = Number(qualSelect.value);
        const stName = BONE_STATES_BY_ID[item.stateId]?.name || item.stateId;
        saveDmState();
        renderSharedInventory();
        addDmLog(`🔧 Майстер змінив стан кістки «${item.name}» на <strong>${stName}</strong>.`);
      }
    }
  });

  dmInventoryList.addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-del-inv]');
    if (delBtn) {
      const idx = Number(delBtn.dataset.delInv);
      dmState.sharedInventory.splice(idx, 1);
      saveDmState();
      renderSharedInventory();
      return;
    }

    const giveBtn = e.target.closest('[data-give-idx]');
    if (giveBtn) {
      const idx = Number(giveBtn.dataset.giveIdx);
      const targetSelect = document.getElementById(`giveTarget_${idx}`);
      const targetUid = targetSelect ? targetSelect.value : '';
      if (!targetUid) {
        alert('Оберіть зі списку, кому віддати цей предмет!');
        return;
      }
      const packet = dmState.party.find(p => p.character.uid === targetUid);
      const item = dmState.sharedInventory[idx];
      if (packet && item) {
        packet.inventory = packet.inventory || { bones: [], items: [] };
        const isBone = item.typeId !== undefined && item.stateId !== undefined;
        if (isBone) {
          packet.inventory.bones.push(item);
        } else {
          packet.inventory.items.push(item);
        }

        if (packet.isRemote) {
          sendDmCommand(dmState.lobbyCode, packet.character.uid, {
            type: 'GIVE_LOOT',
            bone: isBone ? item : null,
            item: isBone ? null : item
          });
        }

        dmState.sharedInventory.splice(idx, 1);
        saveDmState();
        renderSharedInventory();
        renderParty();
        addDmLog(`🎁 Предмет <strong>${item.name}</strong> передано гравцю <strong>${packet.character.name}</strong>.`);
      }
    }
  });

  document.getElementById('btnClearDmInv').addEventListener('click', () => {
    if (!dmState.sharedInventory.length) return;
    dmState.sharedInventory = [];
    saveDmState();
    renderSharedInventory();
    addDmLog('🗑️ Спільний інвентар Майстра очищено.');
  });

  document.querySelectorAll('[data-die]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sides = Number(btn.dataset.die);
      const res = Math.floor(Math.random() * sides) + 1;
      addDmLog(`🎲 Майстер кинув <strong>к${sides}</strong>: випало <strong>${res}</strong>.`);
    });
  });

  document.getElementById('btnClearLog').addEventListener('click', () => {
    dmState.logs = [];
    saveDmState();
    renderLogs();
  });

  renderParty();
  renderSharedInventory();
  renderLogs();
  subscribeToCurrentLobby();
}

initDmPage();