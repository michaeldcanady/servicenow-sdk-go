// The second layer of path protection. After a run, the publish job lists the
// paths that the run changed and asks this module whether the run may become a
// pull request. A deny rule can fail, and this check can't, because it reads
// the real diff.

import { pathsIn, touchesHumanReview, touchesWorkflows } from "../shared/protected.ts";

export type GuardResult =
  | { readonly kind: "refuse"; readonly reason: string }
  | { readonly kind: "allow"; readonly humanReview: boolean };

/** Decides whether a run that changed `changedPaths` may open a pull request. */
export function guardChanges(changedPaths: readonly string[]): GuardResult {
  if (touchesWorkflows(changedPaths)) {
    const paths = pathsIn("workflows", changedPaths).join(", ");
    return { kind: "refuse", reason: `the run changed workflow files, which agents never edit: ${paths}` };
  }
  return { kind: "allow", humanReview: touchesHumanReview(changedPaths) };
}
