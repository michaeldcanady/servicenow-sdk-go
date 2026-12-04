// Runs apidiff on the base and head checkouts and writes api.json. The head
// checkout holds code that a person or an agent wrote, and apidiff only loads
// and type-checks it. A failure is not an error here: the door classifier
// treats a failed check as one-way.

import { writeFileSync } from "node:fs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv } from "../shared/env.ts";
import { exec } from "../shared/exec.ts";
import { allChanges, modulePathOf, parseApidiff } from "./apidiff.ts";

/** The pinned apidiff version. Update it with a deliberate change. */
export const APIDIFF = "golang.org/x/exp/cmd/apidiff@v0.0.0-20261204195416-b0c589a68986";

export interface ApiResult {
  readonly failed: boolean;
  readonly changes: readonly string[];
  readonly detail: string;
}

async function main(): Promise<void> {
  const baseDir = requireEnv("BASE_DIR");
  const headDir = requireEnv("HEAD_DIR");
  const outDir = requireEnv("OUT_DIR");
  const exportFile = join(outDir, "base.api");
  let result: ApiResult;
  try {
    const modulePath = modulePathOf(readFileSync(join(baseDir, "go.mod"), "utf8"));
    await exec("go", ["run", APIDIFF, "-m", "-w", exportFile, modulePath], { cwd: baseDir });
    const compared = await exec("go", ["run", APIDIFF, "-m", exportFile, modulePath], { cwd: headDir });
    result = { failed: false, changes: allChanges(parseApidiff(compared.stdout)), detail: "" };
  } catch (error) {
    result = { failed: true, changes: [], detail: error instanceof Error ? error.message.slice(0, 500) : String(error) };
  }
  writeFileSync(join(outDir, "api.json"), JSON.stringify(result, null, 2));
}

if (isMain(import.meta.url)) {
  await main();
}
