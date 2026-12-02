// js/sync.js

import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getDatabase,
  ref,
  set,
  push,
  remove,
  onValue,
  onChildAdded,
  onDisconnect,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';

const firebaseConfig = {
  apiKey: "AIzaSyB1STS4nTyc6XhZL6YCBPsEe7rUqiVL-m8",
  authDomain: "soup-blend-crawler.firebaseapp.com",
  databaseURL: "https://soup-blend-crawler-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "soup-blend-crawler",
  storageBucket: "soup-blend-crawler.firebasestorage.app",
  messagingSenderId: "135239652708",
  appId: "1:135239652708:web:d578e49c3d448f24639671",
  measurementId: "G-VCL41QM20N"
};

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== 'YOUR_API_KEY' &&
    firebaseConfig.databaseURL &&
    !firebaseConfig.databaseURL.includes('YOUR_PROJECT')
  );
}

let db = null;
if (isFirebaseConfigured()) {
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  db = getDatabase(app);
}

export function normalizeLobbyCode(code) {
  return String(code || '').trim().toUpperCase();
}

// ==========================================
// ФУНКЦІЇ ДЛЯ ГРАВЦЯ (skeleton.html / ui.js)
// ==========================================

export function connectPlayerToLobby(rawCode, getCurrentPacket, onDmCommand, onStatusChange) {
  const code = normalizeLobbyCode(rawCode);
  if (!code) return null;

  if (!db) {
    onStatusChange?.({ connected: false, error: 'Не вказано firebaseConfig у js/sync.js' });
    return null;
  }

  let activeCharUid = null;
  let unsubscribeCommands = null;
  let playerRef = null;
  const processedCmdIds = new Set();

  const bindCharacterChannel = (packet) => {
    const charUid = packet?.character?.uid;
    if (!charUid || charUid === activeCharUid) return;

    if (unsubscribeCommands) {
      unsubscribeCommands();
      unsubscribeCommands = null;
    }

    activeCharUid = charUid;
    playerRef = ref(db, `lobbies/${code}/players/${charUid}`);

    // Позначаємо офлайн, якщо гравець закрив вкладку (дані персонажа залишаються)
    const onlineRef = ref(db, `lobbies/${code}/players/${charUid}/online`);
    set(onlineRef, true);
    onDisconnect(onlineRef).set(false);

    // Слухаємо чергу команд від Майстра
    const cmdsRef = ref(db, `lobbies/${code}/commands/${charUid}`);
    unsubscribeCommands = onChildAdded(cmdsRef, async (snapshot) => {
      const cmdId = snapshot.key;
      const cmd = snapshot.val();
      if (!cmd || processedCmdIds.has(cmdId)) return;
      processedCmdIds.add(cmdId);

      // Видаляємо команду з черги, щоб не виконати повторно
      await remove(ref(db, `lobbies/${code}/commands/${charUid}/${cmdId}`));
      onDmCommand?.(cmd);
    });
  };

  const pushState = (packet) => {
    if (!packet?.character?.uid) return;
    bindCharacterChannel(packet);

    // Очищаємо undefined для Firebase
    const cleanPacket = JSON.parse(JSON.stringify({
      character: packet.character,
      shortRestsUsed: packet.shortRestsUsed || 0,
      inventory: packet.inventory || { bones: [], items: [] },
      online: true,
      updatedAt: serverTimestamp()
    }));

    set(playerRef, cleanPacket).catch((err) => {
      console.error('Firebase push error:', err);
      onStatusChange?.({ connected: false, error: err.message });
    });
  };

  // Одразу відправляємо поточний стан
  const initial = getCurrentPacket();
  if (initial?.character) {
    pushState(initial);
  }
  onStatusChange?.({ connected: true, code });

  return {
    code,
    pushState,
    disconnect() {
      if (unsubscribeCommands) unsubscribeCommands();
      if (activeCharUid) {
        set(ref(db, `lobbies/${code}/players/${activeCharUid}/online`), false).catch(() => {});
      }
      onStatusChange?.({ connected: false, code: null });
    }
  };
}

// ==========================================
// ФУНКЦІЇ ДЛЯ МАЙСТРА (dm.html / dm.js)
// ==========================================

export function listenLobbyPlayers(rawCode, onPlayersChanged) {
  const code = normalizeLobbyCode(rawCode);
  if (!db || !code) return () => {};

  const playersRef = ref(db, `lobbies/${code}/players`);
  return onValue(playersRef, (snapshot) => {
    const val = snapshot.val() || {};
    const list = Object.values(val).filter(p => p && p.character && p.character.uid);
    onPlayersChanged(list);
  });
}

export function sendDmCommand(rawCode, charUid, command) {
  const code = normalizeLobbyCode(rawCode);
  if (!db || !code || !charUid) return Promise.resolve(false);

  const cmdsRef = ref(db, `lobbies/${code}/commands/${charUid}`);
  const payload = JSON.parse(JSON.stringify({
    ...command,
    createdAt: serverTimestamp()
  }));

  return push(cmdsRef, payload)
    .then(() => true)
    .catch((err) => {
      console.error('Failed to send DM command:', err);
      return false;
    });
}

// ==========================================
// ПЕРЕДАЧА ВИКИНУТОГО / ВІДІРВАНОГО ЛУТУ В ІНВЕНТАР МАЙСТРА
// ==========================================

export function sendDroppedLootToDm(rawCode, payload) {
  const code = normalizeLobbyCode(rawCode);
  if (!db || !code) return Promise.resolve(false);

  const lootRef = ref(db, `lobbies/${code}/droppedLoot`);
  const cleanPayload = JSON.parse(JSON.stringify({
    ...payload,
    createdAt: serverTimestamp()
  }));

  return push(lootRef, cleanPayload)
    .then(() => true)
    .catch((err) => {
      console.error('Failed to send dropped loot to DM:', err);
      return false;
    });
}

export function listenLobbyDroppedLoot(rawCode, onLootReceived) {
  const code = normalizeLobbyCode(rawCode);
  if (!db || !code) return () => {};

  const processedIds = new Set();
  const lootRef = ref(db, `lobbies/${code}/droppedLoot`);

  return onChildAdded(lootRef, async (snapshot) => {
    const id = snapshot.key;
    const data = snapshot.val();
    if (!data || processedIds.has(id)) return;
    processedIds.add(id);

    await remove(ref(db, `lobbies/${code}/droppedLoot/${id}`));
    onLootReceived?.(data);
  });
}