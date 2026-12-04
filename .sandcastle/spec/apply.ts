// Applies the specifier's result. It holds the default workflow token only.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv } from "../shared/env.ts";
import { parseStoredIssue } from "../shared/issue.ts";
import { failSpec, finishSpec } from "./finish.ts";
import type { SpecResult } from "./spec.ts";

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const workflowFile = requireEnv("WORKFLOW_FILE");
  const issue = parseStoredIssue(JSON.parse(readFileSync(join(outDir, "issue.json"), "utf8")));
  const result = JSON.parse(readFileSync(join(outDir, "result.json"), "utf8")) as SpecResult;

  if (result.ok && existsSync(join(outDir, "spec.md"))) {
    await finishSpec(issue.number, issue.body, readFileSync(join(outDir, "spec.md"), "utf8"), process.env["SPEC_BASE"] || undefined);
    return;
  }
  await failSpec(issue.number, result.problems, workflowFile);
}

if (isMain(import.meta.url)) {
  await main();
}
