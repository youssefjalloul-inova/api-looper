import { test } from "node:test";
import assert from "node:assert/strict";
import { completeWithContinues, MAX_CONTINUES } from "../server/continue.js";

// A fake model that returns the given replies in order and remembers each prompt.
function fakeModel(replies) {
  const prompts = [];
  const complete = async ({ prompt }) => {
    prompts.push(prompt);
    return { input: 10, output: 5, ...replies[prompts.length - 1] };
  };
  return { complete, prompts };
}

test("continues after max_tokens and joins the parts", async () => {
  const { complete, prompts } = fakeModel([
    { text: "Part one. ", stop: "max_tokens" },
    { text: "Part two. ", stop: "length" },
    { text: "Done.", stop: "end_turn" },
  ]);
  const logged = [];
  const r = await completeWithContinues(complete, { prompt: "Write it." }, { onCall: (p) => logged.push(p.stop) });

  assert.equal(r.text, "Part one. Part two. Done.");
  assert.equal(r.continues, 2);
  assert.equal(r.cutOff, false);
  assert.equal(r.output, 15);
  assert.deepEqual(logged, ["max_tokens", "length", "end_turn"]);
  // Each continue sends the original task plus the end of the answer so far.
  assert.ok(prompts[1].startsWith("Write it."));
  assert.ok(prompts[2].includes("Part one. Part two. "));
});

test("stops after 3 continues", async () => {
  const { complete, prompts } = fakeModel(Array(10).fill({ text: "x", stop: "max_tokens" }));
  const r = await completeWithContinues(complete, { prompt: "Long task" });
  assert.equal(prompts.length, 1 + MAX_CONTINUES);
  assert.equal(r.continues, 3);
  assert.equal(r.cutOff, true);
});

test("drops text the model repeats", async () => {
  const end = "the quick brown fox jumps over the lazy dog";
  const { complete } = fakeModel([
    { text: `Start. ${end}`, stop: "max_tokens" },
    { text: `${end} and then ran away.`, stop: "stop" },
  ]);
  const r = await completeWithContinues(complete, { prompt: "Story" });
  assert.equal(r.text, `Start. ${end} and then ran away.`);
});
