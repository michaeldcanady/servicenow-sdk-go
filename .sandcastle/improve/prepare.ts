// The first job of the nightly scan. It decides whether the scan runs and how
// many candidates it may file, and it lists the open issue titles that the
// improver must not repeat. It holds the default read-only token.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv, setOutput } from "../shared/env.ts";
import { gh, git } from "../shared/gh.ts";
import { LABELS } from "../shared/labels.ts";
import { decideNight } from "./night.ts";

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  mkdirSync(outDir, { recursive: true });

  const stamp = (await git(["log", "-1", "--format=%cI", "origin/main"])).stdout.trim();
  const candidates = JSON.parse((await gh(["issue", "list", "--state", "open", "--label", LABELS.candidate, "--limit", "200", "--json", "number"])).stdout) as unknown[];
  const decision = decideNight({ now: new Date(), lastMainCommit: stamp === "" ? undefined : new Date(stamp), openCandidates: candidates.length });

  if (!decision.run) {
    console.log(decision.reason);
    setOutput("go", "false");
    return;
  }
  // Every open and recently closed issue counts, so the scan doesn't repeat an idea that a person rejected.
  const open = JSON.parse((await gh(["issue", "list", "--state", "all", "--limit", "300", "--json", "title"])).stdout) as { title: string }[];
  writeFileSync(join(outDir, "existing.json"), JSON.stringify(open.map((issue) => issue.title)));
  writeFileSync(join(outDir, "limit.txt"), String(decision.limit));
  setOutput("go", "true");
}

if (isMain(import.meta.url)) {
  await main();
}
