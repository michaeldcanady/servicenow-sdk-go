// Clears the waiting mark from issues whose usage limit has probably reset,
// and starts the implement flow when issues are queued. It holds the default
// token plus permission to dispatch workflows, and it runs no model.

import { isMain, requireEnv } from "../shared/env.ts";
import { gh } from "../shared/gh.ts";
import { applyEvent, comment, listIssues } from "../shared/issue.ts";
import { LABELS } from "../shared/labels.ts";
import { plan, stageOf } from "../shared/lifecycle.ts";
import { pickable } from "../implement/queue.ts";
import { MAX_RESUMES, isDue, labeledAt, resumeCount, type TimelineEvent } from "./due.ts";

/** Reports whether the issue used all its resumes and the lifecycle allows stopping it. */
function resumeCapReached(issue: Awaited<ReturnType<typeof listIssues>>[number], events: readonly TimelineEvent[]): boolean {
  return resumeCount(events, LABELS.waiting) >= MAX_RESUMES && plan(issue.labels, "stopped") !== undefined;
}

async function resumeOne(repository: string, issue: Awaited<ReturnType<typeof listIssues>>[number], now: Date): Promise<void> {
  const timeline = JSON.parse((await gh(["api", `repos/${repository}/issues/${issue.number}/timeline`, "--paginate", "--slurp"])).stdout) as TimelineEvent[][];
  const events = timeline.flat();
  if (!isDue(labeledAt(events, LABELS.waiting), now)) {
    return;
  }
  // A cap stops the issue only where the lifecycle allows it. Anywhere else the mark just clears.
  if (resumeCapReached(issue, events)) {
    await applyEvent(issue.number, "stopped");
    await comment(issue.number, `This issue hit a usage limit ${MAX_RESUMES} times, so the factory stopped it. A person must decide what happens next.`);
    return;
  }
  await applyEvent(issue.number, "limit-cleared");
  console.log(`Resumed issue #${issue.number} at stage ${stageOf(issue.labels)}.`);
}

async function main(): Promise<void> {
  const repository = requireEnv("GITHUB_REPOSITORY");
  const now = new Date();
  const failures: string[] = [];

  for (const issue of await listIssues(LABELS.waiting)) {
    try {
      await resumeOne(repository, issue, now);
    } catch (error) {
      // One bad issue must not stop the sweep.
      failures.push(`#${issue.number}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  // Check the queue on every sweep, so a restart that failed earlier is found again.
  // Only the implement flow reports a usage limit today, so only it needs a restart.
  if (pickable(await listIssues(LABELS.implement)).length > 0) {
    await gh(["workflow", "run", "implement.yml", "--ref", "main"]);
  }
  if (failures.length > 0) {
    throw new Error(`Some issues failed:\n${failures.join("\n")}`);
  }
}

if (isMain(import.meta.url)) {
  await main();
}
