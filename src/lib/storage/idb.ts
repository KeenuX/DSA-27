import { get, set, del, keys } from 'idb-keyval';

const memoryFallback = new Map<string, unknown>();

function canUseIdb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  if (!canUseIdb()) {
    return memoryFallback.get(key) as T | undefined;
  }
  try {
    return await get<T>(key);
  } catch {
    return memoryFallback.get(key) as T | undefined;
  }
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  memoryFallback.set(key, value);
  if (!canUseIdb()) return;
  try {
    await set(key, value);
  } catch {
    // Fallback already holds value in memory
  }
}

export async function idbDel(key: string): Promise<void> {
  memoryFallback.delete(key);
  if (!canUseIdb()) return;
  try {
    await del(key);
  } catch {
    // Ignore
  }
}

export async function idbClearNamespace(prefix: string): Promise<void> {
  for (const k of Array.from(memoryFallback.keys())) {
    if (k.startsWith(prefix)) memoryFallback.delete(k);
  }
  if (!canUseIdb()) return;
  try {
    const allKeys = await keys();
    await Promise.all(
      allKeys
        .filter((k): k is string => typeof k === 'string' && k.startsWith(prefix))
        .map((k) => del(k))
    );
  } catch {
    // Ignore
  }
}
