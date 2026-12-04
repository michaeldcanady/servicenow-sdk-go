// Which paths an agent may change, and which need a human.
//
// The tiers, from strictest to loosest. The first match wins.
//   workflows     The agent never changes these. The push token has no
//                 Workflows permission, and a change here could widen it.
//   human-review  The agent may change these, but a human must review them.
//   open          Everything else.
//
// Keep the human-review list in step with .github/CODEOWNERS. The one-way
// door rules for released API live with the reviewer, not here.

export type Tier = "workflows" | "human-review" | "open";

export const WORKFLOWS_PATH = ".github/workflows/";

/** A prefix ends with "/". Anything else is an exact file name. */
export const HUMAN_REVIEW_PATHS = [
  ".github/",
  ".claude/",
  ".githooks/",
  ".agents/",
  ".opencode/",
  ".sandcastle/",
  "CLAUDE.md",
  "website/docs/contributing/adrs/",
  "VERSION",
  "CHANGELOG.md",
] as const;

function matches(path: string, entry: string): boolean {
  return entry.endsWith("/") ? path.startsWith(entry) : path === entry;
}

/** Returns the tier of a repository-relative path that uses forward slashes. */
export function tierOf(path: string): Tier {
  if (path.startsWith(WORKFLOWS_PATH)) {
    return "workflows";
  }
  if (HUMAN_REVIEW_PATHS.some((entry) => matches(path, entry))) {
    return "human-review";
  }
  return "open";
}

/** Returns the paths in `paths` that belong to `tier`. */
export function pathsIn(tier: Tier, paths: readonly string[]): string[] {
  return paths.filter((path) => tierOf(path) === tier);
}

export function touchesWorkflows(paths: readonly string[]): boolean {
  return pathsIn("workflows", paths).length > 0;
}

export function touchesHumanReview(paths: readonly string[]): boolean {
  return pathsIn("human-review", paths).length > 0;
}
