// The specifier's agent run. It holds only the agent credential and read-only
// repository access. It writes spec.md and result.json for the apply job.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runForText } from "../shared/agent.ts";
import { isMain, requireEnv } from "../shared/env.ts";
import { formatIssue, parseStoredIssue } from "../shared/issue.ts";
import { loadPrompt } from "../shared/prompt.ts";
import { specProblems } from "./spec-output.ts";

export interface SpecResult {
  readonly ok: boolean;
  readonly problems: readonly string[];
}

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const issue = parseStoredIssue(JSON.parse(readFileSync(join(outDir, "issue.json"), "utf8")));
  mkdirSync(outDir, { recursive: true });

  const prompt = loadPrompt("specifier", { ISSUE_NUMBER: String(issue.number), ISSUE_CONTEXT: formatIssue(issue) });
  let result: SpecResult;
  try {
    const run = await runForText(
      { role: "specifier", access: "read-only", prompt, name: `spec-${issue.number}` },
      "spec",
    );
    const problems = specProblems(run.output);
    writeFileSync(join(outDir, "spec.md"), run.output);
    result = { ok: problems.length === 0, problems };
  } catch (error) {
    result = { ok: false, problems: [error instanceof Error ? error.message : String(error)] };
  }
  writeFileSync(join(outDir, "result.json"), JSON.stringify(result, null, 2));
}

if (isMain(import.meta.url)) {
  await main();
}
