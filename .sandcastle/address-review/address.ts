// The addresser's agent run. The pull request's branch is checked out in a
// separate directory with no credentials. The agent commits there, and a later
// job checks the commits and pushes them.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runForCommits } from "../shared/agent.ts";
import { isMain, requireEnv } from "../shared/env.ts";
import { loadPrompt } from "../shared/prompt.ts";
import type { AddressInput } from "./prepare.ts";

const MAX_STDOUT = 20_000;

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const headDir = requireEnv("HEAD_DIR");
  const input = JSON.parse(readFileSync(join(outDir, "address.json"), "utf8")) as AddressInput;
  const prompt = loadPrompt("addresser", {
    PR_NUMBER: String(input.number),
    BRANCH: input.branch,
    HEAD_DIR: headDir,
    FINDINGS: input.findings,
    ROUND_TRAILER: input.trailer,
  });
  let stdout: string;
  try {
    const run = await runForCommits({
      role: "addresser",
      access: "edit",
      prompt,
      name: `address-${input.number}`,
      completionSignals: ["<promise>COMPLETE</promise>", "<promise>DECLINED</promise>"],
      idleTimeoutSeconds: 600,
      cwd: process.cwd(),
      addDirs: [headDir],
    });
    stdout = run.stdout.slice(-MAX_STDOUT);
  } catch (error) {
    stdout = `<promise>DECLINED</promise><reason>${error instanceof Error ? error.message : String(error)}</reason>`;
  }
  writeFileSync(join(outDir, "address-result.json"), JSON.stringify({ stdout }, null, 2));
}

if (isMain(import.meta.url)) {
  await main();
}
