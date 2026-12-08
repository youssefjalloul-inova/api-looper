import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultProject, resolveProject, cacheTokens, ledgerEntry } from "../server/project.js";

test("project defaults from the first input file's folder", () => {
  assert.equal(defaultProject(["/Users/yj/Projects/sanad/src/app.ts", "/x/bldr/a.js"]), "sanad");
  assert.equal(defaultProject(["C:\\work\\Play2Win\\index.html"]), "play-2-win");
  assert.equal(defaultProject(["/code/occams-router/README.md"]), "occam");
  assert.equal(defaultProject(["/tmp/notes/todo.md"]), "untagged");
  assert.equal(defaultProject([]), "untagged");
  assert.equal(defaultProject(undefined), "untagged");
});

test("an explicit project wins over the folder", () => {
  assert.equal(resolveProject("bldr", ["/p/sanad/a.ts"]), "bldr");
  assert.equal(resolveProject(undefined, ["/p/starwake/a.ts"]), "starwake");
});

test("cache tokens are read for each provider shape", () => {
  assert.deepEqual(cacheTokens({ cache_read_input_tokens: 50, cache_creation_input_tokens: 20 }), { cache_read: 50, cache_write: 20 });
  assert.deepEqual(cacheTokens({ prompt_tokens_details: { cached_tokens: 7 } }), { cache_read: 7, cache_write: 0 });
  assert.deepEqual(cacheTokens({ prompt_cache_hit_tokens: 9 }), { cache_read: 9, cache_write: 0 });
  assert.deepEqual(cacheTokens(undefined), { cache_read: 0, cache_write: 0 });
});

test("ledger line keeps old fields and adds the new ones", () => {
  const line = ledgerEntry({
    ts: 1, provider: "moonshot", model: "kimi-k2", ms: 300, project: "gus",
    result: { input: 10, output: 5, cache_read: 3, cache_write: 0, stop: "stop" },
  });
  assert.deepEqual(line, {
    ts: 1, provider: "moonshot", model: "kimi-k2", input: 10, output: 5, ms: 300,
    project: "gus", cache_read: 3, cache_write: 0, stop: "stop",
  });
});
