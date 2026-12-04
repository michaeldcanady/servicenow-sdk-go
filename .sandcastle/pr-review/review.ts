// The reviewer's agent run. It runs in a trusted checkout of the base branch,
// and the pull request's files sit in a separate directory that the agent can
// read. Claude Code loads hooks and settings from its working directory only,
// so code under review can't configure the agent that reviews it.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runForObject } from "../shared/agent.ts";
import { isMain, requireEnv } from "../shared/env.ts";
import { loadPrompt } from "../shared/prompt.ts";
import type { PrInfo } from "./prepare.ts";
import { ReviewSchema } from "./review-output.ts";

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const headDir = requireEnv("HEAD_DIR");
  const info = JSON.parse(readFileSync(join(outDir, "pr.json"), "utf8")) as PrInfo;

  const prompt = loadPrompt("reviewer", {
    PR_NUMBER: String(info.number),
    PR_CONTEXT: info.prContext,
    SPEC_CONTEXT: info.specContext,
    DIFF_FILE: join(outDir, "diff.patch"),
    HEAD_DIR: headDir,
  });
  const result = await runForObject(
    { role: "reviewer", situation: info.situation, access: "read-only", prompt, name: `review-${info.number}`, cwd: process.cwd(), addDirs: [headDir, outDir], idleTimeoutSeconds: 600 },
    "review",
    ReviewSchema,
  );
  writeFileSync(join(outDir, "review.json"), JSON.stringify(result.output, null, 2));
}

if (isMain(import.meta.url)) {
  await main();
}
