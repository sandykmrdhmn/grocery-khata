import type { AppData } from "../types";

const DB_NAME = "grocery-khata";
const DB_VERSION = 2;
const STORE_NAME = "snapshots";
const SNAPSHOT_KEY = "current";
let saveChain: Promise<void> = Promise.resolve();

function isMissingStoreError(error: unknown) {
  return error instanceof DOMException && (error.name === "NotFoundError" || error.message.includes("object stores"));
}

function fallbackLoad() {
  try {
    const raw = localStorage.getItem("grocery-khata-fallback");
    return raw ? (JSON.parse(raw) as AppData) : null;
  } catch {
    localStorage.removeItem("grocery-khata-fallback");
    return null;
  }
}

function fallbackSave(data: AppData) {
  try {
    localStorage.setItem("grocery-khata-fallback", JSON.stringify(data));
  } catch {
    // IndexedDB is the primary store; localStorage is only a small emergency fallback.
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Grocery Khata local database is blocked by another open tab."));
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.close();
        reject(new DOMException("Required object store was not found.", "NotFoundError"));
        return;
      }
      resolve(db);
    };
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        try {
          const tx = db.transaction(STORE_NAME, mode);
          const store = tx.objectStore(STORE_NAME);
          const request = run(store);
          request.onerror = () => reject(request.error);
          request.onsuccess = () => resolve(request.result);
          tx.oncomplete = () => db.close();
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        } catch (error) {
          db.close();
          reject(error);
        }
      }),
  );
}

function deleteDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Close other Grocery Khata tabs and retry local database repair."));
    request.onsuccess = () => resolve();
  });
}

export async function loadLocalData() {
  if (!("indexedDB" in window)) return fallbackLoad();
  try {
    return await transaction<AppData | undefined>("readonly", (store) => store.get(SNAPSHOT_KEY)).then((value) => value ?? fallbackLoad());
  } catch (error) {
    if (isMissingStoreError(error)) {
      await deleteDatabase();
      return fallbackLoad();
    }
    throw error;
  }
}

async function writeLocalData(data: AppData) {
  if (!("indexedDB" in window)) {
    fallbackSave(data);
    return;
  }
  try {
    await transaction<IDBValidKey>("readwrite", (store) => store.put(data, SNAPSHOT_KEY));
    fallbackSave(data);
  } catch (error) {
    if (!isMissingStoreError(error)) {
      fallbackSave(data);
      throw error;
    }
    await deleteDatabase();
    await transaction<IDBValidKey>("readwrite", (store) => store.put(data, SNAPSHOT_KEY));
    fallbackSave(data);
  }
}

export function saveLocalData(data: AppData) {
  const write = () => writeLocalData(data);
  const next = saveChain.then(write, write);
  saveChain = next.catch(() => undefined);
  return next;
}

export async function clearLocalData() {
  if ("indexedDB" in window) {
    try {
      await transaction<undefined>("readwrite", (store) => store.delete(SNAPSHOT_KEY));
    } catch (error) {
      if (!isMissingStoreError(error)) throw error;
      await deleteDatabase();
    }
  }
  localStorage.removeItem("grocery-khata-fallback");
}

export function downloadJsonBackup(data: AppData) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `grocery-khata-backup-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function parseBackupFile(file: File): Promise<AppData> {
  return file.text().then((text) => {
    const parsed = JSON.parse(text) as AppData;
    if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.groceryLists) || !Array.isArray(parsed.expenses)) {
      throw new Error("This backup does not match the Grocery Khata schema.");
    }
    return parsed;
  });
}
