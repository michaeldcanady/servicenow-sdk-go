// The last job of a retrospective. It files each finding as an issue. It runs
// no model.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isMain, requireEnv } from "../shared/env.ts";
import { ensureLabels } from "../shared/ensure-labels.ts";
import { gh } from "../shared/gh.ts";
import { isDuplicate } from "../improve/similar.ts";
import { RetroSchema, findingBody, labelsFor } from "./output.ts";

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const input = JSON.parse(readFileSync(join(outDir, "retro-input.json"), "utf8")) as { number: number };
  const { findings } = RetroSchema.parse(JSON.parse(readFileSync(join(outDir, "retro.json"), "utf8")));
  const existing = (JSON.parse((await gh(["issue", "list", "--state", "all", "--limit", "300", "--json", "title"])).stdout) as { title: string }[]).map((issue) => issue.title);

  for (const finding of findings) {
    if (isDuplicate(finding.title, existing)) {
      console.log(`Skipping a duplicate: ${finding.title}`);
      continue;
    }
    await ensureLabels(labelsFor());
    const labelArgs = labelsFor().flatMap((label) => ["--label", label]);
    const created = await gh(["issue", "create", "--title", finding.title, "--body-file", "-", ...labelArgs], { input: findingBody(finding, input.number) });
    console.log(created.stdout.trim());
    existing.push(finding.title);
  }
}

if (isMain(import.meta.url)) {
  await main();
}
