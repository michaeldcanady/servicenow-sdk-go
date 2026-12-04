// Preflight checks that run before the implementer starts. Each refusal has a
// stable reason code, so the issue comment and the tests can name it.

import { IMPLEMENTABLE_LABELS, commitTypeFor } from "./pr-body.ts";

export type RefusalReason = "no-spec" | "not-implementable" | "open-pr" | "foreign-commits";

export interface Refusal {
  readonly reason: RefusalReason;
  readonly detail: string;
}

export interface Preflight {
  readonly body: string;
  readonly labels: readonly string[];
  /** Whether a pull request is already open from the agent branch. */
  readonly hasOpenPr: boolean;
  /** The author emails of commits on the agent branch that main lacks. */
  readonly branchAuthorEmails: readonly string[];
  /** The email the factory commits under. */
  readonly agentEmail: string;
}

/** Returns why the implementer must not start on this issue, or undefined when it may. */
export function refusalFor(input: Preflight): Refusal | undefined {
  if (!/^##\s+Acceptance criteria\s*$/im.test(input.body)) {
    return { reason: "no-spec", detail: "The issue has no `## Acceptance criteria` section, so it isn't a spec." };
  }
  if (commitTypeFor(input.labels) === undefined) {
    return {
      reason: "not-implementable",
      detail: `The issue needs one of these labels: ${IMPLEMENTABLE_LABELS.join(", ")}.`,
    };
  }
  if (input.hasOpenPr) {
    return { reason: "open-pr", detail: "A pull request is already open from the agent branch." };
  }
  const foreign = input.branchAuthorEmails.filter((email) => email !== input.agentEmail);
  if (foreign.length > 0) {
    return {
      reason: "foreign-commits",
      detail: "The agent branch holds commits from someone else, and the factory won't overwrite them.",
    };
  }
  return undefined;
}
