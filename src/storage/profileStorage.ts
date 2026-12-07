import {
  AudioProfile,
  DEFAULT_PROFILES,
  normalizeProfileIcon,
  normalizeVibrationLevel,
  QuickTileSize,
  snapVolumeToTen,
} from '../types/profile';

const DB_NAME = 'ToneDeckDB';
const DB_VERSION = 1;
const STORE_NAME = 'audio_profiles';

const PREF_ACTIVE_PROFILE_ID = 'tonedeck_active_profile_id';
const PREF_DB_INITIALIZED = 'tonedeck_db_initialized';
const PREF_QUICK_TILE_SIZE = 'tonedeck_quick_tile_size';
const FALLBACK_PROFILES_KEY = 'tonedeck_profiles_fallback';

function normalizeProfile(raw: AudioProfile, fallbackOrder: number): AudioProfile {
  return {
    ...raw,
    icon: normalizeProfileIcon(raw.icon),
    ringVolume: snapVolumeToTen(raw.ringVolume),
    notificationVolume: snapVolumeToTen(raw.notificationVolume),
    mediaVolume: snapVolumeToTen(raw.mediaVolume),
    vibrationIntensity: normalizeVibrationLevel(raw.vibrationIntensity),
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : fallbackOrder,
  };
}

function sortProfiles(items: AudioProfile[]): AudioProfile[] {
  return [...items]
    .sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.updatedAt - b.updatedAt;
    })
    .map((item, index) => ({ ...item, order: index }));
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readLocalStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function getAllFromStore(db: IDBDatabase): Promise<AudioProfile[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const rawItems = (req.result as AudioProfile[]) || [];
      const normalized = rawItems.map((item, idx) => normalizeProfile(item, idx));
      resolve(sortProfiles(normalized));
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to read profiles'));
  });
}

function putInStore(db: IDBDatabase, profile: AudioProfile): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(profile);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save profile'));
  });
}

function putManyInStore(db: IDBDatabase, profiles: AudioProfile[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    profiles.forEach((profile) => store.put(profile));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save profiles'));
  });
}

function deleteFromStore(db: IDBDatabase, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete profile'));
  });
}

export interface StoredAppState {
  profiles: AudioProfile[];
  activeProfileId: string;
}

export async function loadAppStateFromStorage(): Promise<StoredAppState> {
  const savedActiveId = readLocalStorage<string>(PREF_ACTIVE_PROFILE_ID, '');
  const wasInitialized = readLocalStorage<boolean>(PREF_DB_INITIALIZED, false);

  try {
    const db = await openDatabase();
    let profiles = await getAllFromStore(db);

    if (profiles.length === 0 && !wasInitialized) {
      await putManyInStore(db, DEFAULT_PROFILES);
      profiles = [...DEFAULT_PROFILES];
      writeLocalStorage(PREF_DB_INITIALIZED, true);
      writeLocalStorage(FALLBACK_PROFILES_KEY, profiles);
    } else if (profiles.length > 0) {
      // Persist normalized 10-step volumes, 0-5 vibration, and order back cleanly
      await putManyInStore(db, profiles);
      writeLocalStorage(PREF_DB_INITIALIZED, true);
      writeLocalStorage(FALLBACK_PROFILES_KEY, profiles);
    }

    db.close();

    const activeExists = profiles.some((p) => p.id === savedActiveId);
    const resolvedActiveId = activeExists ? savedActiveId : profiles[0]?.id ?? '';
    if (resolvedActiveId) {
      writeLocalStorage(PREF_ACTIVE_PROFILE_ID, resolvedActiveId);
    }

    return { profiles, activeProfileId: resolvedActiveId };
  } catch {
    let profiles = sortProfiles(
      readLocalStorage<AudioProfile[]>(FALLBACK_PROFILES_KEY, []).map((item, idx) =>
        normalizeProfile(item, idx)
      )
    );
    if (profiles.length === 0 && !wasInitialized) {
      profiles = [...DEFAULT_PROFILES];
      writeLocalStorage(FALLBACK_PROFILES_KEY, profiles);
      writeLocalStorage(PREF_DB_INITIALIZED, true);
    }

    const activeExists = profiles.some((p) => p.id === savedActiveId);
    const resolvedActiveId = activeExists ? savedActiveId : profiles[0]?.id ?? '';
    if (resolvedActiveId) {
      writeLocalStorage(PREF_ACTIVE_PROFILE_ID, resolvedActiveId);
    }

    return { profiles, activeProfileId: resolvedActiveId };
  }
}

export async function upsertProfileInStorage(
  profile: AudioProfile,
  allProfilesSnapshot: AudioProfile[]
): Promise<void> {
  writeLocalStorage(FALLBACK_PROFILES_KEY, allProfilesSnapshot);
  writeLocalStorage(PREF_DB_INITIALIZED, true);

  try {
    const db = await openDatabase();
    await putInStore(db, profile);
    db.close();
  } catch {
    // Fallback mirror already saved in localStorage
  }
}

export async function saveProfilesOrderInStorage(
  orderedProfiles: AudioProfile[]
): Promise<void> {
  writeLocalStorage(FALLBACK_PROFILES_KEY, orderedProfiles);

  try {
    const db = await openDatabase();
    await putManyInStore(db, orderedProfiles);
    db.close();
  } catch {
    // Fallback mirror already saved in localStorage
  }
}

export async function deleteProfileFromStorage(
  id: string,
  remainingProfilesSnapshot: AudioProfile[]
): Promise<void> {
  writeLocalStorage(FALLBACK_PROFILES_KEY, remainingProfilesSnapshot);

  try {
    const db = await openDatabase();
    await deleteFromStore(db, id);
    await putManyInStore(db, remainingProfilesSnapshot);
    db.close();
  } catch {
    // Fallback mirror already updated in localStorage
  }
}

export function saveActiveProfileIdPreference(profileId: string): void {
  writeLocalStorage(PREF_ACTIVE_PROFILE_ID, profileId);
}

export function loadQuickTileSizePreference(): QuickTileSize {
  const saved = readLocalStorage<string>(PREF_QUICK_TILE_SIZE, 'wide');
  if (saved === 'tiny' || saved === 'compact' || saved === 'wide') {
    return saved;
  }
  return 'wide';
}

export function saveQuickTileSizePreference(size: QuickTileSize): void {
  writeLocalStorage(PREF_QUICK_TILE_SIZE, size);
}
