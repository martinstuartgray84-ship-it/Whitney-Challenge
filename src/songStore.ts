/**
 * One-time song persistence (web).
 *
 * The player loads their OWN song file and calibrates the drop ONCE; we keep
 * the audio bytes in IndexedDB and the metadata (name + drop time) in
 * localStorage, so every later visit auto-loads it. Nothing copyrighted ships
 * in the app — the file lives only in the user's own browser storage.
 *
 * Web-only for now (guarded by Platform). On native this no-ops and the app
 * falls back to load-per-session; a native equivalent (expo-file-system +
 * AsyncStorage) can be added later.
 */
import { Platform } from "react-native";

const g: any = globalThis as any;
const META_KEY = "whitney.song.meta.v1";
const DB_NAME = "whitney-challenge";
const STORE = "files";
const SONG_KEY = "song";

export interface SongMeta {
  name: string;
  dropMs: number;
}

export const persistenceSupported =
  Platform.OS === "web" && typeof g.indexedDB !== "undefined";

function openDb(): Promise<any> {
  return new Promise((resolve, reject) => {
    const req = g.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(key: string, val: any): Promise<void> {
  const db = await openDb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(val, key);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

async function idbGet(key: string): Promise<any> {
  const db = await openDb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, "readonly");
    const r = tx.objectStore(STORE).get(key);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

function readMeta(): SongMeta | null {
  try {
    const s = g.localStorage?.getItem(META_KEY);
    return s ? (JSON.parse(s) as SongMeta) : null;
  } catch {
    return null;
  }
}

/** Save the picked song (bytes + metadata) so it auto-loads next time. */
export async function saveSong(blob: any, meta: SongMeta): Promise<void> {
  if (!persistenceSupported) return;
  await idbPut(SONG_KEY, blob);
  g.localStorage.setItem(META_KEY, JSON.stringify(meta));
}

/** Update just the calibrated drop time for the already-saved song. */
export async function updateSavedDrop(dropMs: number): Promise<void> {
  if (!persistenceSupported) return;
  const m = readMeta();
  if (!m) return;
  g.localStorage.setItem(META_KEY, JSON.stringify({ ...m, dropMs }));
}

/** Load a previously saved song as a playable object URL, or null if none. */
export async function loadSavedSong(): Promise<{ uri: string; meta: SongMeta } | null> {
  if (!persistenceSupported) return null;
  const meta = readMeta();
  if (!meta) return null;
  const blob = await idbGet(SONG_KEY);
  if (!blob || (blob.size != null && blob.size === 0)) return null;
  return { uri: g.URL.createObjectURL(blob), meta };
}

/** Forget the saved song (so the player can pick a different one). */
export async function clearSavedSong(): Promise<void> {
  if (!persistenceSupported) return;
  try {
    g.localStorage.removeItem(META_KEY);
    await idbPut(SONG_KEY, new g.Blob([]));
  } catch {}
}
