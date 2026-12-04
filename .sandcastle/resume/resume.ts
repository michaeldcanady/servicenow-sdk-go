// Clears the waiting mark from issues whose usage limit has probably reset,
// and starts the flow that each one was in. It holds the default token plus
// permission to dispatch workflows, and it runs no model.

import { isMain, requireEnv } from "../shared/env.ts";
import { gh } from "../shared/gh.ts";
import { applyEvent, comment, listIssues } from "../shared/issue.ts";
import { LABELS } from "../shared/labels.ts";
import { stageOf } from "../shared/lifecycle.ts";
import { MAX_RESUMES, isDue, labeledAt, resumeCount, type TimelineEvent } from "./due.ts";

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
    if (resumeCount(timeline.flat(), LABELS.waiting) >= MAX_RESUMES) {
      await applyEvent(issue.number, "stopped");
      await comment(issue.number, `This issue hit a usage limit ${MAX_RESUMES} times, so the factory stopped it. A person must decide what happens next.`);
      continue;
    }
    await applyEvent(issue.number, "limit-cleared");
    // Only the implement flow reports a usage limit today, so only it needs a restart.
    if (stage === "Queued" || stage === "Recovering") {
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
