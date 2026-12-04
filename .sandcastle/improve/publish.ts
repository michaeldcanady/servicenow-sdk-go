// The last job of the nightly scan. It files each candidate as an issue. A
// dry run prints what it would file and files nothing. It runs no model.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv } from "../shared/env.ts";
import { ensureLabels } from "../shared/ensure-labels.ts";
import { gh } from "../shared/gh.ts";
import { CandidatesSchema, candidateBody, labelsFor } from "./output.ts";
import { isDuplicate } from "./similar.ts";

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const dryRun = process.env["DRY_RUN"] === "true";
  const existing = JSON.parse(readFileSync(join(outDir, "existing.json"), "utf8")) as string[];
  const { candidates } = CandidatesSchema.parse(JSON.parse(readFileSync(join(outDir, "candidates.json"), "utf8")));
  const filed: string[] = [];

  for (const candidate of candidates) {
    if (isDuplicate(candidate.title, [...existing, ...filed])) {
      console.log(`Skipping a duplicate: ${candidate.title}`);
      continue;
    }
    if (dryRun) {
      console.log(`Dry run. Would file: ${candidate.title}\n  labels: ${labelsFor(candidate).join(", ")}`);
    } else {
      await ensureLabels(labelsFor(candidate));
      const labelArgs = labelsFor(candidate).flatMap((label) => ["--label", label]);
      const created = await gh(["issue", "create", "--title", candidate.title, "--body-file", "-", ...labelArgs], { input: candidateBody(candidate) });
      console.log(created.stdout.trim());
    }
    filed.push(candidate.title);
  }
  console.log(`${dryRun ? "Would file" : "Filed"} ${filed.length} of ${candidates.length} candidates.`);
}

if (isMain(import.meta.url)) {
  await main();
}
