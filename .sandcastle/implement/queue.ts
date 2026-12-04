// Chooses the next issue for the implementer. Only one implement run goes at a
// time, so the order decides which issue gets the run.

import { isPickable } from "../shared/lifecycle.ts";
import { priorityRank } from "../shared/labels.ts";

export interface QueueIssue {
  readonly number: number;
  readonly labels: readonly string[];
  /** ISO 8601 creation time. */
  readonly createdAt: string;
}

/** Sorts by priority label, then oldest first, then issue number. Doesn't change its input. */
export function inQueueOrder<T extends QueueIssue>(issues: readonly T[]): T[] {
  return [...issues].sort(
    (a, b) =>
      priorityRank(a.labels) - priorityRank(b.labels) ||
      a.createdAt.localeCompare(b.createdAt) ||
      a.number - b.number,
  );
}

/** Returns the issues the implementer may pick, in queue order. */
export function pickable<T extends QueueIssue>(issues: readonly T[]): T[] {
  return inQueueOrder(issues.filter((issue) => isPickable(issue.labels)));
}

/** Returns the next issue to implement, or undefined when the queue is empty. */
export function pickNext<T extends QueueIssue>(issues: readonly T[]): T | undefined {
  return pickable(issues)[0];
}
