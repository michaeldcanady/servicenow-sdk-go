// The last job of the nightly scan. It files each candidate as an issue, up to
// the allowance that the prepare job set. A dry run prints what it would file
// and files nothing. It runs no model.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv } from "../shared/env.ts";
import { fileIssue } from "../shared/file-issue.ts";
import { existingTitles } from "../shared/issue.ts";
import { isDuplicate } from "../shared/similar.ts";
import { CandidatesSchema, candidateBody, labelsFor } from "./output.ts";

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const dryRun = process.env["DRY_RUN"] === "true";
  const limit = Number(readFileSync(join(outDir, "limit.txt"), "utf8").trim());
  const { candidates } = CandidatesSchema.parse(JSON.parse(readFileSync(join(outDir, "candidates.json"), "utf8")));
  // Read the live titles again, so a rerun after a partial publish doesn't file an issue twice.
  const known = [...(JSON.parse(readFileSync(join(outDir, "existing.json"), "utf8")) as string[]), ...(dryRun ? [] : await existingTitles())];
  const filed: string[] = [];

  for (const candidate of candidates) {
    if (filed.length >= limit) {
      console.log(`Stopping at the allowance of ${limit}. Skipping: ${candidate.title}`);
      continue;
    }
    if (isDuplicate(candidate.title, [...known, ...filed])) {
      console.log(`Skipping a duplicate: ${candidate.title}`);
      continue;
    }
    const labels = labelsFor(candidate);
    if (dryRun) {
      console.log(`Dry run. Would file: ${candidate.title}\n  labels: ${labels.join(", ")}`);
    } else {
      console.log(await fileIssue({ title: candidate.title, body: candidateBody(candidate), labels }));
    }
    filed.push(candidate.title);
  }
  console.log(`${dryRun ? "Would file" : "Filed"} ${filed.length} of ${candidates.length} candidates.`);
}

if (isMain(import.meta.url)) {
  await main();
}
