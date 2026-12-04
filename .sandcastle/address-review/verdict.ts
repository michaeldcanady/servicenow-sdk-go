// Decides whether the addresser's commits may be pushed. The commits come from
// a model, so the checks use the real diff and the real messages.

import { guardChanges } from "../implement/guard.ts";
import { ROUND_TRAILER } from "./rounds.ts";

export type Verdict = { readonly push: true; readonly humanReview: boolean } | { readonly push: false; readonly reason: string };

export interface VerdictInput {
  readonly stdout: string;
  /** The messages of the commits that the addresser added. */
  readonly messages: readonly string[];
  /** The paths that those commits changed. */
  readonly paths: readonly string[];
  readonly trailer: string;
}

export function judgeAddress(input: VerdictInput): Verdict {
  if (/<promise>DECLINED<\/promise>/.test(input.stdout)) {
    const reason = /<reason>([\s\S]*?)<\/reason>/.exec(input.stdout)?.[1]?.trim();
    return { push: false, reason: reason === undefined || reason === "" ? "The addresser declined and gave no reason." : reason };
  }
  if (!/<promise>COMPLETE<\/promise>/.test(input.stdout)) {
    return { push: false, reason: "The addresser didn't finish." };
  }
  if (input.messages.length === 0) {
    return { push: false, reason: "The addresser made no commit." };
  }
  // The trailer is the only record of a round, so a push without it would let the rounds run on forever.
  if (!input.messages.some((message) => new RegExp(`^${ROUND_TRAILER}: ${input.trailer.split(": ")[1] ?? ""}\\s*$`, "m").test(message))) {
    return { push: false, reason: `No commit ends with the ${input.trailer} trailer.` };
  }
  const guard = guardChanges(input.paths);
  if (guard.kind === "refuse") {
    return { push: false, reason: guard.reason };
  }
  return { push: true, humanReview: guard.humanReview };
}
