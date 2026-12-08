import { test } from "node:test";
import assert from "node:assert/strict";
import { createCache, cacheKey, CACHE_TTL_MS } from "./cache.js";

const base = { provider: "moonshot", baseUrl: "https://api.moonshot.ai/v1", model: "kimi-k2", system: "Be brief.", prompt: "Hi", files: ["a.txt"] };

test("same request within 10 minutes returns the saved answer", () => {
  let t = 0;
  const cache = createCache({ now: () => t });
  const key = cacheKey(base);
  cache.set(key, { text: "Hello!" });
  t = CACHE_TTL_MS - 1;
  assert.equal(cache.get(cacheKey({ ...base })).value.text, "Hello!");
});

test("answer expires after 10 minutes", () => {
  let t = 0;
  const cache = createCache({ now: () => t });
  cache.set(cacheKey(base), { text: "Hello!" });
  t = CACHE_TTL_MS;
  assert.equal(cache.get(cacheKey(base)), undefined);
});

test("any change in model, prompt, system or files gives a different key", () => {
  const k = cacheKey(base);
  for (const change of [{ model: "gpt-4o" }, { prompt: "Hi!" }, { system: "Be long." }, { files: ["b.txt"] }, { temperature: 0.5 }]) {
    assert.notEqual(cacheKey({ ...base, ...change }), k, JSON.stringify(change));
  }
});
