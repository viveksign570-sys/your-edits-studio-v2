import type { SavedProjectPayload } from '../types/editor';

// Keep exact DB_NAME and STORE_NAME from existing YOUR EDITS website to preserve saved user projects
const DB_NAME = 'YourEditsStudioDB';
const STORE_NAME = 'projects';
const PROJECT_KEY = 'latestProject';
const LEGACY_LS_KEY = 'yourEditsProject';

function openStudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = (e) => resolve((e.target as IDBOpenDBRequest).result);
    req.onerror = (e) => reject((e.target as IDBOpenDBRequest).error);
  });
}

export async function saveStudioProject(payload: SavedProjectPayload): Promise<'indexeddb' | 'localstorage'> {
  try {
    const db = await openStudioDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(payload, PROJECT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject((e.target as IDBTransaction).error);
    });
    // Also save lightweight metadata timestamp in localStorage
    try {
      localStorage.setItem('yourEditsLastSaved', JSON.stringify({ fileName: payload.fileName, savedAt: payload.savedAt }));
    } catch {
      // Ignore quota errors for metadata
    }
    return 'indexeddb';
  } catch {
    // Fallback to localStorage for smaller payloads or restricted contexts
    localStorage.setItem(LEGACY_LS_KEY, JSON.stringify(payload));
    return 'localstorage';
  }
}

export async function loadStudioProject(): Promise<SavedProjectPayload | null> {
  try {
    const db = await openStudioDB();
    const record = await new Promise<SavedProjectPayload | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(PROJECT_KEY);
      req.onsuccess = (e) => resolve((e.target as IDBRequest).result as SavedProjectPayload | undefined);
      req.onerror = (e) => reject((e.target as IDBRequest).error);
    });
    if (record) return record;
  } catch {
    // Fallback below
  }

  try {
    const raw = localStorage.getItem(LEGACY_LS_KEY);
    if (raw) {
      return JSON.parse(raw) as SavedProjectPayload;
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export async function deleteStudioProject(): Promise<void> {
  try {
    const db = await openStudioDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(PROJECT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(LEGACY_LS_KEY);
    localStorage.removeItem('yourEditsLastSaved');
  } catch {
    // Ignore
  }
}
