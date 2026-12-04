// The retrospector's agent run. It reads the repository and the facts of one
// merged pull request, and returns at most two findings.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runForObject } from "../shared/agent.ts";
import { isMain, requireEnv } from "../shared/env.ts";
import { loadPrompt } from "../shared/prompt.ts";
import { RetroSchema } from "./output.ts";

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const input = JSON.parse(readFileSync(join(outDir, "retro-input.json"), "utf8")) as { number: number; summary: string; activity: string };
  const prompt = loadPrompt("retrospector", { PR_NUMBER: String(input.number), PR_CONTEXT: input.summary, ACTIVITY: input.activity });
  const result = await runForObject({ role: "retrospector", access: "read-only", prompt, name: `retro-${input.number}`, cwd: process.cwd(), idleTimeoutSeconds: 600 }, "retro", RetroSchema);
  writeFileSync(join(outDir, "retro.json"), JSON.stringify(result.output, null, 2));
}

if (isMain(import.meta.url)) {
  await main();
}
