// Reads what the implementer's run says about itself and decides which
// lifecycle event follows. The run succeeds only when it signals completion
// and leaves at least one commit.

import type { IssueEvent } from "../shared/lifecycle.ts";
import { isUsageLimit } from "../shared/usage-limit.ts";

/** The signals that mean the agent chose to stop, and why each one exists. */
export const STOP_SIGNALS = {
  SPEC_STALE: "the code changed so that the spec no longer applies",
  SPEC_PROTECTED: "the spec needs a change under .github/workflows/, which agents never edit",
  SPEC_BREAKING: "the spec needs a breaking change, which agents never ship",
} as const;
export type StopSignal = keyof typeof STOP_SIGNALS;

export type Outcome =
  | { readonly kind: "complete" }
  | { readonly kind: "stopped"; readonly signal: StopSignal; readonly reason: string }
  | { readonly kind: "failed"; readonly reason: string }
  | { readonly kind: "limit"; readonly reason: string };

const COMPLETE = "<promise>COMPLETE</promise>";

function promise(name: string): string {
  return `<promise>${name}</promise>`;
}

/** Every signal that ends a run, for the runner's completion check. */
export const ALL_SIGNALS: readonly string[] = [COMPLETE, ...(Object.keys(STOP_SIGNALS) as StopSignal[]).map(promise)];

/** Returns the text of the last `<reason>` tag, or a default when the agent gave none. */
function reasonIn(stdout: string, fallback: string): string {
  const matches = [...stdout.matchAll(/<reason>([\s\S]*?)<\/reason>/g)];
  const last = matches.at(-1)?.[1]?.trim();
  return last !== undefined && last !== "" ? last : fallback;
}

/**
 * Judges a run from its output and the number of commits it made. A stop
 * signal wins over a completion signal, because a stop is the safer reading
 * when the agent emits both.
 */
export function judge(stdout: string, commitCount: number): Outcome {
  for (const signal of Object.keys(STOP_SIGNALS) as StopSignal[]) {
    if (stdout.includes(promise(signal))) {
      return { kind: "stopped", signal, reason: reasonIn(stdout, STOP_SIGNALS[signal]) };
    }
  }
  if (!stdout.includes(COMPLETE)) {
    const reason = reasonIn(stdout, "the run ended without a completion signal");
    // Test the whole output, because the CLI prints a limit message outside any reason tag.
    return isUsageLimit(stdout) ? { kind: "limit", reason } : { kind: "failed", reason };
  }
  if (commitCount === 0) {
    return { kind: "failed", reason: "the run signaled completion but made no commits" };
  }
  return { kind: "complete" };
}

/** Returns the lifecycle event that follows a run. A complete run is reported after the pull request opens. */
export function eventFor(outcome: Outcome): IssueEvent {
  switch (outcome.kind) {
    case "complete":
      return "pr-opened";
    case "stopped":
      return "stopped";
    case "failed":
      return "run-failed";
    case "limit":
      return "limit-hit";
  }
}
