// Project tags and usage-ledger helpers for API Looper.
// Kept apart from index.js so they can be tested without starting the MCP server.

import path from "node:path";

export const PROJECTS = ["sanad", "play-2-win", "occam", "bldr", "inova", "starwake", "ikraa", "gus", "other"];
export const UNTAGGED = "untagged";

// Folder names that mean the same project.
const ALIASES = {
  "play2win": "play-2-win",
  "play-to-win": "play-2-win",
  "occams-router": "occam",
  "occams-router-ai": "occam",
  "occam-router": "occam",
  "iqra": "ikraa",
  "higus": "gus",
  "higus-ai": "gus",
  "starwake-game": "starwake",
};

function normalise(name) {
  return String(name)
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function projectFromFolder(name) {
  const n = normalise(name);
  if (PROJECTS.includes(n)) return n;
  return ALIASES[n] ?? null;
}

// Look at the folders of the first input file, nearest folder first.
// The first folder that names a known project wins. Otherwise "untagged".
export function defaultProject(inputFiles) {
  const first = Array.isArray(inputFiles) ? inputFiles.find((f) => typeof f === "string" && f.trim()) : null;
  if (!first) return UNTAGGED;
  const dirs = path.dirname(first.replace(/\\/g, "/")).split("/").filter(Boolean).reverse();
  for (const d of dirs) {
    const p = projectFromFolder(d);
    if (p) return p;
  }
  return UNTAGGED;
}

export function resolveProject(project, inputFiles) {
  return project || defaultProject(inputFiles);
}

// Cache token counts differ by provider. Missing values become 0.
export function cacheTokens(usage = {}) {
  const read =
    usage.cache_read_input_tokens ??                 // Anthropic
    usage.prompt_tokens_details?.cached_tokens ??    // OpenAI, OpenRouter, Gemini
    usage.prompt_cache_hit_tokens ??                 // DeepSeek
    usage.cached_tokens ??                           // Moonshot (Kimi)
    0;
  const write =
    usage.cache_creation_input_tokens ??             // Anthropic
    usage.prompt_tokens_details?.cache_write_tokens ?? // OpenRouter
    0;
  return { cache_read: Number(read) || 0, cache_write: Number(write) || 0 };
}

// One usage.jsonl line. Old fields first, new fields added after.
export function ledgerEntry({ ts, provider, model, result, ms, project }) {
  return {
    ts,
    provider,
    model,
    input: result.input,
    output: result.output,
    ms,
    project,
    cache_read: result.cache_read ?? 0,
    cache_write: result.cache_write ?? 0,
    stop: result.stop ?? null,
  };
}
