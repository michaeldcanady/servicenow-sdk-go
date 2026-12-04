// Decides when an issue that hit a usage limit may run again. The reset time
// isn't known, so the factory waits a fixed time after the issue parked.

/** The factory assumes a usage limit resets after about five hours. This value is an estimate. */
export const RESUME_AFTER_HOURS = 5;

export interface TimelineEvent {
  readonly event: string;
  readonly label?: { readonly name: string } | null;
  readonly created_at: string;
}

/** Returns when `label` was last added, or undefined when the timeline never shows it. */
export function labeledAt(events: readonly TimelineEvent[], label: string): Date | undefined {
  const times = events
    .filter((entry) => entry.event === "labeled" && entry.label?.name === label)
    .map((entry) => new Date(entry.created_at).getTime())
    .filter((time) => !Number.isNaN(time));
  return times.length === 0 ? undefined : new Date(Math.max(...times));
}

/** An issue may resume this many times before a person looks at it. */
export const MAX_RESUMES = 3;

/** Returns how many times `label` was removed, which counts the resumes. */
export function resumeCount(events: readonly TimelineEvent[], label: string): number {
  return events.filter((entry) => entry.event === "unlabeled" && entry.label?.name === label).length;
}

/** Reports whether an issue that parked at `since` may run again at `now`. An unknown time counts as due. */
export function isDue(since: Date | undefined, now: Date): boolean {
  if (since === undefined) {
    return true;
  }
  return now.getTime() - since.getTime() >= RESUME_AFTER_HOURS * 3_600_000;
}
