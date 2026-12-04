// Fetches the issue for the specifier and decides whether the spec flow may
// run on it. Writes issue.json for the agent job.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv, setOutput } from "../shared/env.ts";
import { viewIssue } from "../shared/issue.ts";
import { LABELS } from "../shared/labels.ts";
import { stageOf } from "../shared/lifecycle.ts";

async function main(): Promise<void> {
  const number = Number(requireEnv("ISSUE_NUMBER"));
  const outDir = requireEnv("OUT_DIR");
  const issue = await viewIssue(number);
  const stage = stageOf(issue.labels);

  if (stage !== "NeedsSpec" && stage !== "Respeccing") {
    console.log(`Issue #${number} is at stage ${stage}, so the spec flow skips it.`);
    setOutput("go", "false");
    return;
  }
  if (issue.labels.includes(LABELS.waiting)) {
    console.log(`Issue #${number} is waiting for a usage limit to reset, so the spec flow skips it.`);
    setOutput("go", "false");
    return;
  }
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "issue.json"), JSON.stringify(issue, null, 2));
  setOutput("go", "true");
}

if (isMain(import.meta.url)) {
  await main();
}
