import type { StorageAdapter } from "./types";

function createStorageAdapter(store: Storage): StorageAdapter {
  return {
    get: (key) => store.getItem(key),
    set: (key, value) => store.setItem(key, value),
    remove: (key) => store.removeItem(key),
  };
}

export const createSessionStorageAdapter = () => createStorageAdapter(sessionStorage);
export const createLocalStorageAdapter = () => createStorageAdapter(localStorage);

export function storageKey(appID: string): string {
  return `miniapp:code_verifier:${appID}`;
}

export function sessionKey(appID: string): string {
  return `miniapp:session:${appID}`;
}
