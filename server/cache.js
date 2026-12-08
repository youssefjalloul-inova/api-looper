// Short-lived answer cache: stops paying twice for the exact same request.
// A request matches only if the model, prompt, system text, files and settings are all identical.
// Lives in memory only, so it is cleared when Claude Desktop restarts the extension.

import crypto from "node:crypto";

export const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ENTRIES = 200;

// Builds one fingerprint for a request. Any change in any field gives a different key.
export function cacheKey({ provider, baseUrl, model, system, prompt, files, max_tokens, temperature }) {
  const parts = {
    provider: provider ?? "",
    baseUrl: baseUrl ?? "",
    model: model ?? "",
    system: system ?? "",
    prompt: prompt ?? "",
    files: files ?? [],
    max_tokens: max_tokens ?? null,
    temperature: temperature ?? null,
  };
  return crypto.createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}

export function createCache({ ttlMs = CACHE_TTL_MS, maxEntries = MAX_ENTRIES, now = () => Date.now() } = {}) {
  const store = new Map();

  function prune() {
    const t = now();
    for (const [k, v] of store) if (v.expires <= t) store.delete(k);
    while (store.size > maxEntries) store.delete(store.keys().next().value); // drop oldest
  }

  return {
    get(key) {
      const hit = store.get(key);
      if (!hit) return undefined;
      if (hit.expires <= now()) {
        store.delete(key);
        return undefined;
      }
      return { value: hit.value, ageMs: now() - hit.savedAt };
    },
    set(key, value) {
      store.delete(key);
      store.set(key, { value, savedAt: now(), expires: now() + ttlMs });
      prune();
    },
    get size() {
      prune();
      return store.size;
    },
  };
}
