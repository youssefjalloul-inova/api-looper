// Auto-continue for answers that stop at the output limit (max_tokens).
// Kept in its own file so it can be tested without starting the MCP server.

export const MAX_CONTINUES = 3;
export const TAIL_CHARS = 2000; // how much of the answer so far we send back to the model

// Anthropic says "max_tokens"; OpenAI-compatible APIs say "length".
export const isCutOff = (stop) => stop === "max_tokens" || stop === "length";

export function continuePrompt(prompt, soFar, tailChars = TAIL_CHARS) {
  const tail = soFar.slice(-tailChars);
  return (
    `${prompt}\n\n---\n` +
    "Your previous answer to the task above was cut off by the output limit. " +
    "Here is the last part of what you wrote:\n" +
    `<<<\n${tail}\n>>>\n` +
    "Continue exactly where it stops. Do not repeat any text. Do not add an intro or a summary."
  );
}

// If the model repeats the end of the last part, drop the repeated text.
export function joinParts(soFar, next, maxOverlap = TAIL_CHARS) {
  const max = Math.min(maxOverlap, soFar.length, next.length);
  for (let n = max; n >= 20; n--) {
    if (soFar.endsWith(next.slice(0, n))) return soFar + next.slice(n);
  }
  return soFar + next;
}

/**
 * Calls `complete` and, while the answer stops at max_tokens, asks the model to carry on.
 * complete(args) must return { text, input, output, stop }.
 * onCall(result, index) runs after every API call (index 0 = first call). Use it to log usage.
 * canContinue() can return false to stop early (for example, when the token budget is used up).
 */
export async function completeWithContinues(complete, args, { onCall = () => {}, canContinue = () => true, maxContinues = MAX_CONTINUES } = {}) {
  let r = await complete(args);
  onCall(r, 0);
  let text = r.text ?? "";
  let input = r.input || 0;
  let output = r.output || 0;
  let continues = 0;

  while (isCutOff(r.stop) && continues < maxContinues && canContinue()) {
    continues++;
    r = await complete({ ...args, prompt: continuePrompt(args.prompt, text) });
    onCall(r, continues);
    text = joinParts(text, r.text ?? "");
    input += r.input || 0;
    output += r.output || 0;
  }

  return { text, input, output, stop: r.stop, continues, cutOff: isCutOff(r.stop) };
}
