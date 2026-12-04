// Marks specs that a merged change has made stale. It reads issues in the
// Specced and Queued stages, compares each spec's files against the commits
// that landed since the spec was written, and marks the issue drifted. It
// holds the default token and runs no model.

import { isMain } from "../shared/env.ts";
import { ensureLabels } from "../shared/ensure-labels.ts";
import { gh, git } from "../shared/gh.ts";
import { comment, listIssues, setBody } from "../shared/issue.ts";
import { LABELS } from "../shared/labels.ts";
import { driftEdit, editArgs, stageOf } from "../shared/lifecycle.ts";
import { specBaseOf, specCheckedOf, stampChecked } from "../spec/spec-output.ts";
import { driftedPaths, listedPaths } from "./drift.ts";

async function main(): Promise<void> {
  const head = (await git(["rev-parse", "origin/main"])).stdout.trim();
  const seen = new Map<number, Awaited<ReturnType<typeof listIssues>>[number]>();
  for (const label of [LABELS.candidate, LABELS.implement]) {
    for (const issue of await listIssues(label)) {
      seen.set(issue.number, issue);
    }
  }
  for (const issue of seen.values()) {
    const stage = stageOf(issue.labels);
    if ((stage !== "Specced" && stage !== "Queued") || issue.labels.includes(LABELS.drifted)) {
      continue;
    }
    // Compare from the last flagged commit, so a person who accepted earlier changes isn't asked again.
    const base = specCheckedOf(issue.body) ?? specBaseOf(issue.body);
    const listed = listedPaths(issue.body);
    if (base === undefined || listed.length === 0) {
      continue; // Not a factory spec, so there's nothing to compare.
    }
    const diff = await git(["diff", "--name-only", "--no-renames", `${base}..origin/main`], { allowFailure: true });
    if (diff.exitCode !== 0) {
      console.log(`Issue #${issue.number}: the base commit ${base} isn't in the history, so it skips the check.`);
      continue;
    }
    const drifted = driftedPaths(listed, diff.stdout.split("\n").filter((line) => line !== ""));
    if (drifted.length === 0) {
      continue;
    }
    // Record the commit before the label, so removing the label accepts everything up to this commit.
    await setBody(issue.number, stampChecked(issue.body, head));
    const edit = driftEdit(issue.labels);
    await ensureLabels(edit.add);
    await gh(["issue", "edit", String(issue.number), ...editArgs(edit)]);
    await comment(
      issue.number,
      `Files that this spec lists changed on main after the spec was written:\n\n${drifted.map((path) => `- \`${path}\``).join("\n")}\n\nThe queue skips this issue until a person re-checks it. To use the spec as written, remove the drifted label. The next check compares only newer commits. To write a new spec, add the spec label.`,
    );
    console.log(`Marked issue #${issue.number} drifted.`);
  }
}

if (isMain(import.meta.url)) {
  await main();
}
