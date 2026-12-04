// Decides whether a pull request is a one-way door: a change that is hard to
// reverse after release. The rules are deterministic, and the reviewer's own
// judgment can only raise the answer to one-way, never lower it. When the
// API check fails, the answer is one-way, because an unknown is not safe.

import type { Door } from "../shared/lifecycle.ts";

export interface PathRule {
  readonly reason: string;
  /** A prefix ends with "/". Anything else is an exact file name. */
  readonly paths: readonly string[];
}

export const ONE_WAY_PATH_RULES: readonly PathRule[] = [
  { reason: "it changes dependencies or the module path", paths: ["go.mod", "go.sum"] },
  { reason: "it changes authentication code", paths: ["credentials/", "internal/oauth2/"] },
  { reason: "it changes an ADR, which records a decision", paths: ["website/docs/contributing/adrs/"] },
  { reason: "it changes a release file", paths: ["VERSION", "CHANGELOG.md"] },
  { reason: "it changes workflow permissions or secrets", paths: [".github/"] },
];

export interface DoorInput {
  readonly paths: readonly string[];
  /** The exported API changes that apidiff reported. */
  readonly apiChanges: readonly string[];
  /** Whether the API check failed to run. */
  readonly apiCheckFailed: boolean;
  /** The door the reviewer judged. */
  readonly reviewerDoor: Door;
  readonly reviewerReason: string;
}

export interface ClassifiedDoor {
  readonly door: Door;
  readonly reasons: readonly string[];
}

function matches(path: string, entry: string): boolean {
  return entry.endsWith("/") ? path.startsWith(entry) : path === entry;
}

export function classifyDoor(input: DoorInput): ClassifiedDoor {
  const reasons: string[] = [];
  for (const rule of ONE_WAY_PATH_RULES) {
    if (input.paths.some((path) => rule.paths.some((entry) => matches(path, entry)))) {
      reasons.push(rule.reason);
    }
  }
  if (input.apiCheckFailed) {
    reasons.push("the exported API check failed, so the change counts as one-way until a person looks");
  } else if (input.apiChanges.length > 0) {
    const shown = input.apiChanges.slice(0, 3).join("; ");
    const more = input.apiChanges.length > 3 ? ` (and ${input.apiChanges.length - 3} more)` : "";
    reasons.push(`it changes the exported API a user could depend on: ${shown}${more}`);
  }
  if (input.reviewerDoor === "one-way") {
    reasons.push(`the reviewer judged it one-way: ${input.reviewerReason}`);
  }
  return { door: reasons.length > 0 ? "one-way" : "two-way", reasons };
}
