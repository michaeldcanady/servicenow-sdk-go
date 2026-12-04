// Decides whether the nightly scan runs, and how many candidates it may file.
// The caps keep the backlog small enough for a person to triage.

export const MAX_NEW_PER_NIGHT = 3;
export const MAX_OPEN_CANDIDATES = 10;
/** The scan skips a night when main has had no commit this long. */
export const QUIET_HOURS = 25;

export interface NightFacts {
  readonly now: Date;
  /** When the latest commit on main landed, or undefined when unknown. */
  readonly lastMainCommit: Date | undefined;
  /** The number of open issues that carry the candidate mark. */
  readonly openCandidates: number;
}

export type NightDecision = { readonly run: true; readonly limit: number } | { readonly run: false; readonly reason: string };

export function decideNight(facts: NightFacts): NightDecision {
  if (facts.openCandidates >= MAX_OPEN_CANDIDATES) {
    return { run: false, reason: `${facts.openCandidates} candidates are open, so the scan pauses until a person triages some (the limit is ${MAX_OPEN_CANDIDATES}).` };
  }
  if (facts.lastMainCommit === undefined) {
    return { run: false, reason: "The scan couldn't find the latest commit on main." };
  }
  const hours = (facts.now.getTime() - facts.lastMainCommit.getTime()) / 3_600_000;
  if (hours > QUIET_HOURS) {
    return { run: false, reason: `Main has had no commit in ${QUIET_HOURS} hours, so there is nothing new to scan.` };
  }
  return { run: true, limit: Math.min(MAX_NEW_PER_NIGHT, MAX_OPEN_CANDIDATES - facts.openCandidates) };
}
