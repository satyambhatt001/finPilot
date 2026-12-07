// Tiny key/value persistence for the frontend-only build.
// Web: localStorage (data survives a page refresh). Native: in-memory only.
const memory: Record<string, string> = {};

const hasLocalStorage = () => {
  try {
    return typeof window !== "undefined" && !!window.localStorage;
  } catch {
    return false;
  }
};

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = hasLocalStorage() ? window.localStorage.getItem(key) : memory[key];
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  try {
    if (hasLocalStorage()) window.localStorage.setItem(key, raw);
    else memory[key] = raw;
  } catch {
    memory[key] = raw;
  }
}

export function removeKey(key: string) {
  try {
    if (hasLocalStorage()) window.localStorage.removeItem(key);
  } catch {}
  delete memory[key];
}

export const uid = () =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });

export const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
