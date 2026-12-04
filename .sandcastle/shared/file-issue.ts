// Files one issue with factory labels. The nightly scan and the retrospective
// both use it, so the label setup and the create call live in one place.

import { ensureLabels } from "./ensure-labels.ts";
import { gh } from "./gh.ts";

export interface NewIssue {
  readonly title: string;
  readonly body: string;
  readonly labels: readonly string[];
}

/** Creates the issue and returns its URL. */
export async function fileIssue(issue: NewIssue): Promise<string> {
  await ensureLabels(issue.labels);
  const labelArgs = issue.labels.flatMap((label) => ["--label", label]);
  const created = await gh(["issue", "create", "--title", issue.title, "--body-file", "-", ...labelArgs], { input: issue.body });
  return created.stdout.trim();
}
