// Auto-save Song Studio 2.0 state, Saved Sets (Projects), and multi-pad vocal PCM in IndexedDB

const STATE_KEY = 'song_studio_v21_state';
const SETS_KEY = 'song_studio_v2_sets';
const DB_NAME = 'song_studio_v2_db';
const STORE_NAME = 'pad_vocals';

export function saveState(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch (e) {}
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function listSavedSets() {
  try {
    const raw = localStorage.getItem(SETS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

export function saveNamedSet(name, stateSnapshot) {
  const sets = listSavedSets();
  const id = 'set_' + Date.now();
  const entry = {
    id,
    name: name || stateSnapshot.title || 'Untitled Set',
    savedAt: new Date().toISOString(),
    packId: stateSnapshot.packId,
    bpm: stateSnapshot.bpm,
    state: JSON.parse(JSON.stringify(stateSnapshot)),
  };
  sets.unshift(entry);
  try {
    localStorage.setItem(SETS_KEY, JSON.stringify(sets.slice(0, 20)));
  } catch (e) {}
  return entry;
}

export function deleteNamedSet(id) {
  const sets = listSavedSets().filter(s => s.id !== id);
  try {
    localStorage.setItem(SETS_KEY, JSON.stringify(sets));
  } catch (e) {}
  return sets;
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No IndexedDB'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePadVocalPcm(padId, samples, sampleRate) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (!samples) store.delete(padId);
      else store.put({ samples, sampleRate }, padId);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (e) {}
}

export async function loadAllPadVocals() {
  try {
    const db = await openDb();
    const out = {};
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.openCursor();
      req.onsuccess = (ev) => {
        const cursor = ev.target.result;
        if (cursor) {
          out[cursor.key] = cursor.value;
          cursor.continue();
        } else {
          resolve();
        }
      };
      req.onerror = () => reject(req.error);
    });
    db.close();
    return out;
  } catch (e) {
    return {};
  }
}
