// The improver's agent run. It reads the repository and returns candidate
// issues. It can't write anything.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runForObject } from "../shared/agent.ts";
import { isMain, requireEnv } from "../shared/env.ts";
import { loadPrompt } from "../shared/prompt.ts";
import { CandidatesSchema } from "./output.ts";

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const existing = JSON.parse(readFileSync(join(outDir, "existing.json"), "utf8")) as string[];
  const limit = readFileSync(join(outDir, "limit.txt"), "utf8").trim();

  const prompt = loadPrompt("improver", {
    LIMIT: limit,
    EXISTING_TITLES: existing.map((title) => `- ${title.replace(/\s+/g, " ").slice(0, 200)}`).join("\n"),
  });
  const result = await runForObject({ role: "improver", access: "read-only", prompt, name: "improve", cwd: process.cwd(), idleTimeoutSeconds: 900 }, "candidates", CandidatesSchema);
  writeFileSync(join(outDir, "candidates.json"), JSON.stringify(result.output, null, 2));
}

if (isMain(import.meta.url)) {
  await main();
}
