// The implementer's agent run. It holds only the agent credential, and the
// workflow gives it a token-free checkout. It writes result.json and notes.md
// for the publish job.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runForCommits } from "../shared/agent.ts";
import { isMain, requireEnv } from "../shared/env.ts";
import { formatIssue, parseStoredIssue } from "../shared/issue.ts";
import { loadPrompt } from "../shared/prompt.ts";
import { branchFor } from "./branch.ts";
import { ALL_SIGNALS } from "./outcome.ts";

export interface RunResult {
  readonly commits: number;
  /** The tail of the agent's output, which holds its signal and reason. */
  readonly stdout: string;
}

const MAX_STDOUT = 20_000;

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const issue = parseStoredIssue(JSON.parse(readFileSync(join(outDir, "issue.json"), "utf8")));
  mkdirSync(outDir, { recursive: true });

  const prompt = loadPrompt("implementer", {
    ISSUE_NUMBER: String(issue.number),
    ISSUE_CONTEXT: formatIssue(issue),
    BRANCH: branchFor(issue.number),
    NOTES_FILE: join(outDir, "notes.md"),
  });

  let result: RunResult;
  try {
    const run = await runForCommits({
      role: "implementer",
      access: "edit",
      prompt,
      name: `implement-${issue.number}`,
      completionSignals: ALL_SIGNALS,
      idleTimeoutSeconds: 900,
    });
    result = { commits: run.commits.length, stdout: run.stdout.slice(-MAX_STDOUT) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    result = { commits: 0, stdout: `<reason>${message}</reason>` };
  }
  writeFileSync(join(outDir, "result.json"), JSON.stringify(result, null, 2));
}

if (isMain(import.meta.url)) {
  await main();
}
