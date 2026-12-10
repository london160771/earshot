export function createTtlCache({ ttlMs, now = Date.now }) {
  const entries = new Map();
  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (now() - entry.storedAt > ttlMs) {
        entries.delete(key);
        return undefined;
      }
      return entry;
    },
    set(key, value) {
      entries.set(key, { value, storedAt: now() });
    },
    size() {
      return entries.size;
    },
  };
}
