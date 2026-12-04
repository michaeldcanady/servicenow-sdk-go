// The branch that the implementer uses for an issue.

export const BRANCH_PREFIX = "agent/issue-";

export function branchFor(issueNumber: number): string {
  if (!Number.isInteger(issueNumber) || issueNumber <= 0) {
    throw new Error(`an issue number must be a positive integer, not ${issueNumber}`);
  }
  return `${BRANCH_PREFIX}${issueNumber}`;
}
