// Builds the pull request title and body for an implemented issue. The title
// must satisfy the repository's Conventional Commits lint, and the body must
// link the issue so that branch-policy.yml passes.

/** Maps an issue's type label to a Conventional Commit type. First match wins. */
const COMMIT_TYPES: readonly (readonly [label: string, type: string])[] = [
  ["type: bug", "fix"],
  ["type: feature", "feat"],
  ["type: refactor", "refactor"],
  ["type: documentation", "docs"],
  ["type: test", "test"],
  ["type: devops", "chore"],
];

/** The type labels that mark an issue as work the implementer may do. */
export const IMPLEMENTABLE_LABELS: readonly string[] = COMMIT_TYPES.map(([label]) => label);

const MAX_TITLE_LENGTH = 100;

/** Returns the Conventional Commit type for `labels`, or undefined when no label maps. */
export function commitTypeFor(labels: readonly string[]): string | undefined {
  return COMMIT_TYPES.find(([label]) => labels.includes(label))?.[1];
}

/** Removes leading `[Tag]` markers and lowercases an ordinary first word. */
export function subjectFrom(issueTitle: string): string {
  const stripped = issueTitle.replace(/^(\s*\[[^\]]*\])+\s*/, "").trim();
  if (stripped.length > 1 && /^[A-Z][a-z]/.test(stripped)) {
    return stripped.charAt(0).toLowerCase() + stripped.slice(1);
  }
  return stripped;
}

/** Returns the pull request title, or undefined when the labels name no commit type. */
export function prTitle(labels: readonly string[], issueTitle: string): string | undefined {
  const type = commitTypeFor(labels);
  if (type === undefined) {
    return undefined;
  }
  const title = `${type}: ${subjectFrom(issueTitle)}`;
  return title.length <= MAX_TITLE_LENGTH ? title : `${title.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`;
}

/** Returns the pull request body: the issue link, the agent's notes, and the attribution line. */
export function prBody(issueNumber: number, notes: string): string {
  const trimmed = notes.trim();
  const sections = [`Closes #${issueNumber}.`];
  if (trimmed !== "") {
    sections.push(`## Notes\n\n${trimmed}`);
  }
  sections.push("🤖 Generated with [Claude Code](https://claude.com/claude-code)");
  return sections.join("\n\n");
}
