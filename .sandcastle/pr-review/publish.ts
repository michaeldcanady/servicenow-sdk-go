// The last job of a review. It classifies the door, posts the review and the
// labels, and decides what happens next. It runs no model.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { actionableFindings } from "../address-review/actionable.ts";
import { isMain, requireEnv } from "../shared/env.ts";
import { ensureLabels } from "../shared/ensure-labels.ts";
import { gh } from "../shared/gh.ts";
import { LABELS } from "../shared/labels.ts";
import { addressDecision, editArgs, needsHumanEdit, reviewEdit } from "../shared/lifecycle.ts";
import { touchesHumanReview } from "../shared/protected.ts";
import type { ApiResult } from "./api-check.ts";
import { classifyDoor } from "./door.ts";
import { visibleLines } from "./diff.ts";
import type { PrInfo } from "./prepare.ts";
import { renderReview } from "./render.ts";
import { ReviewSchema } from "./review-output.ts";

async function postReview(repository: string, info: PrInfo, rendered: ReturnType<typeof renderReview>): Promise<void> {
  const post = (payload: object) =>
    gh(["api", "--method", "POST", `repos/${repository}/pulls/${info.number}/reviews`, "--input", "-"], { input: JSON.stringify(payload), allowFailure: true });
  const first = await post({ commit_id: info.headSha, event: "COMMENT", body: rendered.body, comments: rendered.comments });
  if (first.exitCode === 0) {
    return;
  }
  // GitHub rejects the whole review when one inline comment misses the diff. Keep every finding in the body instead.
  const lines = rendered.comments.map((comment) => `- \`${comment.path}:${comment.line}\` ${comment.body}`);
  const second = await post({ commit_id: info.headSha, event: "COMMENT", body: `${rendered.body}\n\nInline comments:\n\n${lines.join("\n")}` });
  if (second.exitCode !== 0) {
    throw new Error("GitHub rejected the review twice");
  }
}

async function main(): Promise<void> {
  const outDir = requireEnv("OUT_DIR");
  const repository = requireEnv("GITHUB_REPOSITORY");
  const runId = requireEnv("GITHUB_RUN_ID");
  const info = JSON.parse(readFileSync(join(outDir, "pr.json"), "utf8")) as PrInfo;
  const api = JSON.parse(readFileSync(join(outDir, "api.json"), "utf8")) as ApiResult;
  const review = ReviewSchema.parse(JSON.parse(readFileSync(join(outDir, "review.json"), "utf8")));
  const diff = readFileSync(join(outDir, "diff.patch"), "utf8");

  const door = classifyDoor({
    paths: info.paths,
    apiChanges: api.changes,
    apiCheckFailed: api.failed,
    reviewerDoor: review.door.kind,
    reviewerReason: review.door.reason,
  });
  await postReview(repository, info, renderReview(review, door, visibleLines(diff)));

  const humanReview = touchesHumanReview(info.paths);
  const edit = reviewEdit(info.labels, door.door, humanReview || door.door === "one-way");
  const args = editArgs(edit);
  if (args.length > 0) {
    await ensureLabels(edit.add);
    await gh(["pr", "edit", String(info.number), ...args]);
  }
  if (!info.agent) {
    return;
  }

  const actionable = actionableFindings(review);
  if (actionable.length === 0) {
    return;
  }
  if (addressDecision(door.door, info.addressRounds) === "needs-human") {
    const handoffEdit = needsHumanEdit([...info.labels, ...edit.add]);
    const handoff = editArgs(handoffEdit);
    if (handoff.length > 0) {
      await ensureLabels(handoffEdit.add);
      await gh(["pr", "edit", String(info.number), ...handoff]);
    }
    return;
  }
  await gh(["workflow", "run", "address-review.yml", "-f", `pr=${info.number}`, "-f", `review_run=${runId}`]);
}

if (isMain(import.meta.url)) {
  await main();
}
