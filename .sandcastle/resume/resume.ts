// Clears the waiting mark from issues whose usage limit has probably reset,
// and starts the flow that each one was in. It holds the default token plus
// permission to dispatch workflows, and it runs no model.

import { isMain, requireEnv } from "../shared/env.ts";
import { gh } from "../shared/gh.ts";
import { applyEvent, listIssues } from "../shared/issue.ts";
import { LABELS } from "../shared/labels.ts";
import { stageOf } from "../shared/lifecycle.ts";
import { isDue, labeledAt, type TimelineEvent } from "./due.ts";

async function main(): Promise<void> {
  const repository = requireEnv("GITHUB_REPOSITORY");
  const now = new Date();
  let dispatchImplement = false;

  for (const issue of await listIssues(LABELS.waiting)) {
    const timeline = JSON.parse((await gh(["api", `repos/${repository}/issues/${issue.number}/timeline`, "--paginate", "--slurp"])).stdout) as TimelineEvent[][];
    if (!isDue(labeledAt(timeline.flat(), LABELS.waiting), now)) {
      continue;
    }
    const stage = stageOf(issue.labels);
    await applyEvent(issue.number, "limit-cleared");
    if (stage === "NeedsSpec" || stage === "Respeccing") {
      await gh(["workflow", "run", "spec.yml", "--ref", "main", "-f", `issue=${issue.number}`]);
    } else if (stage === "Queued" || stage === "Recovering") {
      dispatchImplement = true;
    }
    console.log(`Resumed issue #${issue.number} at stage ${stage}.`);
  }
  if (dispatchImplement) {
    await gh(["workflow", "run", "implement.yml", "--ref", "main"]);
  }
}

if (isMain(import.meta.url)) {
  await main();
}
