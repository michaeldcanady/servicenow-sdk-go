// The last job of a retrospective. It files each finding as an issue. It runs
// no model.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv } from "../shared/env.ts";
import { fileIssue } from "../shared/file-issue.ts";
import { existingTitles } from "../shared/issue.ts";
import { isDuplicate } from "../shared/similar.ts";
import { RetroSchema, findingBody, labelsFor } from "./output.ts";

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const input = JSON.parse(readFileSync(join(outDir, "retro-input.json"), "utf8")) as { number: number };
  const { findings } = RetroSchema.parse(JSON.parse(readFileSync(join(outDir, "retro.json"), "utf8")));
  const known = await existingTitles();

  for (const finding of findings) {
    if (isDuplicate(finding.title, known)) {
      console.log(`Skipping a duplicate: ${finding.title}`);
      continue;
    }
    console.log(await fileIssue({ title: finding.title, body: findingBody(finding, input.number), labels: labelsFor() }));
    known.push(finding.title);
  }
}

if (isMain(import.meta.url)) {
  await main();
}
