// Auto-save song settings in localStorage and recorded vocal PCM in IndexedDB

const STATE_KEY = 'song_studio_state_v1';
const DB_NAME = 'song_studio_db_v1';
const STORE_NAME = 'vocals';

export function saveState(state) {
  try {
    const clean = {
      title: state.title,
      styleId: state.styleId,
      bpm: state.bpm,
      keyId: state.keyId,
      loop: state.loop,
      metronome: state.metronome,
      countIn: state.countIn,
      recordWithBeat: state.recordWithBeat,
      drums: state.drums,
      pianoPattern: state.pianoPattern,
      stringsPattern: state.stringsPattern,
      acousticPattern: state.acousticPattern,
      tracks: state.tracks,
      vocal: state.vocal,
      voiceOffset: state.voiceOffset,
    };
    localStorage.setItem(STATE_KEY, JSON.stringify(clean));
  } catch (e) {
    // Ignore quota/private-mode storage errors
  }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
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

export async function saveVocalPcm(samples, sampleRate) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (!samples) {
        store.delete('main');
      } else {
        store.put({ samples, sampleRate }, 'main');
      }
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (e) {
    // Graceful fallback when IndexedDB is unavailable
  }
}

export async function loadVocalPcm() {
  try {
    const db = await openDb();
    const result = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get('main');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch (e) {
    return null;
  }
}
